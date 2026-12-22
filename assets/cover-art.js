/* 首頁封面：依季節換圖，並在圖上畫會動的細節（雪、花瓣、海面反光、落葉、窗光、夜空）。
   ・封面的 DOM 只建立一次，首頁重畫時搬回去用，圖片和動畫都不會閃一下重來。
   ・位置都用「圖片座標 0～1」記，手機直圖、電腦橫圖和左右翻轉都對得準。
   ・動畫關閉（系統減少動態、或「我的」頁關掉）時只顯示靜態圖。 */
(function(){
  'use strict';
  const SEASONS=['winter','spring','summer','autumn'];
  const TEST=/(^|\.)githack\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  function season(){
    const q=TEST&&/[?&]season=(\w+)/.exec(location.search);
    if(q&&SEASONS.includes(q[1])) return q[1];
    return SEASONS[Math.floor(((new Date().getMonth()+1)%12)/3)];
  }
  /* 圖上的重點位置：lamp 窗光、disc 太陽或月亮、smoke 煙囪、sea 海面範圍、town 夜裡會亮燈的範圍 */
  const SPOT={
    'winter-landscape':{lamp:[[.812,.694,1]],disc:[.852,.2,.023],smoke:[.783,.615]},
    'winter-portrait' :{lamp:[[.765,.783,1]],disc:[.807,.528,.027],smoke:[.738,.728]},
    'spring-landscape':{lamp:[[.808,.742,.5],[.256,.802,.7]],disc:[.818,.395,.018],town:[.64,.9,.5,.66]},
    'spring-portrait' :{lamp:[[.775,.795,.5],[.322,.832,.7]],disc:[.755,.617,.024],town:[.56,.78,.66,.75]},
    'summer-landscape':{lamp:[],sea:[0,.46,.715,.87],town:[.55,.88,.5,.68]},
    'summer-portrait' :{lamp:[],sea:[0,.44,.73,.845],town:[.46,.84,.6,.72]},
    'autumn-landscape':{lamp:[[.797,.737,.7]],disc:[.84,.385,.066]},
    'autumn-portrait' :{lamp:[[.745,.735,.7]],disc:[.785,.53,.086]}
  };
  const TAU=Math.PI*2, rnd=(a,b)=>a+R()*(b-a);
  let R=(function(){ let s=20261222; return ()=>((s=s*16807%2147483647)/2147483647) })();   // 裝飾專用亂數，不影響出題
  const rr=rnd;
  let stage=null, img=null, cv=null, cx=null, fig=null, key='', geo=null, parts=[], stars=[], glints=[], town=[], puffs=[], birds=null;
  let raf=0, last=0, slow=0, load=1, seen=true, px=0, py=0, tx=0, ty=0, shownKey='';

  const fxOn=()=>!window.DWFX||window.DWFX.on();
  const isDark=()=>{ const t=document.documentElement.getAttribute('data-theme'); return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches };

  function build(){
    stage=document.createElement('div'); stage.className='hm-stage'; stage.setAttribute('aria-hidden','true');
    img=document.createElement('div'); img.className='hm-img';
    cv=document.createElement('canvas'); cv.className='hm-sky'; cx=cv.getContext('2d');
    stage.append(img,cv);
    if('IntersectionObserver' in window) new IntersectionObserver(e=>{ seen=e[e.length-1].isIntersecting; seen?start():stop() }).observe(stage);
    if('ResizeObserver' in window) new ResizeObserver(()=>{ if(stage.isConnected) layout() }).observe(stage);
  }
  function layout(){
    if(!fig||!fig.clientWidth) return;
    const W=fig.clientWidth, H=fig.clientHeight, s=season(), shape=W/H<1.34?'portrait':'landscape', k=s+'-'+shape;
    const flip=getComputedStyle(stage).getPropertyValue('--flip').trim()==='1';
    const pos=shape==='portrait'?[.58,.62]:flip?[.5,.56]:[.72,.56];
    if(k!==key){
      key=k; const url='assets/'+k+'.webp';
      if(k!==shownKey){ stage.classList.remove('ready'); const im=new Image(); im.onload=im.onerror=()=>{ shownKey=k; stage.classList.add('ready') }; im.src=url }
      img.style.backgroundImage='url("'+url+'")'; stage.dataset.season=s;
    }
    img.style.backgroundPosition=pos[0]*100+'% '+pos[1]*100+'%';
    const iw=shape==='portrait'?1122:1774, ih=shape==='portrait'?1402:887, sc=Math.max(W/iw,H/ih), dw=iw*sc, dh=ih*sc;
    const ox=(W-dw)*pos[0], oy=(H-dh)*pos[1];
    /* 圖片座標 → 畫面座標 */
    const at=(u,v)=>[flip?W-(ox+u*dw):ox+u*dw, oy+v*dh];
    const vis=cv.clientWidth||W, dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1.7e6/(vis*H)));
    cv.width=Math.round(vis*dpr); cv.height=Math.round(H*dpr);
    geo={W:vis,H,dpr,at,dw,dh,s,spot:SPOT[k]};
    seedScene(); frame(performance.now(),true); start();
  }
  function seedScene(){
    const {W,H,s,spot,at}=geo, area=W*H, few=load;
    const n={winter:clampN(area/5200,46,120),spring:clampN(area/17000,16,44),summer:clampN(area/26000,10,26),autumn:clampN(area/19000,14,38)}[s]*few|0;
    parts=Array.from({length:n},()=>newPart(true));
    stars=Array.from({length:clampN(area/5200,50,130)|0},()=>({x:rr(0,W),y:rr(0,H*.5)*rr(.3,1),r:rr(.4,1.3),p:rr(0,TAU),v:rr(.4,1.5)}));
    glints=spot.sea?Array.from({length:34},()=>{ const p=at(rr(spot.sea[0],spot.sea[1]),rr(spot.sea[2],spot.sea[3])); return {x:p[0],y:p[1],w:rr(5,20),p:rr(0,TAU),v:rr(.5,1.5)} }):[];
    town=spot.town?Array.from({length:26},()=>{ const p=at(rr(spot.town[0],spot.town[1]),rr(spot.town[2],spot.town[3])); return {x:p[0],y:p[1],p:rr(0,TAU),v:rr(.2,.9),r:rr(.8,1.7)*Math.max(1,geo.dw/900)} }):[];
    puffs=spot.smoke?Array.from({length:16},(_,i)=>({t:i/16})):[];
    birds=(s==='summer'||s==='autumn')?{x:-60,y:H*.3,t:rr(2,5)}:null;
  }
  function clampN(x,a,b){ return Math.min(b,Math.max(a,x)) }
  function newPart(any){
    const {W,H,s}=geo, z=rnd(.35,1);
    const p={z,x:rnd(-.1*W,W*1.1),y:any?rnd(-20,H):-20,a:rnd(0,TAU),va:rnd(-1.4,1.4),p:rnd(0,TAU),f:rnd(.5,1.3)};
    if(s==='winter'){ p.r=z*rnd(1,2.9); p.vy=10+z*30; p.vx=-6*z }
    else if(s==='spring'){ p.r=2.6+z*4.2; p.vy=14+z*22; p.vx=10+z*22; p.c=['#F6A9AE','#F9C4C4','#EE8E97'][rnd(0,3)|0] }
    else if(s==='autumn'){ p.r=3+z*4.6; p.vy=18+z*26; p.vx=14+z*24; p.c=['#D9822B','#B85A22','#E7A23B','#8E4A20'][rnd(0,4)|0] }
    else{ p.r=1+z*1.7; p.vy=-4-z*6; p.vx=5+z*6; if(any) p.y=rnd(H*.35,H); else p.y=H+10 }
    return p;
  }
  function frame(now,once){
    if(!geo) return;
    const dt=once?.016:Math.min(.05,(now-last)/1000||.016), t=now/1000, {W,H,dpr,s,spot,at,dw}=geo, dark=isDark(); last=now;
    px+=(tx-px)*Math.min(1,dt*4); py+=(ty-py)*Math.min(1,dt*4);
    img.style.setProperty('--px',px.toFixed(2)+'px'); img.style.setProperty('--py',py.toFixed(2)+'px');
    cx.setTransform(dpr,0,0,dpr,0,0); cx.clearRect(0,0,W,H);
    cx.save(); cx.translate(px,py);
    if(dark){
      stars.forEach(o=>{ cx.globalAlpha=.25+.6*Math.pow(.5+.5*Math.sin(t*o.v+o.p),2); cx.fillStyle='#FFF6DC'; cx.beginPath(); cx.arc(o.x,o.y,o.r,0,TAU); cx.fill() });
      town.forEach(o=>{ cx.globalAlpha=.55+.4*Math.sin(t*o.v+o.p); cx.fillStyle='#FFC766'; cx.fillRect(o.x,o.y,o.r*1.3,o.r*1.7) });
    }
    if(spot.disc){ const q=at(spot.disc[0],spot.disc[1]), r=spot.disc[2]*dw*(2.3+.18*Math.sin(t*.7)); glow(q[0],q[1],r,dark?'255,241,205':s==='autumn'?'233,120,60':'255,250,225',dark?.34:.3); if(dark){ cx.globalAlpha=.9; cx.fillStyle='#FBF1D6'; cx.beginPath(); if(s==='winter'){ cx.arc(q[0],q[1],spot.disc[2]*dw*.96,0,TAU); cx.fill() } } }
    spot.lamp.forEach((l,i)=>{ const q=at(l[0],l[1]), fl=.86+.09*Math.sin(t*2.1+i)+.05*Math.sin(t*7.3+i*2); glow(q[0],q[1],dw*.045*(dark?1.7:1)*(.6+l[2]*.4),'255,176,72',(dark?.85:.42)*l[2]*fl) });
    glints.forEach(o=>{ const k=Math.pow(Math.max(0,Math.sin(t*o.v+o.p)),3); if(k<.02) return; cx.globalAlpha=k*(dark?.5:.7); cx.fillStyle=dark?'#CFE3F2':'#FFF3D6'; cx.fillRect(o.x-o.w*k/2,o.y,o.w*k,1.3) });
    puffs.forEach(o=>{ o.t+=dt*.085; if(o.t>1) o.t-=1; const q=at(spot.smoke[0],spot.smoke[1]), e=o.t, x=q[0]+Math.sin(e*5+t*.3)*7*e+e*16, y=q[1]-e*dw*.075; const r=2.5+e*13, al=(dark?.16:.34)*Math.sin(Math.PI*Math.min(1,e*1.05)); glow(x,y,r,'248,244,234',al) });
    if(birds) flock(dt,t,dark);
    cx.restore();
    const gust=Math.sin(t*.23)*.5+Math.sin(t*.61+1)*.5;
    for(let i=0;i<parts.length;i++){
      const p=parts[i]; p.p+=dt*p.f; p.a+=p.va*dt;
      p.x+=(p.vx*(1+gust*.8)+Math.sin(p.p*1.7)*14*p.z)*dt; p.y+=p.vy*dt;
      if(p.y>H+22||p.y<-26||p.x>W*1.12||p.x<-W*.12){ parts[i]=newPart(false); continue }
      const X=p.x+px*p.z*1.8, Y=p.y+py*p.z*1.8;
      if(s==='winter'){ cx.globalAlpha=.35+p.z*.6; cx.fillStyle='#FFFFFF'; cx.beginPath(); cx.arc(X,Y,p.r,0,TAU); cx.fill() }
      else if(s==='summer'){ cx.globalAlpha=(.25+.6*Math.pow(.5+.5*Math.sin(p.p*2.2),2)); cx.fillStyle=dark?'#E9F59A':'#FFF9E3'; cx.beginPath(); cx.arc(X,Y,p.r,0,TAU); cx.fill() }
      else leaf(X,Y,p,s);
    }
    cx.globalAlpha=1;
  }
  function glow(x,y,r,rgb,a){ const g=cx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba('+rgb+','+a+')'); g.addColorStop(.35,'rgba('+rgb+','+a*.45+')'); g.addColorStop(1,'rgba('+rgb+',0)'); cx.globalAlpha=1; cx.fillStyle=g; cx.fillRect(x-r,y-r,r*2,r*2) }
  function leaf(x,y,p,s){
    cx.save(); cx.translate(x,y); cx.rotate(p.a); cx.scale(1,.35+.65*Math.abs(Math.cos(p.p*1.9))); cx.globalAlpha=.55+p.z*.42; cx.fillStyle=p.c;
    const r=p.r; cx.beginPath(); cx.moveTo(0,-r);
    if(s==='spring'){ cx.bezierCurveTo(r*.95,-r*.7,r*.7,r*.7,0,r); cx.bezierCurveTo(-r*.7,r*.7,-r*.95,-r*.7,0,-r) }
    else{ cx.quadraticCurveTo(r*.85,0,0,r); cx.quadraticCurveTo(-r*.85,0,0,-r) }
    cx.fill(); cx.restore();
  }
  function flock(dt,t,dark){
    if(birds.t>0){ birds.t-=dt; return }
    const {W,H}=geo; birds.x+=dt*22;
    if(birds.x>W+80){ birds.x=-60; birds.t=rnd(9,20); birds.y=H*rnd(.3,.44); return }
    cx.strokeStyle=dark?'#C9D6E2':'#3B4A4A'; cx.lineWidth=1.3; cx.lineCap='round'; cx.globalAlpha=.62;
    [[0,0],[-17,9],[-15,-10],[-34,16]].forEach((b,i)=>{ const x=birds.x+b[0], y=birds.y+b[1]+Math.sin(t*.8)*5, f=Math.sin(t*5.2+i)*2.6; cx.beginPath(); cx.moveTo(x-6,y-f); cx.quadraticCurveTo(x-2.5,y-2-f*.2,x,y); cx.quadraticCurveTo(x+2.5,y-2-f*.2,x+6,y-f); cx.stroke() });
  }
  function loop(now){
    raf=requestAnimationFrame(loop);
    if(!stage.isConnected){ stop(); return }
    const gap=now-last; frame(now);
    /* 手機跑不動時自動減量：連續掉格就少畫一些 */
    if(gap>30&&gap<200){ if(++slow>70&&load>.35){ load*=.6; slow=0; seedScene() } } else if(slow>0) slow--;
  }
  function start(){ if(raf||!geo||!seen||document.hidden||!stage.isConnected||!fxOn()) return; last=performance.now(); raf=requestAnimationFrame(loop) }
  function stop(){ cancelAnimationFrame(raf); raf=0 }

  function apply(f){
    if(!f) return;
    if(!stage) build();
    fig=f; const old=f.querySelector('.hm-stage'); if(old!==stage){ if(old) old.replaceWith(stage); else f.prepend(stage) }
    stage.classList.toggle('still',!fxOn());
    if(!geo||!fxOn()||geo.W!==(cv.clientWidth||f.clientWidth)||geo.H!==f.clientHeight){ stop(); layout() } else start();
  }
  const refresh=()=>{ const f=document.querySelector('#app .hm-fig'); if(f){ stop(); apply(f); layout() } };
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{ document.hidden?stop():stage&&stage.isConnected&&refresh() });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{ if(stage&&stage.isConnected) frame(performance.now()) });
  /* 滑鼠移動時，遠景和近景輕輕錯開 */
  window.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'||!stage||!stage.isConnected) return; tx=(.5-e.clientX/innerWidth)*18; ty=(.5-e.clientY/innerHeight)*10 },{passive:true});
  window.DWCover={apply,refresh,season};
})();
