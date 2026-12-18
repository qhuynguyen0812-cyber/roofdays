'use strict';
const $ = id => document.getElementById(id);
const fmt = (n,digits=0) => n.toLocaleString('en-US',{maximumFractionDigits:digits});
const L = n => fmt(n,1)+' L';
const initial = {area:80,tank:2000,demand:100,efficiency:80};
const fields = [
 ['area','Roof footprint',10,200,5,' m²'],
 ['tank','Tank capacity',250,15000,250,' L'],
 ['demand','Water used per day',20,300,5,' L'],
 ['efficiency','Collection efficiency',50,100,5,'%']
];
let even=false,city,year,setup,result,suggested;
let weeklyLimit=500;
function date(i,iso=false) {
  const d=new Date(Date.UTC(year,0,i+1));
  return iso?d.toISOString().slice(0,10):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
}
$('picture').innerHTML=gardenArt();
for (const [key,title,min,max,step] of fields) {
  $('inputs').insertAdjacentHTML('beforeend','<label for="'+key+'"><span class="row">'+title+'<output id="'+key+'N" for="'+key+'"></output></span><input type="range" id="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+initial[key]+'"></label>');
}
$('months').innerHTML='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map(m=>'<div>'+m+'</div>').join('');
function draw() {
  const w=1200/result.rows.length;
  const points=result.rows.map((r,i)=>[(i+.5)*w,78-75*r.end/setup.tank].join(',')).join(' ');
  const need=result.rows.map((r,i)=>r.backup?'<rect x="'+i*w+'" width="'+(w+.2)+'" y="86" height="12"/>':'').join('');
  $('plot').innerHTML='<rect width="1200" height="79" fill="#edf3ef"/><path fill="#69c0c8" fill-opacity=".55" d="M0 79 L'+points+' L1200 79Z"/><polyline fill="none" stroke="#087e90" stroke-width="2" points="'+points+'"/><g fill="#bf542b">'+need+'</g><path id="focus" stroke="#133c35" stroke-width="2" d="M0 0V102"/>';
}
function focusDay() {
  const i=Number($('day').value), r=result.rows[i];
  $('date').textContent=date(i);
  $('reading').textContent=date(i)+'  ·  '+fmt(r.mm,2)+' mm rain  ·  '+L(r.end)+' left  ·  '+L(r.backup)+' backup';
  $('day').setAttribute('aria-valuetext',date(i)+', '+L(r.end)+' remaining, '+L(r.backup)+' backup');
  $('rain').textContent=fmt(r.mm,2)+' mm';
  $('input').textContent=L(r.inflow);
  $('water').textContent=L(r.end);
  $('backup').textContent=L(r.backup);
  $('level').setAttribute('transform','translate(0 '+(280-116*r.end/setup.tank)+')');
  $('level').style.display=r.end?'':'none';
  $('drops').style.opacity=r.mm?Math.min(.92,.16+r.mm/16):0;
  $('focus').setAttribute('transform','translate('+((i+.5)*1200/result.rows.length)+' 0)');
}
function refresh() {
  setup={};
  for (const [key,,,,,unit] of fields) {
    setup[key]=Number($(key).value);
    $(key+'N').textContent=fmt(setup[key])+unit;
  }
  city=cities[$('city').value];year=Number($('year').value);
  const records=[2024,2025].map(y=>Roof.series(city.tenths,y));
  const rec=records[year-2024];
  const actual=Roof.run(rec,setup),flat=Roof.run(rec,setup,true);
  result=even?flat:actual;
  $('day').max=result.rows.length-1;
  $('daily').setAttribute('aria-pressed',String(!even));
  $('even').setAttribute('aria-pressed',String(even));
  $('volume').textContent=year+' · '+(even?'Even spread':'Daily rain');
  $('score').innerHTML=percent(result)+' <span>of demand met</span>';
  const diff=actual.backup-flat.backup;
  $('insight').innerHTML='<b>'+fmt(result.mm,1)+' mm of rain.</b> '+
    (Math.abs(diff)<.05?'Both patterns need the same backup volume to the nearest tenth of a litre.':
    'Spreading it evenly across the year would '+(diff>0?'cut':'raise')+' backup use by <b>'+L(Math.abs(diff))+'</b> compared with the daily record.');
  $('jump').disabled=!result.longest;
  $('jump').textContent=result.longest?result.longest+' day'+(result.longest===1?'':'s')+' · go to start →':'No backup needed';
  $('breakdown').textContent=L(result.served)+' supplied  ·  '+L(result.spill)+' overflow  ·  '+L(result.backup)+' backup';
  suggested=Roof.size(records,setup);
  $('sizing').innerHTML=suggested?'<b>'+L(suggested)+'</b> is the smallest tested tank that covers 90% of demand in each daily record.':'Even 15,000 L falls short in at least one daily record. Try a larger roof or less demand.';
  $('apply').hidden=!suggested||suggested===setup.tank;
  draw();focusDay();
}
$('day').oninput=focusDay;
$('inputs').oninput=refresh;
$('city').onchange=$('year').onchange=refresh;
$('daily').onclick=()=>{even=false;refresh()};
$('even').onclick=()=>{even=true;refresh()};
$('apply').onclick=()=>{if(suggested){$('tank').value=suggested;even=false;refresh();$('tank').focus()}};
$('jump').onclick=()=>{$('day').value=result.start;focusDay();$('day').focus()};
$('reset').onclick=()=>{
  for (const [key] of fields) $(key).value=initial[key];
  $('city').value='hcm';$('year').value=2024;even=false;weeklyLimit=500;
  refresh();$('day').value=171;focusDay();
};
function percent(run, digits=1) {
  const p = fmt(run.coverage,digits);
  if (!run.target && p==='90') return '&lt;90%';
  if (run.backup>0 && p==='100') return '&lt;100%';
  return p+'%';
}
function show(title,html) {
  $('title').textContent=title;$('detail').innerHTML=html;$('modal').showModal();
  $('detail').scrollTop=0;
}
$('compare').onclick=()=>{
  const limit=suggested || 15000;
  const options=[...new Set([setup.tank,limit-250,limit])].filter(v=>v>0).sort((a,b)=>a-b);
  const rows=options.map(tank=>{
    const values=[2024,2025].map(y=>Roof.run(Roof.series(city.tenths,y),{...setup,tank}));
    const ok=values.every(v=>v.target);
    return '<tr><th scope="row">'+L(tank)+'</th>'+values.map(v=>'<td>'+percent(v,2)+'</td>').join('')+
      '<td class="'+(ok?'pass':'miss')+'">'+(ok?'Yes':'No')+'</td></tr>';
  }).join('');
  show('Can we go one size smaller?',
    '<p>'+city.name+' · '+setup.area+' m² roof · '+setup.efficiency+'% capture · '+L(setup.demand)+'/day</p>'+
    '<p>Share of water supplied by the tank using daily rain. Each year must reach 90% before rounding.</p>'+
    '<table><thead><tr><th>Tank</th><th>2024</th><th>2025</th><th>Pass?</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<p><b>'+(suggested?(suggested===250?'250 L is the first size tested.':L(suggested)+' is the first passing size in 250 L steps.'):'No tested capacity meets the target.')+'</b> A larger tank can keep more rain for later. It cannot increase the rain that falls.</p>'+
    '<p>Each size starts empty in 2023 and carries water across years. The comparison always uses daily rain, even when the chart shows the even spread.</p>');
};
$('ledger').onclick=()=>{
  const i=Number($('day').value),r=result.rows[i];
  const line=(k,v)=>'<div class="row"><span>'+k+'</span><b>'+fmt(v,3)+' L</b></div>';
  show(date(i)+' · '+(even?'Even spread':'Daily rain'),
    '<p>'+fmt(r.mm,5)+' mm × '+setup.area+' m² × '+setup.efficiency+'% collection</p>'+
    line('Stored at dawn',r.before)+line('+ Collected',r.inflow)+line('− Overflow before watering',r.spill)+line('− Water drawn',r.used)+line('Stored at dusk',r.end)+
    '<p>Backup covers '+L(setup.demand)+' − '+L(r.used)+' = <b>'+L(r.backup)+'</b>. Displayed values are rounded.</p>');
};
$('notes').onclick=()=>show('The rain experiment',
  '<p><b>Make a prediction.</b> If the same rain fell in equal daily amounts, would a small tank still run dry? Switch to Even spread. Compare the orange gaps, then try a bigger tank.</p>'+
  '<p><b>Water balance.</b> One millimetre over one square metre yields one litre. Multiply rainfall by horizontal roof area and capture efficiency. Fill the tank, spill the excess, then draw up to the fixed daily demand. Backup supplies the rest. Coverage is the share of litres supplied by the tank.</p>'+
  '<p><b>Fair comparison.</b> The tank starts empty on 1 Jan 2023. Earlier years replay daily to set the opening level for both experiments ('+L(result.opening)+'). Even spread changes only the selected year. The sizing test replays both actual daily series for each candidate, in 250 L steps up to 15,000 L.</p>'+
  '<p><b>Limits.</b> A sheltered nursery gets no direct rain. Irrigation is fixed even on weekends. No evaporation, leaks or within-day storm timing are modeled. This classroom experiment cannot determine drinking-water quality or construction requirements.</p>'+
  '<p><b>Source.</b> <a href="'+city.url+'">ERA5 via Open-Meteo</a>, grid '+city.grid.join(', ')+', Vietnam local days, 2023–25. These are gridded estimates. Rain can differ at your school. Generated using Copernicus Climate Change Service information. <a href="https://doi.org/10.24381/cds.adbb2d47">ERA5</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>');
$('export').onclick=()=>{
  const table=['date,city,pattern,roof_m2,capacity_l,demand_l,collection_pct,rain_mm,opening_l,collected_l,overflow_l,used_l,backup_l,closing_l'];
  result.rows.forEach((r,i)=>table.push([date(i,true),city.name,even?'even':'daily',setup.area,setup.tank,setup.demand,setup.efficiency,...Object.values(r).map(v=>v.toFixed(6))].join(',')));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([table.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}));
  a.download=['roofdays',$('city').value,year,even?'even':'daily'].join('-')+'.csv';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
};
refresh();
$('outage').onclick=()=>{
  const study=year===2024?Roof.carryover(city.tenths,setup):null;
  const {windows,worst,wettest,baseBackup}=study?study.first:Roof.closures(Roof.series(city.tenths,year),setup);
  let extend=false;
  const top=study?study.windows[study.worst].total:0;
  const tail=study?study.windows.map(w=>Math.round(w.total/Math.max(top,1)*62)):[];
  const last=windows.length-1;
  const peak=Math.max(1,windows[worst].extra);
  const marker=windows.map(w=>Math.round(w.extra/peak*62));
  const bars=marker.map((v,i)=>v?'M'+i+' 64v-'+v:'').join('');
  show('When can the school disconnect the roof?',`
    <p>${city.name} · ${year} · ${L(setup.tank)} tank · ${L(setup.demand)}/day</p>
    <p>Repairs stop collection for seven days. Watering continues. Which week costs the most backup water?</p>
    ${study?`<div class="horizons" role="group" aria-label="Count extra backup through">
      <button id="annualOnly" aria-pressed="true">Through 2024</button>
      <button id="following" aria-pressed="false">Through 2025</button>
    </div>`:'<p class="limit">Rain records end in December 2025. Choose 2024 on the main page to follow a repair into the next year.</p>'}
    <div class="experiments">
      <button id="wet">Most rain</button><button id="cost">Most extra backup</button>
    </div>
    <label for="week" id="windowLabel">First day of repairs</label>
    <div class="windowChart">
      <svg viewBox="-1 0 ${windows.length+1} 66" preserveAspectRatio="none" aria-hidden="true">
        <path id="outcomes" d="${bars}" stroke="#ad4926" stroke-width="1.1"/>
        <path id="cursor" d="M0 0V66" stroke="#113d37" stroke-width="1.7"/>
      </svg>
      <input type="range" id="week" min="0" max="${last}" step="1" value="0">
    </div>
    <div class="scale"><span>1 Jan</span><span id="topScale">Extra backup · 0 to ${L(windows[worst].extra)}</span><span>25 Dec</span></div>
    <div id="comparison"></div>
    <section id="repair" aria-live="polite" aria-atomic="true"></section>
    <details><summary>How to read the bars</summary>
    <p>Each bar is one possible start date. Its height shows the extra backup used through the selected end date. Zero has no bar. The buttons choose the first tied start. There are ${windows.length} complete windows within ${year}.</p>
    <p>All trials use daily rain, the same opening water and the design above. The main chart and CSV stay unchanged. Lost storage can carry into next year. The display rounds litres to three decimal places.</p></details>`);
  const amount=v=>fmt(v,3)+' L';
  const line=(k,v)=>'<div class="row"><span>'+k+'</span><b>'+amount(v)+'</b></div>';
  function choose(i){
    const w=windows[i], range=date(i).slice(0,-5)+' – '+date(i+6);
    $('week').value=i;
    $('week').setAttribute('aria-valuetext',range);
    $('cursor').setAttribute('transform','translate('+i+' 0)');
    $('wet').setAttribute('aria-pressed',String(i===wettest));
    $('cost').setAttribute('aria-pressed',String(i===(extend?study.worst:worst)));
    if(extend){
      const next=study.windows[i];
      const day25=d=>date(366+d);
      const first=w.first>=0?date(w.first):next.firstDay>=0?day25(next.firstDay):null;
      const lost=next.catchUp>=0?'The tanks hold the same amount again on '+day25(next.catchUp)+'.':
        w.closing?'A storage gap remains at the end of the record.':'Both tanks enter January with the same amount.';
      const split=(title,litres,cls)=>`<div class="slice"><span>${title}</span>
        <div aria-hidden="true"><i class="${cls}" style="width:${100*litres/Math.max(top,0.001)}%"></i></div>
        <b>${amount(litres)}</b></div>`;
      $('repair').innerHTML=`<strong>${range}</strong>
        <div class="repairTotal">+${amount(next.total)} backup over two years</div>
        ${split('2024',w.extra,'current')}${split('2025',next.later,'nextYear')}
        <p>${first?'First extra shortage on <b>'+first+'</b>.':'No extra shortage by the end of 2025.'} ${lost}</p>
        <details><summary>Trace the storage gap</summary>
        ${line('Collection missed',w.missed)}${line('− Overflow avoided in 2024',w.saved)}
        ${line('− Extra backup in 2024',w.extra)}${line('= Missing on 1 Jan 2025',w.closing)}
        ${line('− Overflow avoided in 2025',next.avoided)}${line('− Remaining gap at year end',next.remaining)}
        ${line('= Extra backup in 2025',next.later)}
        <p>Both tanks receive the same daily rain again after repairs. Empty space can catch later overflow. Only a shortage increases backup use.</p></details>`;
      return;
    }
    $('repair').innerHTML='<strong>'+range+'</strong>'+
      '<div class="repairTotal">+'+amount(w.extra)+' backup</div>'+
      '<div>Annual backup goes from '+amount(baseBackup)+' to '+amount(baseBackup+w.extra)+'.</div>'+
      '<p>'+(w.first===-1?'No additional shortage this year.':'First extra shortage on <b>'+date(w.first)+'</b>'+(w.first>i+6?' after repairs end.':'.'))+'</p>'+
      line('Collection missed',w.missed)+line('− Overflow avoided',w.saved)+line('− Less water left on 31 Dec',w.closing)+line('= Extra backup',w.extra);
  }
  $('week').oninput=()=>choose(+$('week').value);
  $('cost').onclick=()=>choose(extend?study.worst:worst);
  function horizon(next){
    extend=next;
    $('annualOnly').setAttribute('aria-pressed',String(!next));
    $('following').setAttribute('aria-pressed',String(next));
    $('outcomes').setAttribute('d',next?tail.map((v,i)=>v?'M'+i+' 64v-'+v:'').join(''):bars);
    $('topScale').textContent='Extra backup · 0 to '+amount(next?top:windows[worst].extra);
    const summary=top===0?'No week increases backup in either year.':
      !windows[worst].extra?'No impact on 2024 backup. The first two-year peak starts '+date(study.worst)+'.':
      study.worst===worst?'The earliest peak stays on '+date(worst)+'.':
      'The earliest peak moves from '+date(worst).slice(0,-5)+' to '+date(study.worst).slice(0,-5)+'.';
    $('comparison').textContent=next?
      summary+' '+study.count+' of '+windows.length+' starts increase backup in 2025.':
      'Keep this week selected and follow the tank into 2025.';
    choose(+$('week').value);
  }
  $('wet').onclick=()=>choose(wettest);
  choose(wettest);
  if(study){
    $('annualOnly').onclick=()=>horizon(false);
    $('following').onclick=()=>horizon(true);
    horizon(false);
  }
};
if(location.hash==='#carry'){
  $('outage').click();
  if($('following')){
    $('following').click();
    $('cost').click();
  }
}

