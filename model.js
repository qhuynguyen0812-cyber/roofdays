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
  // Propagate the storage gap across New Year. Both tanks collect the
  // same daily inflow after repairs. Their difference can only shrink.
  function carryover(values, settings) {
    const first = closures(series(values,2024), settings);
    const next = run(series(values,2025), settings);
    const ml = litres => Math.round(litres * 1000);
    const cap = ml(settings.tank), need = ml(settings.demand);
    let worst = 0, delayed = 0, count = 0, high = -1;
    const windows = first.windows.map(w => {
      let gap = ml(w.closing), extra = 0, saved = 0, firstDay = -1, catchUp = -1;
      for (let i = 0; gap > 0 && i < next.rows.length; i++) {
        const row = next.rows[i];
        const opening = ml(row.before) - gap;
        if (opening < 0) throw Error('Negative opening volume');
        const supply = opening + ml(row.inflow);
        const available = Math.min(supply, cap);
        const avoided = ml(row.spill) - Math.max(0, supply - cap);
        const short = Math.max(0, need - available) - ml(row.backup);
        const remaining = ml(row.end) - Math.max(0, available - need);
        if (Math.min(avoided, short, remaining) < 0 || gap !== avoided + short + remaining)
          throw Error('Unbalanced carryover');
        if (short > 0 && firstDay < 0) firstDay = i;
        if (remaining === 0) catchUp = i;
        gap = remaining;
        saved += avoided;
        extra += short;
      }
      const total = ml(w.extra) + extra;
      if (total > high) { high = total; worst = w.start; }
      if (extra > delayed) delayed = extra;
      if (extra > 0) count++;
      return {start:w.start, later:extra/1000, total:total/1000, avoided:saved/1000,
        remaining:gap/1000, firstDay, catchUp};
    });
    return {first, windows, worst, count, delayed:delayed/1000};
  }
  // Every complete run of seven days in the two evaluation years.
  // The first year (2023) sets the initial water level only.
  function weeklyCheck(values, settings, budget) {
    if (!Number.isInteger(budget) || budget < 0 || budget > 2100) throw new RangeError('Invalid weekly limit');
    const records = [2024, 2025].map(y => series(values, y));
    return (tank, demand) => {
      const years = records.map(r => run(r, {...settings, tank, demand}));
      const deficits = years.flatMap(y => y.rows.map(r => Math.round(r.backup * 1000)));
      let peak = -1, start = 0, sum = 0, over = 0;
      for (let i = 0; i < deficits.length; i++) {
        sum += deficits[i];
        if (i >= 7) sum -= deficits[i - 7];
        if (i < 6) continue;
        if (sum > budget * 1000) over++;
        if (sum > peak) { peak = sum; start = i - 6; }
      }
      const annual = years.every(y => y.target);
      return {tank, demand, annual, pass: annual && !over, start, peak, over,
        years: years.map(({coverage, target, backup}) => ({coverage, target, backup})),
        daily: deficits.slice(start, start + 7)};
    };
  }

  function weekPlan(values, settings, budget, selectedTank) {
    if (selectedTank !== undefined && (!Number.isInteger(selectedTank) || selectedTank < 250 ||
        selectedTank > 15000 || selectedTank % 250 !== 0)) throw new RangeError('Invalid selected tank');
    const check = weeklyCheck(values, settings, budget);
    const memo = new Map();
    function assess(tank) {
      if (!memo.has(tank)) memo.set(tank, check(tank, settings.demand));
      return memo.get(tank);
    }
    // Greater capacity cannot increase backup on any day, so the conjunction
    // of the annual volume goal and the rolling limit is monotone.
    function first(key) {
      if (!assess(15000)[key]) return null;
      let lo = 1, hi = 60;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (assess(mid * 250)[key]) hi = mid;
        else lo = mid + 1;
      }
      return assess(lo * 250);
    }
    const annual = first('annual'), both = first('pass');
    const best = both || assess(15000);
    // A different cap may remove a tank from the shortlist. Reassess it
    // with the new budget so the experiment still holds capacity constant.
    const selected = selectedTank === undefined ? null : assess(selectedTank);
    return {annual, both, best, selected, current: assess(settings.tank),
      previous: both && both.tank > 250 ? assess(both.tank - 250) : null};
  }
  // Given an existing tank, vary demand instead. A higher daily draw
  // leaves no more stored water at dusk, so next morning cannot start
  // with more. The daily fraction supplied by the tank cannot increase,
  // and backup litres cannot decrease. Both tests are thus monotone.
  function demandPlan(values, settings, budget) {
    const check = weeklyCheck(values, settings, budget);
    const memo = new Map();
    function assess(step) {
      if (!memo.has(step)) memo.set(step, check(settings.tank, step * 5));
      return memo.get(step);
    }
    // 20 to 300 L/day. Sentinels 3 and 61 are never evaluated.
    let low = 3, high = 61;
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (assess(mid).pass) low = mid;
      else high = mid;
    }
    return {best: low >= 4 ? assess(low) : null, next: high <= 60 ? assess(high) : null};
  }
  return {series, run, size, closures, carryover, weekPlan, demandPlan};
})();
if (typeof module !== 'undefined') module.exports = Roof;