(function(){
  const seasons=['winter','spring','summer','autumn'];
  function apply(fig){
    if(!fig || !fig.clientWidth) return;
    const season=seasons[Math.floor(((new Date().getMonth()+1)%12)/3)];
    const shape=fig.clientWidth/fig.clientHeight<1.34?'portrait':'landscape';
    fig.style.setProperty('--cover-img','url("assets/'+season+'-'+shape+'.webp")');
    fig.style.backgroundPosition=shape==='portrait'?'58% 62%':'72% 56%';
  }
  const refresh=()=>apply(document.querySelector('.hm-fig'));
  window.addEventListener('resize',refresh);
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.DWCover={apply};
})();