// The school can have enough over the year and still run out in a single week.
$('weekly').onclick = () => {
  show('Can the school cover its hardest week?',
    '<p>'+city.name+' · '+setup.area+' m² · '+setup.efficiency+'% capture · '+L(setup.demand)+'/day</p>'+
    '<p>Keep the 90% target for each year. Now limit how much outside water the garden can use in <b>any seven days in a row</b>.</p>'+
    '<div class="cap"><label for="budget">Backup limit per 7 days (L)</label>'+
    '<input id="budget" aria-describedby="advice" type="number" inputmode="numeric" min="0" max="2100" step="1" value="'+weeklyLimit+'"></div>'+
    '<div id="advice" role="status"></div>'+
    '<section id="weekOutput" aria-label="Tank comparison">'+
    '<div id="weekRows" role="group" aria-label="Select a tank to see its worst week"></div>'+
    '<details id="fixed"><summary id="fixedTitle"></summary>'+
    '<section id="demandResults" aria-label="Daily demand comparison" aria-live="polite"></section></details>'+
    '<div id="trace" aria-live="polite"></div>'+
    '<button id="inspect">Show the first day on the chart →</button>'+
    '<p class="limit">All 725 overlapping windows in 2024–25, including six across New Year. The earliest tie is shown. Each tank starts empty in 2023. The limit is a classroom assumption. This test uses daily rain without repairs.</p></section>');
  const amount = ml => fmt(ml / 1000, 3);
  const dayAt = offset => new Date(Date.UTC(2024, 0, offset + 1));
  const stamp = offset => dayAt(offset).toLocaleDateString('en-GB',
    {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  let selected;
  const input = $('budget');
  function useDesign(row) {
    const dateToInspect = dayAt(row.start);
    $('modal').close();
    $('tank').value = row.tank;
    $('demand').value = row.demand;
    $('year').value = dateToInspect.getUTCFullYear();
    even = false;
    refresh();
    $('day').value = (dateToInspect.getTime() - Date.UTC(year,0,1)) / 86400000;
    focusDay();
    $('day').focus();
  }
  function compareDemand() {
    const panel = $('demandResults');
    panel.replaceChildren();
    if (!$('fixed').open || $('weekOutput').hidden || !selected) return;
    const {best, next} = Roof.demandPlan(city.tenths, {...setup, tank:selected.tank}, weeklyLimit);
    const examples = [best, next].filter(Boolean);
    const statement = !best ? 'Even 20 L/day falls short.' :
      !next ? '300 L/day passes. It is the largest draw tested.' :
      'Largest passing amount · '+L(best.demand)+'/day';
    const cause = row => {
      const issues = [];
      row.years.forEach((year,i) => {
        if (!year.target) issues.push((2024+i)+' below 90%');
      });
      if (row.over) issues.push(amount(row.peak-weeklyLimit*1000)+' L over at peak. '+row.over+
        (row.over===1 ? ' window exceeds' : ' windows exceed')+' the limit.');
      return issues.join(' · ') || 'Both goals met';
    };
    panel.innerHTML = '<p class="conclusion">'+statement+'</p>'+
      '<p>'+city.name+' · '+setup.area+' m² · '+setup.efficiency+'% capture</p>'+
      '<p>Cover at least 90% each year. Use at most '+L(weeklyLimit)+' of backup in any seven days.</p>'+
      '<table><caption>Annual supply and peak seven-day backup</caption>'+
      '<thead><tr><th scope="col">L/day</th><th scope="col">2024</th><th scope="col">2025</th><th scope="col">Peak (L)</th></tr></thead>'+
      '<tbody>'+examples.map(row => '<tr><th scope="row">'+row.demand+'</th>'+
        row.years.map(y => '<td>'+percent(y,2)+'</td>').join('')+'<td>'+amount(row.peak)+'</td></tr>').join('')+
      '</tbody></table><div class="capacityRows">'+examples.map(row =>
        '<div class="capacityRow"><div><b class="'+(row.pass?'pass':'miss')+'">'+L(row.demand)+'/day</b>'+
        '<span>'+cause(row)+'</span></div><button type="button" aria-label="Try '+L(row.demand)+' per day with a '+L(row.tank)+' tank">Try '+L(row.demand)+'/day</button></div>').join('')+'</div>'+
      '<p class="limit">Range 20–300 L/day in 5 L steps. Try a design on the chart to see its earliest peak week.</p>';
    panel.querySelectorAll('button').forEach((btn,i) => btn.onclick = () => useDesign(examples[i]));
  }
  const reveal = () => {
    if ($('modal').open && $('fixed')?.open) $('fixed').scrollIntoView({block:'start'});
  };
  $('fixed').ontoggle = event => {
    if (event.target !== $('fixed')) return;
    compareDemand();
    if ($('fixed')?.open && document.activeElement !== input) reveal();
  };
  function compareWeek() {
    const limit = input.valueAsNumber;
    const valid = Number.isInteger(limit) && limit >= 0 && limit <= 2100;
    input.setAttribute('aria-invalid', String(!valid));
    $('weekOutput').hidden = !valid;
    if (!valid) {
      $('advice').textContent = 'Enter a whole number of litres from 0 to 2,100.';
      return;
    }
    weeklyLimit = limit;
    const plan = Roof.weekPlan(city.tenths, setup, limit, selected?.tank);
    const base = plan.annual;
    $('advice').textContent = !base ? 'Even 15,000 L misses the annual target. Change the roof or demand.' :
      !plan.both ? L(base.tank)+' meets the annual target. No tested size meets both goals.' :
      base.pass ? L(base.tank)+' is the smallest tank that meets both goals.' :
      'The annual test needs '+L(base.tank)+'. Both goals need '+L(plan.both.tank)+' in 250 L steps.';
    const list = [base, plan.previous, plan.best, plan.current, plan.selected].filter(Boolean);
    const rows = [...new Map(list.map(r => [r.tank, r])).values()].sort((a,b) => a.tank-b.tank);
    const max = Math.max(1, limit * 1000, ...rows.map(r => r.peak));
    const pct = x => (x / max * 100).toFixed(4) + '%';
    $('weekRows').innerHTML = '<div class="weekLine"><span>Tank</span><span>Peak backup</span><span>Both?</span></div>' +
      rows.map(r => '<button type="button" class="weekLine" data-size="'+r.tank+'"><span>'+L(r.tank)+'</span>'+
        '<span>'+amount(r.peak)+' L<span aria-hidden="true" class="rail"><i style="width:'+pct(r.peak)+'"></i>'+
        '<b style="left:'+pct(limit*1000)+'"></b></span></span>'+
        '<span class="'+(r.pass?'pass':'miss')+'">'+(r.pass?'Yes':'No')+'</span></button>').join('')+
      '<div class="limit">Select a tank to keep it in view as you change the limit. The line marks '+L(limit)+'.</div>';
    const buttons = Array.from($('weekRows').querySelectorAll('button'));
    function choose(r) {
      selected = r;
      $('fixedTitle').textContent = 'Daily watering with a '+L(r.tank)+' tank';
      compareDemand();
      buttons.forEach(b => b.setAttribute('aria-pressed',String(+b.dataset.size === r.tank)));
      const delta = r.peak - limit * 1000;
      const reason = !r.annual ? 'Annual target missed.' : 'Annual target met.';
      const outcome = delta > 0 ? amount(delta)+' L over the limit.' :
        delta === 0 ? 'Exactly at the limit.' : amount(-delta)+' L below the limit.';
      $('trace').innerHTML = '<b>'+L(r.tank)+' tank at '+L(r.demand)+'/day</b>'+
        '<div>Peak backup <b>'+amount(r.peak)+' L</b></div>'+
        '<div>'+stamp(r.start)+' – '+stamp(r.start+6)+'</div>'+
        '<div class="dayKey">Day of month · Backup (L)</div><ol aria-label="Daily backup in litres">'+r.daily.map((v,i) =>
          '<li><span>'+dayAt(r.start+i).getUTCDate()+'</span>'+
          '<span class="tube" aria-hidden="true"><i style="height:var(--fill);--fill:'+(100*v/(setup.demand*1000))+'%"></i></span>'+
          '<b>'+amount(v)+'</b></li>').join('')+'</ol>'+
        '<div>'+reason+' '+outcome+' '+r.over+' of 725 windows exceed the limit.</div>';
      $('inspect').textContent = r.peak ? 'Inspect '+stamp(r.start)+' on the chart →' : 'Use this tank →';
    }
    buttons.forEach((btn,i) => btn.onclick = () => choose(rows[i]));
    choose(plan.selected || base || plan.best);
  }
  input.oninput = compareWeek;
  $('inspect').onclick = () => {
    if (!$('weekOutput').hidden) useDesign(selected);
  };
  compareWeek();
};
function openLimit(forCurrentTank) {
  $('weekly').click();
  if (forCurrentTank) $('weekRows').querySelector('[data-size="'+setup.tank+'"]').click();
  const details = $('fixed');
  details.open = true;
  // Focus once on open. A deferred focus can interrupt the first edit.
  $('fixedTitle').focus({preventScroll:true});
  details.scrollIntoView({block:'start'});
}
$('dailyLimit').onclick = () => openLimit(true);
if (location.hash === '#week') $('weekly').click();
if (location.hash === '#capacity') openLimit(false);
