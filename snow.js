/* 눈 내리는 효과. 윈터 네이비 테마일 때만, data-snow 가 붙은 구역 안에만 내린다.
   움직임 줄이기 설정을 켠 사람에게는 나오지 않는다. */
(function(){
  if(document.documentElement.getAttribute('data-theme')!=='winter-navy') return;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function start(box){
    var cv=document.createElement('canvas');
    cv.setAttribute('aria-hidden','true');
    cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:'+(box.getAttribute('data-snow')||'1');
    if(getComputedStyle(box).position==='static') box.style.position='relative';
    box.appendChild(cv);
    var ctx=cv.getContext('2d'), W=0, H=0, dpr=Math.min(window.devicePixelRatio||1,2), flakes=[], on=false, raf=0;
    function size(){
      W=box.clientWidth; H=box.clientHeight; cv.width=W*dpr; cv.height=H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
      var n=Math.round(Math.min(110, W*H/14000));
      while(flakes.length<n) flakes.push(make(true));
      flakes.length=n;
    }
    function make(any){
      var r=Math.random()*2.2+0.8;
      return {x:Math.random()*W, y:any?Math.random()*H:-6, r:r, vy:r*0.32+0.25, sw:Math.random()*Math.PI*2, ss:Math.random()*0.012+0.004, a:Math.random()*0.45+0.45};
    }
    function draw(){
      ctx.clearRect(0,0,W,H);
      for(var i=0;i<flakes.length;i++){
        var f=flakes[i]; f.y+=f.vy; f.sw+=f.ss; f.x+=Math.sin(f.sw)*0.35;
        if(f.y>H+6){ flakes[i]=make(false); continue; }
        ctx.beginPath(); ctx.arc(f.x,f.y,f.r,0,Math.PI*2);
        ctx.fillStyle='rgba(255,255,255,'+f.a+')'; ctx.fill();
        ctx.lineWidth=0.6; ctx.strokeStyle='rgba(58,104,156,'+(f.a*0.35)+')'; ctx.stroke();
      }
      raf=requestAnimationFrame(draw);
    }
    size(); window.addEventListener('resize',size);
    new IntersectionObserver(function(es){
      var v=es[0].isIntersecting;
      if(v&&!on){on=true;raf=requestAnimationFrame(draw);} else if(!v&&on){on=false;cancelAnimationFrame(raf);}
    }).observe(box);
  }
  function init(){ document.querySelectorAll('[data-snow]').forEach(start); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
