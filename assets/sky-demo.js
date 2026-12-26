/* 只給預覽版用：調整時間的拉條。這個檔案和載入它的那一行只在 sky-time-demo 分支，不會合併上線。 */
(function(){
  if(!/(^|\.)githack\.com$/.test(location.hostname)||!window.DWCover||!DWCover.setHour) return;
  const Q=new URLSearchParams(location.search), NAMES={winter:'冬',spring:'春',summer:'夏',autumn:'秋'};
  const st=document.createElement('style');
  st.textContent=`body{ overflow-x:clip } .skybar{ position:sticky; top:0; z-index:40; display:grid; grid-template-columns:auto minmax(0,1fr) auto auto; align-items:center; gap:4px 12px; margin:-16px -16px 16px; padding:8px 16px; background:var(--surface); color:var(--fg); border-bottom:1px solid var(--line2); font:14px/1.3 var(--ui) }
  .skybar output{ font:400 24px/1 var(--serif); min-width:62px; font-variant-numeric:tabular-nums }
  .skybar input{ width:100%; height:48px; margin:0; accent-color:var(--accent); cursor:pointer; touch-action:pan-y }
  .skybar button{ min-height:48px; min-width:48px; padding:0 10px; border:1px solid var(--line2); background:none; color:inherit; font:inherit; cursor:pointer }
  .skybar button[aria-pressed=true]{ background:var(--fg); color:var(--bg); border-color:var(--fg) }
  .skybar .rg{ position:relative } .skybar .rg i{ position:absolute; top:4px; width:2px; height:12px; margin-left:-1px; background:var(--accent-text); pointer-events:none }
  .skybar .sun{ grid-column:1/-1; font-size:14px; color:var(--fg); font-variant-numeric:tabular-nums }
  .skybar .se{ grid-column:1/-1; display:flex; gap:8px; align-items:center } .skybar .se button{ flex:1; max-width:88px } .skybar .se span{ color:var(--muted); font-size:12px }
  @media (min-width:840px){ .skybar{ grid-template-columns:auto minmax(0,1fr) auto auto auto auto; margin:-20px -36px 20px; padding:8px 36px } .skybar .se,.skybar .sun{ grid-column:auto } .skybar .se button{ min-width:48px } }`;
  document.head.append(st);
  const bar=document.createElement('div'); bar.className='skybar'; bar.setAttribute('role','group'); bar.setAttribute('aria-label','預覽：調整時間和季節');
  bar.innerHTML=`<output></output><span class="rg"><input type="range" min="0" max="1439" step="1" aria-label="時間"><i></i><i></i></span><button type="button" data-k="play">播放</button><button type="button" data-k="now">現在</button><div class="sun"></div><div class="se">${Object.keys(NAMES).map(k=>`<button type="button" data-s="${k}">${NAMES[k]}</button>`).join('')}</div>`;
  const pv=document.querySelector('.pvbar'), app=document.getElementById('app'); pv?pv.after(bar):app.before(bar);
  const out=bar.querySelector('output'), rg=bar.querySelector('input'), play=bar.querySelector('[data-k=play]');
  let live=!Q.has('hour'), raf=0, last=0, m=DWCover.hour()*60;
  const hm=v=>{ v=Math.round(v)%1440; return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0') }, marks=bar.querySelectorAll('.rg i');
  const show=()=>{ const T=DWCover.sunTimes(), d=DWCover.day(), n={'2-20':'春分','5-21':'夏至','8-23':'秋分','11-22':'冬至'}[d.getMonth()+'-'+d.getDate()];
    bar.querySelector('.sun').textContent=(d.getMonth()+1)+' 月 '+d.getDate()+' 日'+(n?'（'+n+'）':'')+'　日出 '+hm(T.rise*60)+'　日落 '+hm(T.set*60);
    [T.rise,T.set].forEach((x,i)=>{ marks[i].style.left='calc(8px + (100% - 16px) * '+(x/24).toFixed(4)+')' });
    rg.value=m; out.textContent=hm(Math.floor(m)); rg.setAttribute('aria-valuetext',out.textContent); bar.querySelector('[data-k=now]').setAttribute('aria-pressed',live);
    bar.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===DWCover.season())) };
  const set=v=>{ m=(v+1440)%1440; live=false; DWCover.setHour(m/60); show() };
  const stop=()=>{ cancelAnimationFrame(raf); raf=0; play.textContent='播放' };
  const run=t=>{ set(m+Math.max(0,Math.min(60,t-last))/1000*60); last=t; raf=requestAnimationFrame(run) };   // 一秒走一小時
  rg.addEventListener('input',()=>{ stop(); set(+rg.value) });
  bar.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.k==='play'){ if(raf) stop(); else{ play.textContent='暫停'; last=performance.now(); raf=requestAnimationFrame(run) } }
    else if(b.dataset.k==='now'){ stop(); live=true; DWCover.setHour(null); DWCover.setSeason(null); m=DWCover.hour()*60; show() }
    else{ DWCover.setSeason(b.dataset.s); show() } });
  setInterval(()=>{ if(live){ m=DWCover.hour()*60; show() } },15000);
  show();
})();
