'use strict';
// One tenth of a millimetre times square metres times an integer
// efficiency percentage equals collected millilitres. The even-rain
// experiment keeps an extra denominator of n so no rain is rounded away.
const Roof = (() => {
  function series(values, year) {
    if (![2024, 2025].includes(year) || values.length !== 1096) throw new RangeError('Invalid record');
    const start = year === 2024 ? 365 : 731;
    return {warm: values.slice(0, start), days: values.slice(start, year === 2024 ? 731 : 1096)};
  }

  function run(record, settings, even = false) {
    const {area, efficiency, tank, demand} = settings;
    for (const [value, max] of [[area, 200], [efficiency, 100], [tank, 15000], [demand, 300]]) {
      if (!Number.isInteger(value) || value < 1 || value > max) throw new RangeError('Invalid setting');
    }
    const {warm, days} = record;
    if (!days.length || days.length > 366 || warm.length > 731) throw new RangeError('Invalid year');
    const input = v => {
      if (!Number.isInteger(v) || v < 0 || v > 20000) throw new RangeError('Invalid rain');
      return v * area * efficiency;
    };
    let carry = 0;
    for (const v of warm) carry = Math.max(0, Math.min(tank * 1000, carry + input(v)) - demand * 1000);
    const n = days.length;
    const total = days.reduce((a, v) => a + input(v), 0);
    const depth = days.reduce((a, v) => a + v, 0);
    const factor = even ? n : 1;
    const scale = 1000 * factor;
    const cap = tank * scale, need = demand * scale;
    let stored = carry * factor, spill = 0, served = 0, full = 0, streak = 0, start = 0, longest = 0;
    const rows = days.map((v, i) => {
      const before = stored;
      const inflow = even ? total : input(v);
      const lost = Math.max(0, stored + inflow - cap);
      const used = Math.min(need, stored + inflow - lost);
      stored += inflow - lost - used;
      served += used;
      spill += lost;
      if (used === need) { full++; streak = 0; }
      else if (++streak > longest) { longest = streak; start = i - streak + 1; }
      return {mm: (even ? depth / n : v) / 10, before: before / scale, inflow: inflow / scale,
        spill: lost / scale, used: used / scale, backup: (need - used) / scale, end: stored / scale};
    });
    if (carry * factor + total * factor !== served + spill + stored) throw Error('Water balance failed');
    return {rows, start, longest, full, mm: depth / 10, incoming: total / 1000, opening: carry / 1000,
      served: served / scale, spill: spill / scale, backup: (need * n - served) / scale,
      coverage: 100 * served / (need * n), target: served * 10 >= 9 * need * n};
  }

  // A larger tank can retain all the water a smaller one retains after
  // each daily step. Therefore reaching the target is monotone.
  function size(records, settings) {
    const passes = tank => records.every(r => run(r, {...settings, tank}).target);
    if (!passes(15000)) return null;
    let low = 1, high = 60;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (passes(mid * 250)) high = mid;
      else low = mid + 1;
    }
    return low * 250;
  }
  // Every complete seven-day maintenance window in the selected year.
  // Millilitres are integral. The tank remains connected to the nursery.
  function closures(record, settings) {
    const baseline = run(record,settings);
    const n = baseline.rows.length;
    if (n < 7) throw new RangeError('Need at least seven days');
    const ml = v => Math.round(v * 1000);
    const collected = baseline.rows.map(r => ml(r.inflow));
    const limit = settings.tank * 1000, need = settings.demand * 1000;
    const windows = [];
    let worst = 0, wettest = 0;
    for (let start=0;start+7<=n;start++) {
      let stored=ml(baseline.rows[start].before), missed=0, saved=0, extra=0, first=-1;
      for (let i=start;i<n;i++) {
        const row=baseline.rows[i], skip=i<start+7;
        if (skip) missed+=collected[i];
        const supply=stored+(skip?0:collected[i]);
        saved+=ml(row.spill)-Math.max(0,supply-limit);
        const available=Math.min(limit,supply);
        const deficit=Math.max(0,need-available)-ml(row.backup);
        if (deficit>0 && first<0) first=i;
        extra+=deficit;
        stored=Math.max(0,available-need);
      }
      const closing=ml(baseline.rows[n-1].end)-stored;
      if (Math.min(saved,extra,closing)<0 || missed!==saved+extra+closing)
        throw Error('Unbalanced maintenance window');
      windows.push({start,missed:missed/1000,saved:saved/1000,extra:extra/1000,closing:closing/1000,first});
      if (extra>ml(windows[worst].extra)) worst=start;
      if (missed>ml(windows[wettest].missed)) wettest=start;
    }
    return {windows,worst,wettest,baseBackup:baseline.backup};
  }
  return {series, run, size, closures};
})();
if (typeof module !== 'undefined') module.exports = Roof;