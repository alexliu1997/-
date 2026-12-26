/* 首頁封面：依季節換圖，並在圖上畫會動的細節（雪、花瓣、海面反光、落葉、窗光、夜空）。
   ・封面的 DOM 只建立一次，首頁重畫時搬回去用，圖片和動畫都不會閃一下重來。
   ・位置都用「圖片座標 0～1」記，手機直圖、電腦橫圖和左右翻轉都對得準。
   ・太陽和月亮跟著裝置時間走：日出、日落用台灣當天的時刻，白天太陽、晚上月亮。圖裡沒有畫太陽，
     兩個都放在 .hm-orbs，用「天空遮罩」(*-sky.webp) 裁掉，所以會從山、樹、房子後面升起落下。
   ・夜景也跟著時間走，和網站的淺色／深色設定無關；.hm-fig[data-sky] 決定封面字的顏色。
   ・動畫關閉（系統減少動態、或「我的」頁關掉）時不會動，但太陽和月亮仍在當下時間的位置。 */
(function(){
  'use strict';
  const SEASONS=['winter','spring','summer','autumn'];
  const TEST=/(^|\.)githack\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  /* 只有測試網址能指定：?season=winter|spring|summer|autumn（用冬至、春分、夏至、秋分那天）、?hour=0～24 */
  const DAYS={winter:[11,22],spring:[2,20],summer:[5,21],autumn:[8,23]}, arg=k=>TEST?new URLSearchParams(location.search).get(k):null;
  const dayOf=s=>{ const y=new Date().getFullYear(); return DAYS[s]?new Date(y,DAYS[s][0],DAYS[s][1]):null };
  let testDay=dayOf(arg('season')), testHour=arg('hour')==null?null:+arg('hour');
  const today=()=>testDay||new Date();
  const season=()=>SEASONS[Math.floor(((today().getMonth()+1)%12)/3)];
  const VER='?v=sky1';
  const hour=()=>{ if(testHour!=null) return testHour; const d=new Date(); return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600 };
  /* 台灣當天的日出、日落（小時，台灣時間）。用 NOAA 公式和台灣中部的位置（北緯 24、東經 121）算，不用連網。
     套在裝置當地的時鐘上，所以在國外也是白天看太陽、晚上看月亮。 */
  let sunKey='', sunMemo=null;
  function sunTimes(){
    const d=today(), k=d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate(); if(k===sunKey) return sunMemo;
    const rad=Math.PI/180, lat=24*rad, lon=121, y0=Date.UTC(d.getFullYear(),0,1), n=(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-y0)/864e5, len=(Date.UTC(d.getFullYear()+1,0,1)-y0)/864e5;
    const g=2*Math.PI/len*(n-1/3), c=Math.cos, s=Math.sin;   // 台灣中午約是世界時 4 點
    const eq=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g));
    const dec=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g);
    const ha=Math.acos(c(90.833*rad)/(c(lat)*c(dec))-Math.tan(lat)*Math.tan(dec))/rad, noon=720-4*lon-eq+480;
    sunKey=k; return sunMemo={rise:(noon-4*ha)/60,set:(noon+4*ha)/60};
  }
  const ease=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x) };
  /* 夜色 0～1：日出、日落前後各 40 分鐘慢慢換 */
  const nightAt=(h,t)=>h<12?1-ease((h-t.rise+.67)/1.34):ease((h-t.set+.67)/1.34);
  /* 圖上的重點位置：lamp 窗光、smoke 煙囪、sea 海面範圍、town 夜裡會亮燈的範圍、r 太陽半徑（佔圖寬）
     arc 日出和日落的位置 [u,v,u,v]，v 填 0 代表用那裡的天際線；arcF 是電腦版左右翻轉時用的 */
  const SPOT={
    'winter-landscape':{lamp:[[.812,.694,1]],smoke:[.783,.615],arc:[.05,0,.64,0],arcF:[.65,.46,.4,0],r:.024},
    'winter-portrait':{lamp:[[.765,.783,1]],smoke:[.738,.728],arc:[.13,0,.79,0],r:.032},
    'spring-landscape':{lamp:[[.808,.742,.5],[.256,.802,.7]],town:[.64,.9,.5,.66],arc:[.05,0,.55,0],arcF:[.7,.6,.4,0],r:.022},
    'spring-portrait':{lamp:[[.775,.795,.5],[.322,.832,.7]],town:[.56,.78,.66,.75],arc:[.13,0,.62,.71],r:.032},
    'summer-landscape':{lamp:[],sea:[0,.46,.715,.87],town:[.55,.88,.5,.68],arc:[.06,0,.66,0],arcF:[.63,.46,.4,0],r:.024},
    'summer-portrait':{lamp:[],sea:[0,.44,.73,.845],town:[.46,.84,.6,.72],arc:[.13,0,.72,0],r:.034},
    'autumn-landscape':{lamp:[[.797,.737,.7]],arc:[.05,0,.84,.44],arcF:[.7,.55,.4,0],r:.04},
    'autumn-portrait':{lamp:[[.745,.735,.7]],arc:[.14,0,.8,.58],r:.062}
  };
  /* 天際線：圖寬切 48 份，每一份從上往下第一個不是天空的高度 */
  const LINE={
    'winter-landscape':[.688,.679,.673,.684,.689,.675,.665,.656,.644,.656,.669,.676,.662,.647,.627,.617,.595,.598,.575,.584,.582,.587,.578,.552,.524,.517,.528,.506,.47,.478,.457,.46,.416,.386,.366,.344,.292,.248,.268,.301,.327,.354,.37,.281,.25,.159,.048,.12,.116],
    'winter-portrait':[.712,.71,.707,.705,.703,.699,.703,.708,.712,.705,.695,.693,.685,.686,.676,.68,.68,.683,.678,.668,.658,.662,.665,.653,.644,.646,.641,.637,.626,.612,.599,.594,.583,.563,.546,.551,.565,.578,.588,.596,.603,.598,.553,.571,.511,.468,.468,.514,.491],
    'spring-landscape':[.669,.667,.658,.656,.669,.674,.683,.693,.691,.684,.674,.663,.662,.656,.649,.655,.661,.653,.637,.627,.614,.618,.625,.628,.629,.631,.614,.603,.589,.591,.124,.098,.086,.131,.114,.036,.041,0,0,0,0,0,0,0,0,0,0,.042,.046],
    'spring-portrait':[.73,.727,.723,.718,.718,.723,.725,.727,.725,.72,.716,.716,.712,.707,.703,.703,.705,.707,.703,.698,.693,.688,.69,.694,.511,.491,.488,.488,.491,.502,.454,.452,.447,.433,.43,.421,.424,.431,.43,.426,.427,.427,.422,.425,.429,.422,.461,.462,.462],
    'summer-landscape':[.705,.703,.703,.702,.702,.7,.702,.701,.701,.701,.7,.7,.699,.692,.66,.648,.631,.622,.619,.617,.602,.579,.559,.546,.537,.521,.519,.522,.504,.469,.433,.419,.406,.402,.409,.409,.389,.375,.354,.336,.318,.3,.302,.267,.264,.165,.033,.21,.251],
    'summer-portrait':[.72,.719,.719,.719,.705,.698,.693,.685,.683,.678,.678,.676,.67,.662,.653,.643,.64,.636,.628,.628,.628,.626,.618,.603,.588,.577,.576,.568,.567,.569,.571,.567,.558,.553,.545,.54,.534,.528,.52,.519,.519,.519,.467,.504,.473,.392,.395,.494,.495],
    'autumn-landscape':[.656,.649,.644,.651,.657,.665,.674,.669,.656,.649,.654,.641,.641,.637,.646,.644,.645,.657,.658,.654,.657,.643,.629,.628,.613,.614,.614,.593,.569,.56,.561,.539,.529,.532,.506,.474,.413,.351,.377,.433,.466,.484,.493,.507,.49,.478,.48,.471,.492],
    'autumn-portrait':[.636,.632,.631,.628,.631,.635,.638,.633,.628,.63,.626,.623,.621,.625,.63,.629,.631,.637,.638,.636,.636,.626,.622,.616,.615,.611,.603,.601,.601,.594,.576,.566,.538,.509,.509,.522,.555,.564,.571,.577,.583,.588,.582,.577,.573,.575,.581,.556,.586]
  };
  const lineAt=(L,u)=>{ const x=Math.min(1,Math.max(0,u))*48, i=Math.min(47,x|0); return L[i]+(L[i+1]-L[i])*(x-i) };
  /* 太陽高掛時和靠近地平線時的顏色。天空是奶油色，正午的顏色也要夠深才看得清楚 */
  const SUN={ winter:['246,166,74','240,128,58'], spring:['246,160,90','236,112,66'], summer:['247,160,48','238,108,48'], autumn:['222,122,62','212,92,48'] };
  const TAU=Math.PI*2, rnd=(a,b)=>a+R()*(b-a);
  let R=(function(){ let s=20261222; return ()=>((s=s*16807%2147483647)/2147483647) })();   // 裝飾專用亂數，不影響出題
  const rr=rnd;
  let stage=null, img=null, orbs=null, sun=null, moon=null, dusk=null, night=0, cv=null, cx=null, fig=null, key='', geo=null, parts=[], stars=[], glints=[], town=[], puffs=[], birds=null;
  let raf=0, last=0, slow=0, load=1, seen=true, px=0, py=0, tx=0, ty=0, shownKey='';

  const fxOn=()=>!window.DWFX||window.DWFX.on();

  function build(){
    stage=document.createElement('div'); stage.className='hm-stage'; stage.setAttribute('aria-hidden','true');
    img=document.createElement('div'); img.className='hm-img';
    img.innerHTML='<div class="hm-orbs"><i class="hm-dusk"></i><i class="hm-sun"></i><i class="hm-moon"></i></div>';
    orbs=img.firstChild; [dusk,sun,moon]=orbs.children;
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
      key=k; const url='assets/'+k+'.webp'+VER, sky='url("assets/'+k+'-sky.webp'+VER+'")';
      if(k!==shownKey){ stage.classList.remove('ready'); const im=new Image(); im.onload=im.onerror=()=>{ shownKey=k; stage.classList.add('ready') }; im.src=url }
      img.style.backgroundImage='url("'+url+'")'; stage.dataset.season=s;
      orbs.style.webkitMaskImage=orbs.style.maskImage=sky;
    }
    orbs.style.webkitMaskPosition=orbs.style.maskPosition=pos[0]*100+'% '+pos[1]*100+'%';
    img.style.backgroundPosition=pos[0]*100+'% '+pos[1]*100+'%';
    const iw=shape==='portrait'?1122:1774, ih=shape==='portrait'?1402:887, sc=Math.max(W/iw,H/ih), dw=iw*sc, dh=ih*sc;
    const ox=(W-dw)*pos[0], oy=(H-dh)*pos[1];
    /* 圖片座標 → 畫面座標 */
    const fx=fxOn(), S=fx?1.05:1;   // 和 .hm-img 的 transform 一致，畫布才對得準圖
    const at=(u,v)=>{ const x=ox+u*dw, y=oy+v*dh; return [((flip?W-x:x)-W*.5)*S+W*.5, (y-H*.6)*S+H*.6] };
    const vis=cv.clientWidth||W, dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1.7e6/(vis*H)));
    cv.width=Math.round(vis*dpr); cv.height=Math.round(H*dpr);
    geo={W:vis,H,dpr,at,dw,dh,ox,oy,full:W,flip,fx,s,spot:SPOT[k],line:LINE[k]};
    seedScene(); sky(); frame(performance.now(),true); start();
  }
  /* 依時間放太陽、月亮和夜色。弧線最高點一定在封面標題下面，不會壓到字 */
  function sky(){
    if(!geo||!fig) return;
    const h=hour()%24, {W,H,ox,oy,dw,dh,full,flip,fx,s,spot,line}=geo, cov=fig.querySelector('.hm-cover');
    const T=sunTimes(), gap=24-T.set+T.rise, m=(h-T.set+24)%24;
    night=nightAt(h,T); stage.style.setProperty('--night',night.toFixed(3));
    const mode=night>=.62?'night':'day'; if(fig.dataset.sky!==mode) fig.dataset.sky=mode;
    const S=fx?1.05:1, floor=((cov?cov.offsetTop+cov.offsetHeight:H*.3)-H*.6)/S+H*.6;
    const put=(el,p,r)=>{
      const on=p>-.09&&p<1.09; el.style.visibility=on?'visible':'hidden'; if(!on) return null;
      const A=flip&&spot.arcF||spot.arc, lim=(W-r*1.7-full*.5)/S+full*.5;
      let x1=ox+A[0]*dw, x2=ox+A[2]*dw;
      if(flip) x2=Math.max(x2,full-lim); else x2=Math.min(x2,lim);
      const v=(a,x)=>oy+(a||lineAt(line,(x-ox)/dw))*dh, y1=v(A[1],x1), y2=v(A[3],x2), up=Math.sin(Math.PI*p);
      const x=x1+(x2-x1)*p, top=Math.min(floor+r+14,Math.max(floor+r,Math.min(y1,y2)-r)), base=Math.max(top,y1+(y2-y1)*p);
      const y=top+(base-top)*(1-up)+r*3*Math.max(0,-p,p-1)/.09;   // 升起前、落下後再往下沉，整顆藏到山後才消失
      el.style.width=el.style.height=r*2+'px'; el.style.left=x-r+'px'; el.style.top=y-r+'px';
      return {x,y,r,up};
    };
    const pr=Math.max(15,spot.r*dw), a=put(sun,(h-T.rise)/(T.set-T.rise),pr), b=put(moon,(m>21?m-24:m)/gap,Math.max(13,Math.min(pr,.028*dw)));
    if(a){ const k=Math.pow(1-Math.max(0,a.up),2.2), c0=SUN[s][0].split(','), c1=SUN[s][1].split(','); stage.style.setProperty('--sun',c0.map((v,i)=>Math.round(+v+(c1[i]-v)*k)).join(',')) }
    const near=Math.min(Math.abs(h-T.rise),Math.abs(h-T.set)); dusk.style.opacity=(Math.exp(-Math.pow(near/.85,2))*.75).toFixed(3);
    if(a) dusk.style.background='radial-gradient('+Math.round(dw*.62)+'px '+Math.round(dh*.4)+'px at '+Math.round(a.x)+'px '+Math.round(a.y)+'px,rgba(240,122,62,.75),rgba(240,140,90,.3) 45%,transparent)';
    geo.moon=b&&{x:((flip?full-b.x:b.x)-full*.5)*S+full*.5,y:(b.y-H*.6)*S+H*.6,r:b.r*S+3};
  }
  function seedScene(){
    const {W,H,s,spot,at,line,full,flip,ox,oy,dw,dh,fx}=geo, area=W*H, few=load, S=fx?1.05:1;
    const inSky=o=>{ const X=(o.x-full*.5)/S+full*.5, y=(o.y-H*.6)/S+H*.6; return (y-oy)/dh<lineAt(line,((flip?full-X:X)-ox)/dw)-.015 };
    const n={winter:clampN(area/5200,46,120),spring:clampN(area/17000,16,44),summer:clampN(area/26000,10,26),autumn:clampN(area/19000,14,38)}[s]*few|0;
    parts=Array.from({length:n},()=>newPart(true));
    stars=Array.from({length:clampN(area/5200,50,130)|0},()=>({x:rr(0,W),y:rr(0,H*.5)*rr(.3,1),r:rr(.4,1.3),p:rr(0,TAU),v:rr(.4,1.5)})).filter(inSky);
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
    const dt=once?.016:Math.min(.05,(now-last)/1000||.016), t=now/1000, {W,H,dpr,s,spot,at,dw,flip}=geo, dark=night>=.62, m=geo.moon; last=now;
    px+=(tx-px)*Math.min(1,dt*4); py+=(ty-py)*Math.min(1,dt*4);
    img.style.setProperty('--px',px.toFixed(2)+'px'); img.style.setProperty('--py',py.toFixed(2)+'px');
    cx.setTransform(dpr,0,0,dpr,0,0); cx.clearRect(0,0,W,H);
    cx.save(); cx.translate(flip?-px:px,py);
    if(night>.02){
      stars.forEach(o=>{ if(m&&Math.hypot(o.x-m.x,o.y-m.y)<m.r) return; cx.globalAlpha=night*(.25+.6*Math.pow(.5+.5*Math.sin(t*o.v+o.p),2)); cx.fillStyle='#FFF6DC'; cx.beginPath(); cx.arc(o.x,o.y,o.r,0,TAU); cx.fill() });
      town.forEach(o=>{ cx.globalAlpha=night*(.55+.4*Math.sin(t*o.v+o.p)); cx.fillStyle='#FFC766'; cx.fillRect(o.x,o.y,o.r*1.3,o.r*1.7) });
    }
    spot.lamp.forEach((l,i)=>{ const q=at(l[0],l[1]), fl=.86+.09*Math.sin(t*2.1+i)+.05*Math.sin(t*7.3+i*2); glow(q[0],q[1],dw*.045*(1+.7*night)*(.6+l[2]*.4),'255,176,72',(.42+.43*night)*l[2]*fl) });
    glints.forEach(o=>{ const k=Math.pow(Math.max(0,Math.sin(t*o.v+o.p)),3); if(k<.02) return; cx.globalAlpha=k*(.7-.2*night); cx.fillStyle=dark?'#CFE3F2':'#FFF3D6'; cx.fillRect(o.x-o.w*k/2,o.y,o.w*k,1.3) });
    puffs.forEach(o=>{ o.t+=dt*.085; if(o.t>1) o.t-=1; const q=at(spot.smoke[0],spot.smoke[1]), e=o.t, x=q[0]+Math.sin(e*5+t*.3)*7*e+e*16, y=q[1]-e*dw*.075; const r=2.5+e*13, al=(.34-.18*night)*Math.sin(Math.PI*Math.min(1,e*1.05)); glow(x,y,r,'248,244,234',al) });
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
    if(!geo||geo.fx!==fxOn()||!fxOn()||geo.W!==(cv.clientWidth||f.clientWidth)||geo.H!==f.clientHeight){ stop(); layout() } else { sky(); start() }
  }
  const refresh=()=>{ const f=document.querySelector('#app .hm-fig'); if(f){ stop(); apply(f); layout() } };
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{ document.hidden?stop():stage&&stage.isConnected&&refresh() });
  /* 每 30 秒對一次時間；動畫關閉時也要補畫一格，星星和窗光才會跟上 */
  const tick=()=>{ if(!geo||!stage||!stage.isConnected||document.hidden) return; sky(); if(!raf) frame(performance.now(),true) };
  setInterval(tick,30000);
  /* 滑鼠移動時，遠景和近景輕輕錯開 */
  window.addEventListener('pointermove',e=>{ if(e.pointerType!=='mouse'||!stage||!stage.isConnected) return; tx=(.5-e.clientX/innerWidth)*18; ty=(.5-e.clientY/innerHeight)*10 },{passive:true});
  window.DWCover={apply,refresh,season,hour,sunTimes};
  /* 只有測試網址才有：指定時間或季節看效果，傳 null 回到現在 */
  if(TEST){ window.DWCover.setHour=h=>{ testHour=h; tick() }; window.DWCover.setSeason=s=>{ testDay=dayOf(s); refresh() }; window.DWCover.day=today }
})();
