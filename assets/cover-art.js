/* 首頁封面背景（獨立管理，方便之後換圖）
 *
 * 換成正式插畫的方法：把圖檔放進 assets/（例如 home-bg-portrait.webp、home-bg-landscape.webp），
 * 再把下面 IMAGE 的兩個欄位填上檔名即可。填了圖檔就不會再用程式畫山景。
 *   portrait  : 手機直式用（封面約 55svh 高）
 *   landscape : 平板橫式、電腦用（封面約 58svh 高）
 * 只填一個也可以，另一個會沿用同一張。
 *
 * 封面用 CSS 變數 --cover-img 顯示（index.html 的 .hm-fig），所以這個檔案只負責決定 --cover-img 是什麼。
 */
(function(){
  'use strict';
  var IMAGE = { portrait: '', landscape: '' };   // 例：{ portrait:'assets/home-bg-portrait.webp', landscape:'assets/home-bg-landscape.webp' }

  var root = document.documentElement, cache = {}, current = '', busy = false, pending = null;

  function setImg(url){ if(url && url !== current){ current = url; root.style.setProperty('--cover-img', 'url("' + url + '")') } }

  /* 暫用背景：沿用首頁範本的山景畫法。每種尺寸只畫一次，畫好後快取，回首頁不重畫 */
  function paint(w, h, narrow){
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var c = cv.getContext('2d'), seed = 56, r = function(){ return (seed = seed * 16807 % 2147483647) / 2147483647 };
    var sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#dcdacb'); sky.addColorStop(.53, '#f6e7d1'); sky.addColorStop(1, '#b7b9a9');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c98452'; c.beginPath(); c.arc(w * .745, h * (narrow ? .393 : .294), Math.min(w * .096, h * .119), 0, 7); c.fill();
    var cols = ['#ccc4ae', '#b1b4a3', '#929f94', '#71877e', '#4d6862', '#314f4b', '#193733'];
    for(var i = 0; i < 7; i++){
      var y = h * ((narrow ? .51 : .49) + i * .072), z = 0;
      c.fillStyle = cols[i]; c.beginPath(); c.moveTo(0, h);
      for(var x = 0; x <= w; x++){
        z = z * .98 + r() * 3 - 1.5;
        var u = x / w, b = y + h * (.073 * Math.sin(6 * u + i * 2) + .025 * Math.sin(19 * u + i) + .014 * Math.cos(34 * u + i) - .17 * u * u * u + (narrow ? .012 : .09) * (1 - u)) + z;
        c.lineTo(x, b);
        if(i > 3 && r() < .32){ var t = r() * r() * (i - 3) * h * .024; c.lineTo(x + 2, b - t); c.lineTo(x + 4, b + 2) }
      }
      c.lineTo(w, h); c.fill();
    }
    var d = c.getImageData(0, 0, w, h);
    for(var j = 0; j < d.data.length; j += 4){ var a = (r() - .5) * 25; d.data[j] += a; d.data[j + 1] += a; d.data[j + 2] += a }
    c.putImageData(d, 0, 0);
    return cv;
  }

  function apply(fig){
    var narrow = window.innerWidth <= 760;
    var file = narrow ? (IMAGE.portrait || IMAGE.landscape) : (IMAGE.landscape || IMAGE.portrait);
    if(file){ setImg(file); return }
    if(!fig || !fig.clientWidth) return;
    /* 尺寸以 40px 為單位，避免捲動時網址列伸縮就重畫 */
    var scale = Math.min(1.6, (window.devicePixelRatio || 1));
    var w = Math.round(Math.ceil(fig.clientWidth / 40) * 40 * scale), h = Math.round(Math.ceil(fig.clientHeight / 40) * 40 * scale);
    var key = w + 'x' + h + (narrow ? 'n' : 'w');
    if(cache[key]){ setImg(cache[key]); return }
    if(busy){ pending = fig; return }
    busy = true;
    try{
      var cv = paint(w, h, narrow);
      var done = function(url){ cache[key] = url; setImg(url); busy = false; if(pending){ var p = pending; pending = null; apply(p) } };
      if(cv.toBlob) cv.toBlob(function(bl){ done(bl ? URL.createObjectURL(bl) : cv.toDataURL('image/jpeg', .85)) }, 'image/jpeg', .85);
      else done(cv.toDataURL('image/jpeg', .85));
    }catch(e){ busy = false }   // 畫不出來就只留底色，不影響其他功能
  }

  var timer;
  window.addEventListener('resize', function(){ clearTimeout(timer); timer = setTimeout(function(){ apply(document.querySelector('.hm-fig')) }, 200) });
  window.DWCover = { apply: apply };
})();
