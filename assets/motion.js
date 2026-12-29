/* 全站動畫。index.html 的 render() 在換畫面前後各呼叫一次 before()／after()，
   這裡只負責「怎麼動」，不碰學習資料；沒有載入這個檔案時網站照常運作，只是沒有動畫。
   動畫開關：系統「減少動態效果」或「我的」頁的開關，任一個關掉就全部不動。 */
(function(){
  'use strict';
  const root=document.documentElement, RM=matchMedia('(prefers-reduced-motion: reduce)');
  let want=true, sfx=false;
  const on=()=>want&&!RM.matches&&'animate' in Element.prototype;
  function sync(){ root.toggleAttribute('data-still',!on()); root.classList.toggle('fx',on()) }
  RM.addEventListener('change',()=>{ sync(); if(window.DWCover) DWCover.refresh() });
  const OUT='cubic-bezier(.16,1,.3,1)', SOFT='cubic-bezier(.3,.7,.3,1)', SPRING='cubic-bezier(.34,1.5,.5,1)';
  let seed=(Date.now()%2147483646)+1; const rnd=(a,b)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647);   // 裝飾專用亂數，不影響出題
  const $$=(s,r)=>[...(r||document).querySelectorAll(s)];
  const seenY=el=>{ const r=el.getBoundingClientRect(); return r.bottom>-40&&r.top<innerHeight+60&&r.width>0 };
  const anim=(el,kf,o)=>el&&el.animate(kf,Object.assign({duration:480,easing:OUT,fill:'backwards'},o));

  /* ---------- 進場順序 ---------- */
  const DEPTH={setup:0,home:0,me:0,parent:0,teacher:0,books:1,cal:1,browse:1,report:1,typesetup:1,set:2,flip:2,session:3,done:4};
  const NUM='.hm-nums b,.desk-summary b,.nums b,.kpis b,.stat b,.bignum,.sumrow b';
  let prev=null, firstHome=true, theming=false, moving=false;

  function rise(els,o){
    o=o||{}; let i=0;
    els.filter(Boolean).forEach(el=>{ if(!seenY(el)) return;
      anim(el,[{opacity:0,transform:`translate3d(${o.x||0}px,${o.y==null?16:o.y}px,0)`},{opacity:1,transform:'none'}],{duration:o.d||520,delay:(o.wait||0)+Math.min(i++,14)*(o.gap==null?42:o.gap)}) });
  }
  /* 數字往上數；原本的字尾（%、/85、天）保留不動 */
  function count(el,from,wait){
    const n=[...el.childNodes].find(x=>x.nodeType===3&&/^\s*\d+/.test(x.data)); if(!n) return;
    const m=/^(\s*)(\d+)([\s\S]*)$/.exec(n.data), to=+m[2]; if(to===from||to>99999) return;
    const full=n.data, t0=performance.now()+(wait||0), dur=Math.min(1100,420+Math.abs(to-from)*14);
    n.data=m[1]+from+m[3];
    (function step(t){ if(!n.isConnected) return; const k=Math.min(1,Math.max(0,(t-t0)/dur)), e=1-Math.pow(1-k,4);
      n.data=k<1?m[1]+Math.round(from+(to-from)*e)+m[3]:full; if(k<1) requestAnimationFrame(step) })(performance.now());
  }
  const STEP='.stepper b', numOf=b=>parseInt(b.firstChild&&b.firstChild.nodeType===3?b.firstChild.data:b.textContent,10);
  /* 數字一位一位滾（number-flow）：滾的那份疊在原本的數字上，滾完就拿掉，靜止時和原本完全一樣。
     套件沒載入、瀏覽器太舊、或數字後面帶著字，就用上面的 count() */
  function roll(b,from,wait){
    const NF=window.NumberFlow, n=b.firstChild; if(!NF||b.childNodes.length!==1||n.nodeType!==3||!/^\d{1,5}$/.test(n.data)) return false;
    const to=+n.data; if(from===to||isNaN(from)) return true;
    const box=document.createElement('fx-num'), f=new NF();
    box.className='nf'; box.setAttribute('aria-hidden','true'); box.style.color=getComputedStyle(b).color; box.append(f);
    f.format={useGrouping:false}; f.transformTiming={duration:720,easing:OUT}; f.opacityTiming={duration:320,easing:'ease-out'};
    b.classList.add('nf-on'); b.append(box); f.update(from);
    const g=document.createRange(); g.selectNodeContents(n); const A=g.getBoundingClientRect(), B=f.getBoundingClientRect(); box.style.top=(A.top+A.height/2-B.top-B.height/2)+'px';
    setTimeout(()=>f.isConnected&&f.update(to),(wait||0)+20);
    setTimeout(()=>{ box.remove(); b.classList.remove('nf-on') },(wait||0)+860);
    return true;
  }
  const widths=()=>$$('#app .bar>i').map(i=>i.style.width);

  /* ---------- 離場：舊畫面複製一份淡出，新畫面同時進來 ---------- */
  function ghost(app,dir,only){
    const src=only||app.querySelector('.hm,.wrap'); if(!src||src.getElementsByTagName('*').length>700) return;
    const r=src.getBoundingClientRect(), g=document.createElement('div'); g.className='fx-ghost'; g.setAttribute('aria-hidden','true'); g.inert=true;
    const c=src.cloneNode(true); c.removeAttribute('id'); $$('.nf',c).forEach(x=>{ x.parentNode.classList.remove('nf-on'); x.remove() }); $$('[id],[name],[data-a],[data-form]',c).forEach(x=>['id','name','data-a','data-form'].forEach(k=>x.removeAttribute(k)));
    c.style.cssText+=`;position:absolute;margin:0;left:${r.left}px;top:${r.top}px;width:${r.width}px;max-width:none`;
    const wrapEl=document.createElement('div'); wrapEl.className='fx-ghost-in'; wrapEl.id=''; wrapEl.dataset.page=app.dataset.page; wrapEl.append(c); g.append(wrapEl); document.body.append(g);
    /* 封面畫布複製不到內容，把目前這一格貼過去 */
    const a=src.querySelector('.hm-sky'), b=c.querySelector('.hm-sky'); if(a&&b&&a.width){ b.width=a.width; b.height=a.height; b.getContext('2d').drawImage(a,0,0) }
    const x=dir===0?0:-dir*(only?46:26);
    g.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translate3d(${x}px,0,0)`}],{duration:only?130:140,easing:'ease-out',fill:'forwards'}).onfinish=()=>g.remove();
    setTimeout(()=>g.remove(),600);
  }

  function before(app,ctx){
    if(!on()){ prev=null; return }
    const page=app.dataset.page;
    prev={page,bars:widths(),nums:$$(NUM,app).map(numOf),step:$$(STEP,app).map(numOf),tab:tabRect()};
    if(!page||theming) return;
    if(page!==ctx.page) ghost(app,Math.sign((DEPTH[ctx.page]||0)-(DEPTH[page]||0)));
    else if(ctx.page==='session'&&ctx.step==='new') $$('.qbody',app).forEach(x=>ghost(app,1,x));
  }
  const tabRect=()=>{ const s=document.querySelector('#app .tabbar [aria-current=page]'); return s?s.getBoundingClientRect():null };

  function after(app,ctx){
    if(ctx.page==='done') ticket(app,ctx.torn);
    if(!on()) return;
    const page=ctx.page, same=prev&&prev.page===page, x=same||!prev?0:Math.sign((DEPTH[page]||0)-(DEPTH[prev.page]||0))*22;
    /* 進度條：從舊的長度長到新的長度 */
    if(moving) return;   // 清單正在換位置，數字和進度條不用再動
    $$('.bar>i',app).forEach((i,k)=>{ const w=i.style.width, o=same&&prev.bars[k]!=null?prev.bars[k]:(page==='session'?w:'0%'); if(o!==w&&seenY(i)) anim(i,[{width:o},{width:w}],{duration:same?620:900,delay:same?0:180}) });
    $$(NUM,app).forEach((b,k)=>{ if(!seenY(b)) return; const v=numOf(b); if(isNaN(v)) return;
      const st=+(b.dataset.from||v), go=(from,wait)=>roll(b,from,wait)||count(b,from,wait);
      if(!same) st!==v?go(st,700):go(0,120+Math.min(k,8)*50);   // 連續天數從昨天的數字滾到今天，其他從 0 開始
      else if(prev.nums[k]!==v&&!isNaN(prev.nums[k])) roll(b,prev.nums[k])||anim(b,[{opacity:.2,transform:`translateY(${v>prev.nums[k]?10:-10}px)`},{opacity:1,transform:'none'}],{duration:300}) });
    if(same) $$(STEP,app).forEach((b,k)=>roll(b,prev.step[k]));
    const t=tabRect(); if(t&&prev&&prev.tab&&Math.abs(t.left-prev.tab.left)>2){ const el=app.querySelector('.tabbar [aria-current=page] .tabmark'); anim(el,[{transform:`translateX(${prev.tab.left-t.left}px) scaleX(${prev.tab.width/t.width})`},{transform:'none'}],{duration:460}) }
    if(theming) return;
    if(page==='session') return session(app,ctx,same);
    if(same) return ctx.changed==='flip'?flipIn(app,ctx.dir):undefined;
    if(page==='home') return home(app);
    if(page==='flip') return void(rise([app.querySelector('.wrap>.row')],{y:0}),flipIn(app,1));
    if(page==='done') return done(app);
    const wrap=app.querySelector('.wrap'); if(!wrap) return;
    /* 一般頁面：外框一起、清單逐項 */
    const list=[]; (function walk(el,d){ [...el.children].forEach(c=>{ if(d<3&&c.matches('.g2,.col,.g2>*:has(>.card):not(.card),.t-l,.t-r,.list,.chunk,section.stack')) walk(c,d+1); else list.push(c) }) })(wrap,0);
    rise(list,{x,y:x?0:16,gap:34,d:460,wait:prev?70:0});
    if(page==='cal') $$('.cd',app).filter(seenY).forEach((c,i)=>{ if(c.matches('.done,.part')) anim(c,[{transform:'scale(.3)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:180+i*11,easing:SPRING}) });
    if(page==='parent') $$('.family-week>div',app).forEach((c,i)=>{ anim(c.querySelector('[aria-label]'),[{transform:'scale(0) rotate(-20deg)'},{transform:'none'}],{duration:460,delay:320+i*70,easing:SPRING}); anim(c.querySelector('.fwbar i'),[{transform:'scaleY(0)'},{transform:'none'}],{duration:640,delay:260+i*70}) });
    if(page==='me') $$('.trail i',app).forEach((c,i)=>anim(c,[{transform:'scaleY(0)'},{transform:'none'}],{duration:640,delay:240+i*32}));
  }

  function home(app){
    const q=s=>app.querySelector(s), slow=firstHome; firstHome=false;
    const h=q('.hm-cover h1');
    if(h&&slow){ const txt=h.textContent; h.setAttribute('aria-label',txt); h.innerHTML=[...txt].map(c=>c===' '?' ':`<span class="ch" aria-hidden="true">${c}</span>`).join('');
      $$('.ch',h).forEach((c,i)=>anim(c,[{opacity:0,transform:'translateY(.42em) rotate(5deg)'},{opacity:1,transform:'none'}],{duration:900,delay:180+i*38}));
      anim(q('.hm-img'),[{transform:'var(--imgflip) scale(1.16)'},{transform:'var(--imgflip) scale(1.05)'}],{duration:2600,easing:SOFT});
    }else rise([h],{y:12});
    rise([q('.hm-kicker'),q('.hm-cover h2'),q('.hm-sub')],{y:10,wait:slow?420:60,gap:80,d:600});
    rise([q('.hm-fig>.hm-start'),q('.hm-prog')],{y:14,wait:slow?620:120,gap:90,d:620});
    const ring=q('.hm-ring .v'); if(ring) anim(ring,[{strokeDashoffset:'100'},{strokeDashoffset:ring.style.strokeDashoffset}],{duration:1300,delay:slow?700:200});
    rise([q('.hm-head'),...$$('.hm-nums>div',app),q('.hm-status'),q('.hm-go'),...$$('.hm-links button',app),q('.hm-daily')],{y:14,wait:slow?260:40,gap:40});
  }

  function session(app,ctx,same){
    if(ctx.step==='fb'){
      const btn=app.querySelector('.opt.right,.banner'), ok=ctx.ok;
      play(ok?'ok':'no',ctx.combo);
      if(ok){ const r=(app.querySelector('.opt.right')||btn).getBoundingClientRect(); burst(r.right-34,r.top+r.height/2,ctx.combo>=5?26:ctx.combo>=3?18:11,{spread:1}) }
      rise([...(app.querySelector('.result')||{children:[]}).children].filter(c=>!c.matches('.dock')),{y:10,gap:50,d:360});
      const d=app.querySelector('.dock .btn'); if(d) anim(d,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:360,delay:90});
      const c=app.querySelector('.combo'); if(c) anim(c,[{transform:'scale(.4)',opacity:0},{transform:'none',opacity:1}],{duration:460,easing:SPRING});
      return;
    }
    if(ctx.step==='hint') return;
    const x=same?52:0, body=app.querySelector('.qbody'); if(!body) return;
    const card=body.firstElementChild;
    anim(card,[{opacity:0,transform:`translate3d(${x}px,${x?0:22}px,0) rotate(${x?.8:0}deg)`},{opacity:1,transform:'none'}],{duration:380,delay:80});
    rise($$('.opt',body).concat([...body.children].slice(1).filter(e=>!e.matches('.opts'))),{x:x?30:0,y:x?0:16,wait:120,gap:30,d:340});
    if(!same) rise([app.querySelector('.qhead')],{y:-10});
  }

  /* ---------- 翻單字卡：換張進場、手指左右滑 ---------- */
  function flipIn(app,dir){
    const c=app.querySelector('.flipcard'); if(!c) return;
    anim(c,dir<0?[{opacity:0,transform:'translateX(-60%) rotate(-7deg)'},{opacity:1,transform:'none'}]:[{opacity:.2,transform:'translateY(14px) scale(.955)'},{opacity:1,transform:'none'}],{duration:dir<0?420:360});
  }
  function swipe(app){
    let s=null, block=false;
    app.addEventListener('pointerdown',e=>{ const c=e.target.closest('.flipcard'); if(!c||e.button) return; s={c,x:e.clientX,y:e.clientY,id:e.pointerId,t:e.timeStamp,go:false} });
    window.addEventListener('pointermove',e=>{ if(!s||e.pointerId!==s.id) return; const dx=e.clientX-s.x, dy=e.clientY-s.y;
      if(!s.go){ if(Math.abs(dx)<9) return; if(Math.abs(dy)>Math.abs(dx)){ s=null; return } s.go=true; try{ s.c.setPointerCapture(s.id) }catch(_){} }
      if(on()) s.c.style.transform=`translate3d(${dx}px,${Math.abs(dx)*.03}px,0) rotate(${dx*.035}deg)`; });
    const end=e=>{ if(!s||e.pointerId!==s.id) return; const c=s.c, dx=e.clientX-s.x, v=Math.abs(dx)/Math.max(1,e.timeStamp-s.t), go=s.go; s=null; if(!go) return;
      block=true; setTimeout(()=>block=false,60);
      const b=app.querySelector(dx<0?'[data-a=fnext]':'[data-a=fprev]'), ok=e.type==='pointerup'&&(Math.abs(dx)>84||(v>.55&&Math.abs(dx)>30))&&b&&!b.disabled;
      const from=c.style.transform; c.style.transform='';
      if(!ok){ if(on()) anim(c,[{transform:from||'none'},{transform:'none'}],{duration:420,easing:SPRING}); return }
      if(!on()) return b.click();
      if(dx<0){ c.animate([{transform:from},{transform:`translate3d(${-innerWidth*.9}px,20px,0) rotate(-22deg)`,opacity:0}],{duration:210,easing:'ease-in',fill:'forwards'}).onfinish=()=>b.click() } else b.click(); };
    window.addEventListener('pointerup',end); window.addEventListener('pointercancel',end);
    app.addEventListener('click',e=>{ if(block&&e.target.closest('.flipcard')){ e.stopPropagation(); e.preventDefault() } },true);
  }

  /* ---------- 清單換位置：換之前記下每一項在哪，換完從舊位置滑到新位置；新來的淡入，離開的淡出 ---------- */
  function shift(sel,change,o){
    if(!on()) return change();
    o=o||{}; const at=e=>{ const r=e.getBoundingClientRect(); return r.height&&r.bottom>0&&r.top<innerHeight?r:null }, old=new Map();
    $$(sel).forEach(e=>{ const r=at(e); if(r) old.set(e.dataset.k,{e,r}) });
    moving=true; try{ change() }finally{ moving=false }
    $$(sel).forEach(e=>{ const r=at(e), a=old.get(e.dataset.k); old.delete(e.dataset.k); if(!r) return;
      if(!a) return void anim(e,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:280,delay:70});
      const x=a.r.left-r.left, y=a.r.top-r.top, up=e.dataset.k===o.lift; if(Math.abs(x)+Math.abs(y)<1) return;
      if(up) e.classList.add('lift');
      anim(e,[{transform:`translate3d(${x}px,${y}px,0)`},{transform:'none'}],{duration:o.d||380}).onfinish=()=>up&&e.classList.remove('lift') });
    if(!o.box||!old.size) return;
    const b=o.box.getBoundingClientRect(), out=document.createElement('div'); out.className='list out'; out.inert=true; out.setAttribute('aria-hidden','true');
    old.forEach(({e,r})=>{ $$('[data-a]',e).forEach(x=>x.removeAttribute('data-a')); e.removeAttribute('data-k'); e.style.cssText+=`;position:absolute;margin:0;left:${r.left-b.left}px;top:${r.top-b.top}px;width:${r.width}px;height:${r.height}px`; out.append(e) });
    o.box.append(out); out.animate([{opacity:1},{opacity:0}],{duration:120,easing:'ease-out',fill:'forwards'}).onfinish=()=>out.remove();
  }

  /* ---------- 完成頁：撕票根，蓋郵戳 ---------- */
  function slam(s,wait){
    anim(s,[{opacity:0,transform:'rotate(-34deg) scale(2.7)',offset:0},{opacity:1,transform:'rotate(-11deg) scale(.93)',offset:.62},{transform:'rotate(-11deg) scale(1.03)',offset:.8},{opacity:1,transform:'rotate(-11deg)'}],{duration:640,delay:wait,easing:'cubic-bezier(.5,0,.6,1)'});
    setTimeout(()=>{ if(!s.isConnected) return; play('stamp'); const r=s.getBoundingClientRect(); burst(r.left+r.width/2,r.top+r.height/2,60,{spread:1.7}); anim(s.closest('.tk-in'),[{transform:'translateY(3px)'},{transform:'none'}],{duration:260,easing:SPRING}) },wait+390);
    setTimeout(()=>s.isConnected&&rain(),wait+600);
  }
  /* 票根可以按、可以拖：往外拖到底就撕下來，拖不到一半放手會彈回去 */
  function ticket(app,torn){
    const tk=app.querySelector('.tk'), stub=tk&&tk.querySelector('.tk-stub'); if(!stub) return;
    let g=null, p=0, dragged=false, gone=false;
    const pose=v=>`translate3d(${v*6}px,0,0) rotate(${v*13}deg)`, put=v=>{ p=Math.max(0,Math.min(1,v)); stub.style.transform=p?pose(p):'' };
    const hint=on()?anim(stub,[{transform:'none'},{transform:pose(.32),offset:.4},{transform:'none'}],{duration:900,delay:1500,easing:'ease-in-out',fill:'none'}):null;
    /* 票根拿掉之後：換說明文字，用鍵盤撕的人焦點留在票上 */
    function stamped(){ const had=document.activeElement===stub, n=tk.querySelector('.note'); stub.remove(); if(n) n.textContent='今天的郵戳蓋好了。'; if(had) tk.focus({preventScroll:true}) }
    function tear(dx,dy){
      if(gone) return; gone=true; if(torn) torn(); if(hint) hint.cancel(); play('flip');
      if(!on()){ tk.classList.add('torn'); return stamped() }
      const end=pose(1), main=tk.querySelector('.tk-main'); stub.style.pointerEvents='none';
      stub.animate([{transform:pose(p)},{transform:end}],{duration:Math.round(260*(1-p)),easing:'cubic-bezier(.5,0,.9,.6)',fill:'forwards'}).onfinish=()=>{
        stub.animate([{transform:end,opacity:1},{transform:`translate3d(${Math.max(20,Math.min(90,dx||46))}px,${190+Math.min(60,Math.max(0,dy||0))}px,0) rotate(52deg)`,opacity:0}],{duration:560,easing:'cubic-bezier(.45,0,.9,.55)',fill:'forwards'});
        const x=stub.offsetWidth/2; tk.classList.add('torn');
        const go=main.animate([{transform:'none'},{transform:`translateX(${x}px)`}],{duration:560,easing:OUT,fill:'forwards'});
        go.onfinish=()=>{ go.cancel(); stamped() };   // 票根離開後，票自己就會置中，不用再推
        slam(tk.querySelector('.stamp'),160) };
    }
    stub.addEventListener('pointerdown',e=>{ if(e.button||gone) return; if(hint) hint.cancel(); g={x:e.clientX,y:e.clientY,id:e.pointerId}; dragged=false; try{ stub.setPointerCapture(e.pointerId) }catch(_){} });
    stub.addEventListener('pointermove',e=>{ if(!g||e.pointerId!==g.id||gone) return; const dx=e.clientX-g.x, dy=e.clientY-g.y; if(!dragged&&Math.hypot(dx,dy)<7) return; dragged=true;
      const v=Math.max(dx,Math.abs(dy)*.75)/104; if(on()) put(v); if(v>=1) tear(dx,dy) });
    const up=e=>{ if(!g||e.pointerId!==g.id) return; g=null; if(gone||!dragged) return; if(p>.5) return tear(); const from=p; put(0); if(on()&&from) anim(stub,[{transform:pose(from)},{transform:'none'}],{duration:420,easing:SPRING}) };
    stub.addEventListener('pointerup',up); stub.addEventListener('pointercancel',up);
    stub.addEventListener('click',e=>{ if(dragged&&e.detail){ dragged=false; return } tear() });
  }

  /* ---------- 完成頁：成績環、郵戳、花瓣 ---------- */
  function done(app){
    const q=s=>app.querySelector(s);
    rise([q('.done-top'),q('.done-top .title')],{y:16,gap:90,d:700}); rise($$('.grid3>.stat',app),{wait:260,gap:90});
    const v=q('.ring .v'); if(v) anim(v,[{strokeDashoffset:'100'},{strokeDashoffset:v.style.strokeDashoffset}],{duration:1500,delay:260});
    rise($$('.recap li',app),{wait:520,gap:36,x:-12,y:0}); rise($$('.wrap>.btn',app),{wait:420,gap:70});
    rise([q('.tk')],{y:18,wait:340,d:640}); const s=q('.tk.torn .stamp'); if(s) slam(s,900);
  }

  /* ---------- 花瓣／雪／葉：答對和完成時灑出來 ---------- */
  const PAL={winter:['#8FB3D1','#5E86AC','#D9B36C','#C9DDEA'],spring:['#F2A0A8','#F7C2C2','#E57F8B','#A9B77A'],summer:['#3D8FB0','#F0B64A','#E98A5B','#8CC7C9'],autumn:['#D9822B','#B85A22','#E7A23B','#7F8B4A']};
  let fc=null, fx=null, bits=[], fr=0, fl=0;
  function layer(){ if(!fc){ fc=document.createElement('canvas'); fc.className='fx-layer'; fc.setAttribute('aria-hidden','true'); fx=fc.getContext('2d'); document.body.append(fc) }
    const d=Math.min(devicePixelRatio||1,2); if(fc.width!==Math.round(innerWidth*d)||fc.height!==Math.round(innerHeight*d)){ fc.width=Math.round(innerWidth*d); fc.height=Math.round(innerHeight*d) } fc._d=d }
  const pal=()=>PAL[window.DWCover?DWCover.season():'spring'];
  function bit(x,y,vx,vy,life){ const c=pal(); return {x,y,vx,vy,life,t:0,r:rnd(3.2,7),a:rnd(0,6.3),va:rnd(-6,6),p:rnd(0,6.3),c:c[rnd(0,c.length)|0]} }
  function burst(x,y,n,o){ if(!on()) return; layer(); const k=(o&&o.spread)||1; for(let i=0;i<n;i++){ const a=rnd(-Math.PI,0)+rnd(-.35,.35), v=rnd(90,330)*k; bits.push(bit(x,y,Math.cos(a)*v,Math.sin(a)*v,rnd(.8,1.6)*k)) } run() }
  function rain(){ if(!on()) return; layer(); const n=Math.min(70,innerWidth/11|0); for(let i=0;i<n;i++) bits.push(bit(rnd(0,innerWidth),rnd(-innerHeight*.7,-20),rnd(-20,30),rnd(70,150),rnd(4,6.5))); run() }
  function run(){ if(fr) return; fl=performance.now(); fr=requestAnimationFrame(tick) }
  function tick(now){
    const dt=Math.min(.04,(now-fl)/1000); fl=now; fx.setTransform(fc._d,0,0,fc._d,0,0); fx.clearRect(0,0,innerWidth,innerHeight);
    bits=bits.filter(b=>{ b.t+=dt; if(b.t>b.life||b.y>innerHeight+30) return false; b.vy+=(b.vy<150?420:0)*dt; b.vx*=1-1.5*dt; b.p+=dt*4; b.a+=b.va*dt*.6; b.x+=(b.vx+Math.sin(b.p)*24)*dt; b.y+=b.vy*dt;
      fx.save(); fx.translate(b.x,b.y); fx.rotate(b.a); fx.scale(1,.3+.7*Math.abs(Math.cos(b.p))); fx.globalAlpha=Math.min(1,(b.life-b.t)*2.2); fx.fillStyle=b.c; fx.beginPath(); fx.moveTo(0,-b.r); fx.quadraticCurveTo(b.r*.95,0,0,b.r); fx.quadraticCurveTo(-b.r*.95,0,0,-b.r); fx.fill(); fx.restore(); return true });
    if(bits.length) fr=requestAnimationFrame(tick); else{ fr=0; fx.clearRect(0,0,innerWidth,innerHeight) }
  }

  /* ---------- 音效與震動（預設關） ---------- */
  let ac=null;
  function tone(f,at,len,vol,type){ const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime+at; o.type=type||'sine'; o.frequency.setValueAtTime(f,t); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+len+.02) }
  function play(k,combo){
    if(!sfx) return;
    try{ if(navigator.vibrate) navigator.vibrate(k==='no'?[18,50,18]:k==='stamp'?40:12) }catch(e){}
    try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==='suspended') ac.resume();
      if(k==='ok'){ const S=[523,587,659,784,880,1047], b=S[Math.min(5,Math.max(0,(combo||1)-1))]; tone(b,0,.32,.07,'triangle'); tone(b*1.5,.07,.4,.05) }
      else if(k==='no'){ tone(196,0,.26,.07); tone(165,.09,.3,.06) }
      else if(k==='stamp'){ tone(92,0,.24,.24); tone(784,.1,.7,.05); tone(1175,.2,.9,.04) }
      else if(k==='flip') tone(420,0,.07,.025,'triangle');
    }catch(e){}
  }

  /* 切換顯示模式：從按鈕的位置擴散開 */
  function theme(el,fn){
    if(!on()||!document.startViewTransition) return fn();
    const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2, R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const vt=document.startViewTransition(()=>{ theming=true; try{ fn() }finally{ theming=false } });
    vt.ready.then(()=>root.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${R}px at ${x}px ${y}px)`]},{duration:620,easing:'cubic-bezier(.5,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
  }
  /* 清單項目展開 */
  function open(el){ if(on()&&el) el.animate([{height:'0px',opacity:0},{height:el.scrollHeight+'px',opacity:1}],{duration:340,easing:OUT}) }
  function config(o){ if('motion' in o) want=o.motion; if('sfx' in o) sfx=o.sfx; sync() }

  sync();
  window.DWFX={on,config,before,after,burst,play,theme,open,swipe,rise,shift};
})();
