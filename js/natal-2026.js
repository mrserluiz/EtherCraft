// EtherCraft • Natal. Elementos visuais removíveis sem alterar o layout do site.
(() => {
  if(document.getElementById('ec-natal')) return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const key='ethercraft.natal.2026';
  let enabled=true;
  try { enabled=localStorage.getItem(key)!=='off' } catch {}
  const make=(parent,tag,cls)=>{
    const el=document.createElement(tag);
    el.className=cls; parent.append(el); return el;
  };
  const button=make(document.querySelector('.site-footer')||document.body,'button','ec-season');
  button.id='ec-natal';button.type='button';
  const style=make(document.head,'style','ec-season-style');
  style.textContent=`
    .ec-season{display:block;margin:12px auto;padding:10px 16px;background:#251639;color:#fff1ca;border:1px solid #dcb771;border-radius:9px;font:inherit;cursor:pointer;position:relative;z-index:49}
    .ec-winter,.ec-winter *{pointer-events:none!important;user-select:none}
    .ec-flakes{position:fixed;inset:0;width:100%;height:100%;z-index:48}
    .ec-pine{position:fixed;bottom:0;width:clamp(74px,13vw,208px);height:auto;z-index:47;filter:drop-shadow(0 3px 3px #0b102955)}
    .ec-wire{display:flex;position:absolute;inset:auto 0 -9px;height:16px;overflow:hidden;justify-content:center}
    .ec-wire svg{width:144px;height:16px;flex:none}
    .ec-winter svg,.ec-pine{shape-rendering:crispEdges}
    .ec-bank{position:absolute;top:-2px;left:6%;width:88%;height:10px;z-index:1;filter:drop-shadow(0 2px #91cbe5)}
    .ec-support{position:relative}
    @media(max-width:650px){.ec-pine{width:64px}.ec-wire{bottom:-6px}.ec-wire svg{width:108px;height:12px}.ec-bank{height:7px}}
    @media(prefers-reduced-motion:no-preference){
      .ec-winter .twinkle{animation:ec-glow 2.7s ease-in-out infinite alternate}
      @keyframes ec-glow{from{opacity:.48}to{opacity:1}}
    }
    @media print{.ec-winter,.ec-season{display:none!important}}
  `;
  const nodes=[],supports=[];
  function decoration(parent,tag,cls){
    const e=make(parent,tag,'ec-winter '+cls);
    e.setAttribute('aria-hidden','true');nodes.push(e);return e;
  }
  function hat(head){
    if(!head || head.querySelector('.ec-cap'))return;
    const cap=decoration(head,'span','ec-cap');
    cap.style.cssText='position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none';
    // Cubos em unidades da skin, com seis faces e luz vinda de cima.
    for(const [x,y,w,h,d,color] of [
      [-.65,-1.35,9.3,1.85,9.3,'#fff9e9'],[-.25,-3.35,8.5,2,8.5,'#c11938'],
      [.65,-4.85,7.25,1.5,7,'#e52c3c'],[2,-6,6.3,1.2,5.2,'#ff4146'],
      [5,-5.6,4.5,1.6,3.5,'#ce1733'],[8,-4.6,2,2.6,2.5,'#aa1232'],
      [7.9,-2.75,2.5,2.5,2.5,'#fff8df']
    ]){
      for(const [axis,angle,a,b,z,light] of [['Y',0,w,h,d,1],['Y',180,w,h,d,.74],['Y',90,d,h,w,.78],['Y',-90,d,h,w,.89],['X',90,w,d,h,1.12],['X',-90,w,d,h,.71]]){
        const side=make(cap,'span','');
        side.style.cssText='position:absolute;pointer-events:none;left:'+(x+(w-a)/2)+'em;top:'+(y+(h-b)/2)+'em;width:'+a+'em;height:'+b+'em;background:'+color+';transform:rotate'+axis+'('+angle+'deg) translateZ('+z/2+'em);filter:brightness('+light+');backface-visibility:hidden';
      }
    }
  }
  const colors=['#ff505c','#ffe17a','#45f8ae','#69dcff'];
  const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
  function light(x,y,i){
    const c=colors[i%4];
    return '<g class="twinkle" style="animation-delay:-'+(i%5)*.92+'s"><circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'" opacity=".18"/>'+rect(x-1,y-1,3,2,c)+rect(x,y-2,1,4,c)+rect(x,y-1,1,1,'#fff')+'</g>';
  }
  function trim(){
    const nav=document.querySelector('.site-nav');
    if(nav){
      const wire=decoration(nav,'span','ec-wire');
      let strand='<svg viewBox="0 0 72 8"><path d="M0 1H9V2H17V3H26V4H46V3H55V2H63V1H72" fill="none" stroke="#14382f"/>';
      [6,18,30,42,54,66].forEach((x,i)=>strand+=light(x,[2,4,5,5,4,2][i],i));
      wire.innerHTML=(strand+'</svg>').repeat(Math.ceil(screen.width/100)+6);
    }
    let pine='';
    for(let k=0;k<6;k++){
      const angle=-85+k*16,len=28+k*6;
      pine+='<g transform="translate(0 40) rotate('+angle+')">'+rect(0,-1,len,2,'#70452d');
      for(let i=2;i<len;i+=3){
        const n=Math.min(8,Math.ceil((len-i)/2));
        for(let j=0;j<n;j++)pine+=rect(i+j,-j-1,3,2,j===n-1?'#91dbac':'#268058')+rect(i+j,j,3,2,j===n-1?'#42ad79':'#105342');
        if(i%9===2)pine+=rect(i+n-2,-n,4,1,'#edfaff');
      }
      pine+='</g>';
    }
    for(const [x,y] of [[9,22],[27,33],[44,36]])pine+=rect(x-2,y-1,5,3,'#9b1237')+rect(x-1,y-2,3,4,'#ee3349')+rect(x-1,y-1,1,1,'#fff2ba');
    [[4,14],[18,26],[34,30],[53,38],[6,33]].forEach(([x,y],i)=>pine+=light(x,y,i+1));
    for(const side of ['left','right']){
      const sprig=decoration(document.body,'span','ec-pine');
      sprig.style[side]='0';if(side==='right')sprig.style.transform='scaleX(-1)';
      sprig.innerHTML='<svg viewBox="0 0 64 41" style="display:block;width:100%">'+pine+'</svg>';
    }
    document.querySelectorAll('.feature-card,.wiki-card,.server-info,.hero .btn-primary,.event-card,.rule-card').forEach(el=>{
      if(getComputedStyle(el).position==='static'){el.classList.add('ec-support');supports.push(el)}
      decoration(el,'span','ec-bank').innerHTML='<svg width="100%" height="100%" viewBox="0 0 120 10" preserveAspectRatio="none"><path fill="#f5fcff" d="M0 5V3H5V1H14V0H23V2H37V4H53V2H61V1H67V3H79V5H89V3H103V1H113V3H119V5H107V7H104V5H99V6H75V5H62V8H59V5H26V6H17V9H14V6H8V5Z"/></svg>';
    });
  }
  let frame=0,last=0,canvas,ctx,flakes=[];
  function size(){
    canvas.width=innerWidth;canvas.height=innerHeight;
    const amount=Math.min(innerWidth<650?38:110,Math.ceil(innerWidth*innerHeight/11500));
    flakes=Array.from({length:amount},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,s:1+Math.floor(Math.random()*3),phase:Math.random()*6.28}));
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last<32)return;
    const dt=Math.min(.06,(now-last)/1000);last=now;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#fff';
    for(const f of flakes){
      f.y+=(14+f.s*11)*dt;f.x+=(5+13*Math.sin(now*.0009+f.phase))*dt;
      if(f.y>canvas.height){f.y=-4;f.x=Math.random()*canvas.width}
      if(f.x>canvas.width)f.x=0;if(f.x<0)f.x=canvas.width;
      ctx.globalAlpha=.22+.15*f.s;
      ctx.fillRect(Math.round(f.x),Math.round(f.y),f.s,f.s);
    }
  }
  function animate(){
    cancelAnimationFrame(frame);
    if(enabled && ctx && !document.hidden && !motion.matches){last=performance.now();frame=requestAnimationFrame(draw)}
    else if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  function guideHat(){
    const guide=document.querySelector('aside[aria-label="Conselho da Zio"]')?.shadowRoot;
    const head=guide?.querySelector('.zb.head:not(.layer)');
    if(enabled && head && !head.querySelector('.ec-cap')){
      hat(head);
      const face=guide.querySelector('.face');
      if(face){face.classList.add('ec-support');face.style.marginTop='5em';supports.push(face)}
    }
  }
  function apply(){
    button.textContent=enabled?'Desativar decoração de Natal':'Ativar decoração de Natal';
    cancelAnimationFrame(frame);window.removeEventListener('resize',size);
    nodes.splice(0).forEach(n=>n.remove());
    supports.splice(0).forEach(n=>{n.classList.remove('ec-support');if(n.classList.contains('face'))n.style.removeProperty('margin-top')});
    canvas=ctx=null;
    if(!enabled)return;
    trim();guideHat();hat(document.querySelector('.zio-model .zb.head:not(.layer)'));
    canvas=decoration(document.body,'canvas','ec-flakes');ctx=canvas.getContext('2d');
    size();window.addEventListener('resize',size);animate();
  }
  button.onclick=()=>{enabled=!enabled;try{localStorage.setItem(key,enabled?'on':'off')}catch{}apply()};
  motion.addEventListener('change',animate);document.addEventListener('visibilitychange',animate);
  const observer=new MutationObserver(guideHat);
  if(new URLSearchParams(location.search).get('zio')==='guia')observer.observe(document.body,{subtree:true,childList:true});
  apply();
  const expire=()=>{
    if(Date.now()<Date.parse('2027-01-07T00:00:00-03:00'))return;
    enabled=false;observer.disconnect();apply();button.remove();style.remove();
    motion.removeEventListener('change',animate);document.removeEventListener('visibilitychange',animate);
    clearInterval(clock);
  };
  const clock=setInterval(expire,60000);expire();
})();