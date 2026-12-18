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

const {weekPlan} = require('./model.js');
test('the annual target can hide a dry week in HCMC', () => {
  const plan = weekPlan(cities.hcm.tenths, base, 500);
  assert.deepEqual([plan.annual.tank, plan.annual.peak, plan.annual.over, plan.annual.start],
    [9000,693600,35,96]);
  assert.deepEqual([plan.previous.tank,plan.previous.peak,plan.both.tank,plan.both.peak],
    [12000,587200,12250,337200]);
  assert.equal(weekPlan(cities.hcm.tenths,base,694).both.tank,9000);
  assert.equal(weekPlan(cities.hcm.tenths,base,693).annual.pass,false);
});
test('a seven-day outage can cross 31 December', () => {
  const input = Array(1096).fill(100);
  input.fill(0, 728, 735);
  const result = weekPlan(input,{...base,tank:250},549);
  assert.equal(result.current.start, 363);
  assert.equal(result.current.peak, 550000);
  // Day one uses stored water. Shifting this window by one day keeps the entire deficit.
  assert.deepEqual(result.current.daily,[0,50000,100000,100000,100000,100000,100000]);
  assert.equal(result.current.over,2);
  assert.equal(result.current.annual,true);
  assert.equal(result.both.tank,500);
  assert.equal(weekPlan(input,{...base,tank:250},550).both.tank,250);
});
test('report infeasibility and distinguish annual from weekly requirements', () => {
  const dry = weekPlan(Array(1096).fill(0),base,700);
  assert.equal(dry.annual,null);
  assert.equal(dry.both,null);
  assert.equal(dry.best.over,0);
  const wet = weekPlan(Array(1096).fill(100),base,0);
  assert.equal(wet.both.tank,250);
  assert.equal(wet.previous,null);
  for (const v of [-1,1.1,2101,NaN]) assert.throws(()=>weekPlan(cities.hcm.tenths,base,v));
});
test('all 60 sizes against independent integer simulation and direct seven-term sums', () => {
  for (const city of Object.values(cities)) {
    for (const s of [base,{...base,demand:195,efficiency:65,area:75},
      {...base,area:10,efficiency:50,demand:300},{...base,area:200,demand:20}]) {
      const rows = Array.from({length:60},(_,idx)=>{
        const tank=250*(idx+1);
        const deficits=reference(rec(city.tenths),{...s,tank},false).trace
          .slice(365).map(row=>Math.round(1000*row[4]));
        const total=a=>a.reduce((sum,v)=>sum+v,0);
        const annual=[deficits.slice(0,366),deficits.slice(366)].every(d=>total(d)<=100*s.demand*d.length);
        const sums=Array.from({length:725},(_,i)=>total(deficits.slice(i,i+7)));
        const peak=Math.max(...sums);
        return {tank,annual,peak,start:sums.indexOf(peak),sums};
      });
      for(const cap of [0,100,500,700,2100]) {
        const result=weekPlan(city.tenths,s,cap);
        const first=rows.find(r=>r.annual && r.peak<=cap*1000);
        assert.equal(result.both?.tank,first?.tank);
        assert.equal(result.annual?.tank,rows.find(r=>r.annual)?.tank);
        for(const r of [result.annual,result.previous,result.best,result.current].filter(Boolean)) {
          const actual=rows[r.tank/250-1];
          assert.deepEqual([r.annual,r.start,r.peak,r.over],
            [actual.annual,actual.start,actual.peak,actual.sums.filter(x=>x>cap*1000).length]);
        }
      }
    }
  }
});

const {demandPlan} = require('./model.js');

test('a 9,000 L school tank can serve 80 L/day, but the next step exceeds the cap in 12 rolling windows', () => {
  const design = {...base, tank:9000};
  const {best, next} = demandPlan(cities.hcm.tenths, design, 500);
  assert.deepEqual([best.demand, best.peak, best.start, best.over, best.pass], [80,496000,115,0,true]);
  assert.deepEqual([next.demand, next.peak, next.start, next.over, next.annual, next.pass], [85,543800,110,12,true,false]);
  assert.equal(demandPlan(cities.hcm.tenths, design, 496).best.demand,80);
  assert.equal(demandPlan(cities.hcm.tenths, design, 495).best.demand,75);
  assert.deepEqual(design, {...base, tank:9000});
});

test('one criterion can decide the boundary and the model never extrapolates', () => {
  const small = demandPlan(cities.hcm.tenths, base, 500);
  assert.deepEqual([small.best.demand,small.next.demand,small.next.annual,small.next.over],[30,35,false,0]);
  const dry = demandPlan(Array(1096).fill(0), base, 2100);
  assert.equal(dry.best,null);
  assert.equal(dry.next.demand,20);
  assert.equal(dry.next.annual,false);
  assert.equal(dry.next.over,0);
  const rain = demandPlan(Array(1096).fill(1000), base, 0);
  assert.equal(rain.best.demand,300);
  assert.equal(rain.next,null);
  for (const cap of [-1, 0.5, 2101, NaN, Infinity, '500']) {
    assert.throws(()=>demandPlan(cities.hcm.tenths,base,cap), RangeError);
  }
});

