'use strict';
// From this directory, run node --test check.cjs with Node 22 or newer.
const test = require('node:test');
const assert = require('node:assert/strict');
const {series, run, size} = require('./model.js');
const cities = require('./rain.js');
const base = {area:80, efficiency:80, tank:2000, demand:100};
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, a+' vs '+b);
const rec = (days,warm=[]) => ({days,warm});
const years = c => [2024,2025].map(y=>series(c.tenths,y));

// Independent reference using exact fractions in BigInt. Advance through
// warmup and study days in a single loop. Allocate new water to free space,
// then withdraw. Avoid floating point until comparing displayed volumes.
function reference(record,s,even) {
  const {warm,days} = record;
  const n = BigInt(days.length), unit = n*1000n;
  const amount = v=>BigInt(v)*BigInt(s.area)*BigInt(s.efficiency);
  const annual = days.reduce((a,v)=>a+amount(v),0n);
  const capacity = unit*BigInt(s.tank), use = unit*BigInt(s.demand);
  const litres = q=>Number(q)/Number(unit);
  let water = 0n, shortage = 0n;
  const trace = [];
  for (const [i,v] of warm.concat(days).entries()) {
    const opening = water;
    const rain = even && i>=warm.length ? annual : amount(v)*n;
    const room = capacity-opening;
    const kept = rain < room ? rain : room;
    water += kept;
    const missing = water < use ? use-water : 0n;
    water -= use-missing;
    if (i<warm.length) continue;
    shortage += missing;
    trace.push([opening,rain,rain-kept,use-missing,missing,water].map(litres));
  }
  return {trace, pass:shortage*10n<=use*n};
}
test('calendar boundaries and continuity',()=>{
  assert.deepEqual(Object.keys(cities).sort(),['danang','hanoi','hcm']);
  for(const c of Object.values(cities)) {
    const [a,b] = years(c);
    assert.equal(c.tenths.length,1096);
    assert.ok(c.tenths.every(v=>Number.isSafeInteger(v)&&v>=0));
    assert.equal(a.days.length,366);
    assert.equal(a.days[59],c.tenths[424]);
    assert.equal(b.days.length,365);
    assert.deepEqual(a.warm.concat(a.days), b.warm);
    assert.deepEqual(b.warm.concat(b.days), c.tenths);
    close(run(a,base).rows.at(-1).end,run(b,base,true).opening);
  }
});
test('overflow happens before withdrawal and dry days use backup',()=>{
  const s={...base,area:10,efficiency:100,tank:250,demand:100};
  const a=run(rec([300,0,0,0,300]),s);
  assert.deepEqual(a.rows[0],{mm:30,before:0,inflow:300,spill:50,used:100,backup:0,end:150});
  assert.deepEqual([a.served,a.backup,a.spill,a.full,a.start,a.longest],[350,150,100,3,2,2]);
  assert.equal(run(rec([0,0,0]),s).backup,300);
  assert.equal(run(rec([500]),{...s,demand:300}).backup,50);
});
test('exact 90 percent passes and a near miss fails',()=>{
  const s={...base,area:10,efficiency:100};
  assert.ok(run(rec([90]),s).target);
  assert.equal(run(rec([89]),s).target,false);
  assert.equal(size([rec([0])],s),null);
  assert.equal(size([rec([250])],s),250);
});
test('invalid data is rejected',()=>{
  for(const v of [null,-1,0.5,NaN,Infinity,20001]) {
    assert.throws(()=>run(rec([v]),base),RangeError);
    assert.throws(()=>run(rec([0],[v]),base,true),RangeError);
  }
  for(const k of Object.keys(base)) assert.throws(()=>run(rec([0]),{...base,[k]:0}),RangeError);
  assert.throws(()=>series(cities.hcm.tenths,2023),RangeError);
  assert.throws(()=>series([],2024),RangeError);
  assert.throws(()=>run(rec([]),base),RangeError);
});
test('Ho Chi Minh City example and exact cross-year sizing',()=>{
  const [a,b]=years(cities.hcm);
  const actual=run(a,base),flat=run(a,base,true);
  assert.deepEqual([actual.mm,actual.opening,actual.served,actual.spill,actual.backup,actual.start,actual.longest],
    [1891,582.4,26012.8,93993.6,10587.2,16,106]);
  assert.equal(flat.coverage,100);
  assert.equal(run(a,{...base,tank:8750}).target,false);
  assert.equal(run(a,{...base,tank:9000}).target,true);
  assert.equal(run(b,{...base,tank:9000}).target,true);
  assert.deepEqual(['hcm','hanoi','danang'].map(k=>size(years(cities[k]),base)),[9000,2000,1000]);
});
const cases=[base,{area:10,efficiency:50,tank:250,demand:300},
 {area:200,efficiency:100,tank:15000,demand:20},{area:35,efficiency:65,tank:750,demand:85},
 {area:155,efficiency:95,tank:5250,demand:255},{area:55,efficiency:75,tank:3250,demand:60}];
