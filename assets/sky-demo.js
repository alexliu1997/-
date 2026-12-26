/* 只給預覽版用：調整時間的拉條。這個檔案和載入它的那一行只在 sky-time-demo 分支，不會合併上線。 */
(function(){
  if(!/(^|\.)githack\.com$/.test(location.hostname)||!window.DWCover||!DWCover.setHour) return;
  const Q=new URLSearchParams(location.search), NAMES={winter:'冬',spring:'春',summer:'夏',autumn:'秋'};
  if(Q.has('nobar')) return;
  const st=document.createElement('style');
  st.textContent=`.skybar{ position:sticky; top:0; z-index:40; display:grid; grid-template-columns:auto minmax(0,1fr) auto auto; align-items:center; gap:4px 12px; margin:-16px -16px 16px; padding:8px 16px; background:var(--surface); color:var(--fg); border-bottom:1px solid var(--line2); font:14px/1.3 var(--ui) }
  .skybar output{ font:400 24px/1 var(--serif); min-width:62px; font-variant-numeric:tabular-nums }
  .skybar input{ width:100%; height:48px; margin:0; accent-color:var(--accent); cursor:pointer; touch-action:pan-y }
  .skybar button{ min-height:48px; min-width:48px; padding:0 10px; border:1px solid var(--line2); background:none; color:inherit; font:inherit; cursor:pointer }
  .skybar button[aria-pressed=true]{ background:var(--fg); color:var(--bg); border-color:var(--fg) }
  .skybar .se{ grid-column:1/-1; display:flex; gap:8px; align-items:center } .skybar .se button{ flex:1; max-width:88px } .skybar .se span{ color:var(--muted); font-size:12px }
  @media (min-width:840px){ .skybar{ grid-template-columns:auto minmax(0,1fr) auto auto auto; margin:-20px -36px 20px; padding:8px 36px } .skybar .se{ grid-column:auto } .skybar .se button{ min-width:48px } }`;
  document.head.append(st);
  const bar=document.createElement('div'); bar.className='skybar'; bar.setAttribute('role','group'); bar.setAttribute('aria-label','預覽：調整時間和季節');
  bar.innerHTML=`<output></output><input type="range" min="0" max="1439" step="5" aria-label="時間"><button type="button" data-k="play">播放</button><button type="button" data-k="now">現在</button><div class="se">${Object.keys(NAMES).map(k=>`<button type="button" data-s="${k}">${NAMES[k]}</button>`).join('')}</div>`;
  const pv=document.querySelector('.pvbar'), app=document.getElementById('app'); pv?pv.after(bar):app.before(bar);
  const out=bar.querySelector('output'), rg=bar.querySelector('input'), play=bar.querySelector('[data-k=play]');
  let live=!Q.has('hour'), raf=0, last=0, m=DWCover.hour()*60;
  const show=()=>{ rg.value=m; out.textContent=String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0'); rg.setAttribute('aria-valuetext',out.textContent); bar.querySelector('[data-k=now]').setAttribute('aria-pressed',live);
    bar.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===DWCover.season())) };
  const set=v=>{ m=(v+1440)%1440; live=false; DWCover.setHour(m/60); show() };
  const stop=()=>{ cancelAnimationFrame(raf); raf=0; play.textContent='播放' };
  const run=t=>{ set(m+Math.min(60,t-last)/1000*60); last=t; raf=requestAnimationFrame(run) };   // 一秒走一小時
  rg.addEventListener('input',()=>{ stop(); set(+rg.value) });
  bar.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.k==='play'){ if(raf) stop(); else{ play.textContent='暫停'; last=performance.now(); raf=requestAnimationFrame(run) } }
    else if(b.dataset.k==='now'){ stop(); live=true; DWCover.setHour(null); m=DWCover.hour()*60; show() }
    else{ DWCover.setSeason(b.dataset.s); show() } });
  setInterval(()=>{ if(live){ m=DWCover.hour()*60; show() } },15000);
  show();
})();