test('a New Year supply interruption limits daily demand even when both years pass', () => {
  // 250 L fills on every wet day. The only dry days are 29 Dec to 4 Jan.
  const rain = Array(1096).fill(1000);
  rain.fill(0,365+363,365+370);
  const plan=demandPlan(rain,{...base,tank:250},550);
  assert.equal(plan.best.demand,100);
  assert.equal(plan.best.peak,550000);
  assert.equal(plan.best.start,363);
  assert.equal(plan.next.demand,105);
  assert.equal(plan.next.annual,true);
  assert.equal(plan.next.peak,590000);
  // The first dry day uses stored rain. The two windows beginning
  // on 29 and 30 December therefore share all six shortage days.
  assert.deepEqual(plan.next.daily,[0,65000,105000,105000,105000,105000,105000]);
  assert.equal(plan.next.over,2);
});

test('boundary agrees with all 57 daily demands in an independent, continuous water ledger', () => {
  for (const c of Object.values(cities)) {
    for (const config of [base,{...base,tank:9000},{...base,tank:12250},
      {...base,area:10,efficiency:50,tank:250},{...base,area:200,efficiency:100,tank:15000}]) {
      const ledger=Array.from({length:57},(_,i)=>{
        const demand=20+i*5;
        const missing=reference(rec(c.tenths),{...config,demand},false).trace
          .slice(365).map(row=>Math.round(row[4]*1000));
        const sum=list=>list.reduce((n,x)=>n+x,0);
        const annual=[missing.slice(0,366),missing.slice(366)].map(days=>sum(days)<=days.length*demand*100);
        const windows=Array.from({length:725},(_,j)=>sum(missing.slice(j,j+7)));
        const peak=Math.max(...windows);
        const start=windows.indexOf(peak);
        return {demand, annual, peak, start, windows, daily:missing.slice(start,start+7)};
      });
      for (const budget of [0,100,495,496,500,700,2100]) {
        const ok=r=>r.annual.every(Boolean) && r.peak<=budget*1000;
        const last=ledger.filter(ok).at(-1);
        const firstFail=ledger.find(r=>!ok(r));
        const {best,next}=demandPlan(c.tenths,config,budget);
        for (const [actual, expected] of [[best,last],[next,firstFail]]) {
          assert.equal(actual?.demand,expected?.demand);
          if (!expected) continue;
          assert.equal(actual.tank,config.tank);
          assert.equal(actual.pass,ok(expected));
          assert.equal(actual.peak,expected.peak);
          assert.equal(actual.start,expected.start);
          assert.equal(actual.over,expected.windows.filter(n=>n>budget*1000).length);
          assert.deepEqual(actual.years.map(y=>y.target),expected.annual);
          assert.deepEqual(actual.daily,expected.daily);
        }
      }
    }
  }
});

test('changing the backup limit keeps a chosen tank outside the new shortlist', () => {
  const rain = cities.hcm.tenths;
  const first = weekPlan(rain,base,500);
  assert.equal(first.both.tank,12250);
  assert.equal(first.selected,null);
  const next = weekPlan(rain,base,700,first.both.tank);
  assert.equal(next.current.tank,2000);
  assert.equal(next.both.tank,9000);
  assert.ok([next.previous,next.annual,next.current,next.best].every(row=>row.tank!==12250));
  assert.equal(next.selected.tank,12250);
  assert.deepEqual(next.selected.daily,first.both.daily);
  assert.equal(next.selected.peak,337200);
  assert.equal(next.selected.over,0);
});

test('a retained tank gets fresh pass and count results, even at the threshold', () => {
  const rain = cities.hcm.tenths;
  for (const [limit,over] of [[0,10],[337,4],[338,0],[700,0],[2100,0]]) {
    const {selected}=weekPlan(rain,base,limit,12250);
    assert.equal(selected.over,over);
    assert.equal(selected.pass,over===0);
    assert.equal(selected.peak,337200);
    assert.deepEqual(selected,weekPlan(rain,{...base,tank:12250},limit).current);
  }
});

test('the optional selection accepts only a tested capacity and never changes the recommendation', () => {
  const rain=cities.hcm.tenths;
  for (const bad of [0,249,251,15001,'9000',null,NaN,Infinity])
    assert.throws(()=>weekPlan(rain,base,500,bad),RangeError);
  const expected=weekPlan(rain,base,500);
  for (let tank=250;tank<=15000;tank+=250) {
    const p=weekPlan(rain,base,500,tank);
    assert.equal(p.selected.tank,tank);
    assert.deepEqual({...p,selected:null},expected);
  }
});