for (const c of Object.values(cities)) {
  test(c.name+' daily balance, same total and BigInt reference',()=>{
    for(const s of cases) for(const r of years(c)) {
      const daily=run(r,s),even=run(r,s,true);
      assert.equal(daily.opening,even.opening);
      assert.equal(daily.incoming,even.incoming);
      for(const a of [daily,even]) {
        const ref=reference(r,s,a===even);
        assert.equal(a.target,ref.pass);
        a.rows.forEach((row,i)=>{
          const {before,inflow,spill,used,backup,end}=row;
          close(before+inflow,spill+used+end);
          close(used+backup,s.demand);
          close(before,i?a.rows[i-1].end:a.opening);
          close(inflow,row.mm*s.area*s.efficiency/100);
          assert.ok(end>=0&&end<=s.tank);
          [before,inflow,spill,used,backup,end].forEach((q,k)=>close(q,ref.trace[i][k]));
        });
        close(a.served+a.backup,r.days.length*s.demand);
        close(a.opening+a.incoming,a.spill+a.served+a.rows.at(-1).end);
      }
    }
  });
  test(c.name+' all 60 discrete capacities vs binary search',()=>{
    for(const s of cases) {
      const records=years(c);
      const answers=Array.from({length:60},(_,i)=>250*(i+1)).filter(tank=>
        records.map(r=>reference(r,{...s,tank},false).pass).every(Boolean));
      assert.equal(size(records,s),answers[0]??null);
      if (answers.length) assert.equal(answers.length,1+(15000-answers[0])/250);
    }
  });
}

const {closures}=require('./model.js');
test('a disconnected roof can affect watering after reconnection',()=>{
  // Warm-up leaves 450 L for nine days of watering at the start
  // of the outage. A single refill on day 7 is missed.
  const s={area:100,efficiency:100,tank:500,demand:50};
  const r=rec([0,0,0,0,0,0,50,0,0,0,0],[50]);
  const w=closures(r,s).windows[0];
  assert.equal(w.first,9);
  assert.equal(w.extra,100);
  assert.equal(w.closing,250);
  assert.equal(w.saved,150);
  assert.equal(w.missed,500);
  assert.throws(()=>closures(rec([1,2,3]),s));
  const dry=closures(rec(Array(12).fill(0)),s);
  assert.deepEqual([dry.worst,dry.wettest,dry.windows.length],[0,0,6]);
  assert.ok(dry.windows.every(w=>w.first===-1 && w.extra===0));
});
test('all maintenance windows agree with an independent BigInt replay',()=>{
 for(const c of Object.values(cities)) for(const r of years(c)){
  const original=r.days.slice();
  const {windows,worst,wettest,baseBackup}=closures(r,base);
  assert.equal(windows.length,r.days.length-6);
  const normal=reference(r,base,false).trace;
  const sum=(a,k)=>a.reduce((t,row)=>t+row[k],0);
  close(baseBackup,sum(normal,4));
  for(const w of windows){
   const days=original.slice();
   days.fill(0,w.start,w.start+7);
   const loss=reference(rec(days,r.warm),base,false).trace;
   close(w.missed,sum(normal,1)-sum(loss,1));
   close(w.saved,sum(normal,2)-sum(loss,2));
   close(w.extra,sum(loss,4)-baseBackup);
   close(w.closing,normal.at(-1)[5]-loss.at(-1)[5]);
   assert.equal(w.first,loss.findIndex((row,j)=>row[4]>normal[j][4]));
  }
  assert.equal(worst,windows.findIndex(w=>w.extra===Math.max(...windows.map(k=>k.extra))));
  assert.equal(wettest,windows.findIndex(w=>w.missed===Math.max(...windows.map(k=>k.missed))));
  assert.deepEqual(r.days,original);
 }
});

const {carryover}=require('./model.js');
test('follow a December interruption through the next dry season',()=>{
  const study=carryover(cities.hcm.tenths,base);
  assert.equal(study.first.worst,122);
  assert.equal(study.worst,356);
  assert.equal(study.first.windows[356].extra,0);
  assert.equal(study.windows[356].firstDay,5);
  assert.equal(study.windows[356].total,1174.4);
  assert.equal(study.count,5);
  assert.equal(carryover(Array(1096).fill(0),base).worst,0);
  assert.throws(()=>carryover([],base));
});
test('compare all 2024 starts with uninterrupted BigInt replay from 2023 to 2025',()=>{
  for(const city of Object.values(cities)) for(const tank of [2000,9000]){
    const s={...base,tank};
    const study=carryover(city.tenths,s);
    const referenceRows=reference(rec(city.tenths),s,false).trace;
    let highest=-1, winner=-1, count=0, maxLater=0;
    for(const w of study.windows){
      const copy=city.tenths.slice();
      copy.fill(0,365+w.start,365+w.start+7);
      const trial=reference(rec(copy),s,false).trace;
      let total=0, later=0, avoided=0, first=-1, caught=-1;
      for(let i=365;i<1096;i++){
        const deficit=trial[i][4]-referenceRows[i][4];
        total+=deficit;
        if(i<731) continue;
        later+=deficit;
        avoided+=referenceRows[i][2]-trial[i][2];
        if(first<0 && deficit>0)first=i-731;
        if(caught<0 && referenceRows[730][5]>trial[730][5] && referenceRows[i][5]===trial[i][5])
          caught=i-731;
      }
      close(w.total,total);
      close(w.later,later);
      close(w.avoided,avoided);
      close(w.remaining,referenceRows.at(-1)[5]-trial.at(-1)[5]);
      assert.deepEqual([w.firstDay,w.catchUp],[first,caught]);
      if(Math.round(total*1000)>highest){highest=Math.round(total*1000);winner=w.start;}
      if(later>0)count++;
      maxLater=Math.max(later,maxLater);
    }
    assert.equal(study.worst,winner);
    assert.equal(study.count,count);
    close(study.delayed,maxLater);
  }
});
