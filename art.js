'use strict';
function gardenArt() {
  const repeat = (n, fn) => Array.from({length:n},(_,i) => fn(i)).join('');
  const tree = (x,y,s) => '<use href="#tree" transform="translate('+x+' '+y+') scale('+s+')"/>';
  return `<svg viewBox="0 0 760 340" xmlns="http://www.w3.org/2000/svg">
  <defs>
   <linearGradient id="zinc" x1="0" y1="1" x2=".9" y2="0"><stop stop-color="#23645f"/><stop offset="1" stop-color="#539990"/></linearGradient>
   <linearGradient id="glass"><stop stop-color="#9bc8c3"/><stop offset=".24" stop-color="#f6fff4"/><stop offset="1" stop-color="#85ada2"/></linearGradient>
   <linearGradient id="lake"><stop stop-color="#138aa1"/><stop offset=".28" stop-color="#46c2d3"/><stop offset="1" stop-color="#006686"/></linearGradient>
   <g id="tree"><ellipse rx="28" ry="8" cy="3" cx="9" fill="#356852" opacity=".18"/><path d="M0 0v-50" stroke="#835d3d" stroke-width="7"/>
   <path fill="#538c51" d="M0-18Q-35-18-26-52T0-98Q18-101 28-55T0-18"/>
   <path fill="#8fbf64" d="M-6-24Q-35-34-19-77Q-4-112 12-90Q-8-75-6-24"/>
   <path fill="none" stroke="#284e3f" stroke-width="3" d="M0-11v-51M0-27l14-16M0-40l-11-13"/></g>
   <g id="sprout"><path d="M0 1Q-16-1-14-14Q-1-13 0 1" fill="#61934d"/><path d="M0 0Q0-18 15-19Q15-4 0 0" fill="#317759"/><path d="M0 1Q-8-15 1-20Q9-10 0 1" fill="#b0d877"/></g>
   <g id="planter"><path d="m0 0 96-32 49 16-96 33Z" fill="#a2633d" stroke="#eab273" stroke-width="5"/><path d="M0 0v14l49 17V17Z" fill="#ce7c47"/><path d="M49 17v14l96-33v-14Z" fill="#a05234"/>
   ${repeat(4,i=>'<use href="#sprout" x="'+(24+i*22)+'" y="'+(-i*7-3)+'"/><use href="#sprout" x="'+(48+i*22)+'" y="'+(5-i*7)+'"/>')}</g>
   <g id="window"><rect width="35" height="36" rx="1" fill="#fff3d7" x="-2" y="-2"/><rect width="31" height="32" fill="#356464"/><path d="M2 3h27L3 27Z" fill="#78b8aa"/>
   <path stroke="#e8dec4" stroke-width="2" d="M15 0v32M0 11h31"/><path stroke="#a17148" stroke-width="3" d="M-3 35h37"/></g>
   <clipPath id="shell"><path d="M500 165a63 18 0 0 1 126 0V280a63 18 0 0 1-126 0Z"/></clipPath>
  </defs>
  <circle cx="81" cy="114" r="32" fill="#fff1b9"/>
  <g fill="#fffefa" opacity=".8"><path d="M8 129q5-13 20-12q11-21 29-6q16-1 19 18Z"/><path d="M430 75q0-14 18-12q20-34 45 0q20-2 23 12Z"/></g>
  <path d="M0 167Q82 146 165 153T360 168Q510 140 606 127T760 143V340H0Z" fill="#b8d9b9"/>
  <path d="M0 181Q95 168 276 185T568 172Q716 139 760 164V340H0Z" fill="#cde2b7"/>
  <path d="M0 286 96 253 314 320 672 198 760 227V261L514 340H0Z" fill="#f3e9bd"/>
  <path d="m0 318 122-44 217 66H0Zm425 22 335-111v111Z" fill="#d9e9c6"/>
  ${tree(42,202,.73)}${tree(78,231,.96)}${tree(681,191,1.04)}${tree(729,186,.71)}${tree(643,169,.65)}
  <path fill="#88ac84" opacity=".48" d="M100 229 254 293 517 211 353 152Z"/>
  <path fill="#fff2d6" d="m108 144 77-55 70 99v93L108 233Z"/>
  <path fill="#edc783" d="m255 195 200-68v88l-200 66Z"/>
  <path fill="#bd8254" d="m255 195 200-68v21l-200 68Z"/>
  <path d="m108 222 147 48 200-66v11l-200 66-147-48Z" fill="#cc7751"/>
  <g transform="matrix(1 .328 0 1 124 169)"><use href="#window"/><use href="#window" x="75"/><path d="M41 55V8h28v47" fill="#3e6b62"/><rect x="45" y="12" width="20" height="18" fill="#96c6b4"/><circle cx="62" cy="38" r="2" fill="#ffcc63"/></g>
  <path d="m186 117 21 36-43-14Z" fill="#d7b375"/>
  <g transform="matrix(1 -.33 0 1 278 213)">${repeat(4,i=>'<use href="#window" x="'+(i*45)+'"/>')}</g>
  <path d="m87 149 91-65 209-65-91 65Z" fill="#81b9a6"/><path d="m178 84 209-65 90 109-211 71Z" fill="url(#zinc)"/>
  ${repeat(17,i=>'<path d="M'+(180+i*12.75)+' '+(85-i*3.98)+'l88 112" stroke="#a4d7c0" stroke-width="2" opacity=".53"/>')}
  <path d="m87 149 91-65 88 115" stroke="#153f3e" stroke-width="8" fill="none"/>
  <path d="m178 81 209-65" stroke="#eaf4dc" stroke-width="5"/>
  <path d="m266 199 211-71 40 15v41" stroke="#203f39" stroke-width="12" stroke-linejoin="round" fill="none"/>
  <path d="m266 196 211-71 40 15v41" stroke="#feb35e" stroke-width="7" stroke-linejoin="round" fill="none"/>
  <g id="drops" stroke="#246c88" stroke-width="1.8" stroke-linecap="round">${repeat(54,i=>'<path d="M'+(129+39*(i%9)+(i*13%23))+' '+(27+18*Math.floor(i/9)+(i*7%13))+'l-4 9" stroke="'+(i%9>=3?'#b9ebfb':'#287b9b')+'"/>')}</g>
  <ellipse cx="574" cy="286" rx="90" ry="20" fill="#588661" opacity=".34"/>
  <path d="M500 165v115a63 18 0 0 0 126 0V165Z" fill="url(#glass)" stroke="#437269" stroke-width="3"/>
  <g clip-path="url(#shell)"><g id="level"><rect x="499" width="128" height="158" fill="url(#lake)"/><ellipse cx="563" rx="63" ry="17" fill="#85e0e2"/></g>
  <path fill="#fff" opacity=".27" d="M519 168h8v128h-8Z"/>${repeat(5,i=>'<path d="M587 '+(195+20*i)+'h'+(i%2?9:16)+'" stroke="#133d40" stroke-width="3"/>')}</g>
  <ellipse cx="563" cy="164" rx="65" ry="19" fill="#346860"/><ellipse cx="563" cy="159" rx="65" ry="18" fill="#649889"/>
  <ellipse cx="563" cy="155" rx="30" ry="9" fill="#285b54"/><ellipse cx="563" cy="152" rx="30" ry="8" fill="#a7ccab"/>
  <path d="M510 262h-26v13" fill="none" stroke="#305e54" stroke-width="8"/><path d="M495 261v-11m-9 0h18" stroke="#bb5c37" stroke-width="5"/>
  <g><use href="#planter" x="265" y="302"/><use href="#planter" x="347" y="319"/><use href="#planter" x="625" y="254"/></g>
  ${tree(37,319,1.22)}${tree(105,314,.77)}${tree(705,350,1.11)}
  </svg>`;
}
