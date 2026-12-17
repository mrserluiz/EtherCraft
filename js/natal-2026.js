// EtherCraft • Natal. Elementos visuais removíveis sem alterar o layout do site.
(() => {
  if(window.etherNatal) return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let enabled=false;
  const make=(parent,tag,cls)=>{
    const el=document.createElement(tag);
    el.className=cls; parent.append(el); return el;
  };
  const style=make(document.head,'style','ec-season-style');
  style.textContent=`
    .ec-winter,.ec-winter *{pointer-events:none!important;user-select:none}
    .ec-flakes{position:fixed;inset:0;width:100%;height:100%;z-index:48}
    .ec-pine{position:fixed;bottom:0;width:clamp(74px,13vw,208px);height:auto;z-index:47;filter:drop-shadow(0 3px 3px #0b102955)}
    .ec-wire{display:flex;position:absolute;inset:auto 0 -15px;height:28px;overflow:hidden;justify-content:center}
    .ec-wire svg{width:144px;height:28px;flex:none}
    .ec-winter svg,.ec-pine{shape-rendering:crispEdges}
    .ec-bank{position:absolute;top:-2px;left:6%;width:88%;height:10px;z-index:1;filter:drop-shadow(0 2px #91cbe5)}
    .ec-support{position:relative}
    @media(max-width:650px){.ec-pine{width:64px}.ec-wire{bottom:-6.5px;height:21px}.ec-wire svg{width:108px;height:21px}.ec-bank{height:7px}}
    .ec-winter .twinkle{animation:ec-glow 1.55s ease-in-out infinite alternate}
    @keyframes ec-glow{from{opacity:.28}to{opacity:1}}
    @media(prefers-reduced-motion:reduce){
      .ec-winter .twinkle{animation-duration:2.6s;animation-name:ec-soft-glow}
      @keyframes ec-soft-glow{from{opacity:.5}to{opacity:1}}
    }
    @media print{.ec-winter{display:none!important}}
  `;
  const nodes=[],supports=[];
  function decoration(parent,tag,cls){
    const e=make(parent,tag,'ec-winter '+cls);
    e.setAttribute('aria-hidden','true');nodes.push(e);return e;
  }
  function hat(head,guideMode=false){
    if(!head || head.querySelector('.ec-cap'))return;
    const cap=decoration(head,'span','ec-cap');
    cap.style.cssText='position:absolute;inset:0;transform:translateY(calc(4px + 1.9em));transform-style:preserve-3d;pointer-events:none';
    // No retrato, fixe a faixa na camada externa da skin, em unidades do modelo.
    if(guideMode)cap.style.transform='translateY(1.35em)';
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
    return '<g class="twinkle" style="animation-delay:-'+(i%5)*.92+'s"><circle shape-rendering="geometricPrecision" cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'" opacity=".18"/>'+rect(x-1,y-1,3,2,c)+rect(x,y-2,1,4,c)+rect(x,y-1,1,1,'#fff')+'</g>';
  }
  function trim(){
    const nav=document.querySelector('.site-nav');
    if(nav){
      const wire=decoration(nav,'span','ec-wire');
      let strand='<svg viewBox="0 -3 72 14"><path d="M0 1H9V2H17V3H26V4H46V3H55V2H63V1H72" fill="none" stroke="#14382f"/>';
      [6,18,30,42,54,66].forEach((x,i)=>strand+=light(x,[2,4,5,5,4,2][i],i));
      wire.innerHTML=(strand+'</svg>').repeat(Math.ceil(Math.max(screen.width,innerWidth)/108)+2);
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
    document.querySelectorAll('.feature-card,.wiki-card,.server-info,.hero .btn,.event-card,.rule-card').forEach(el=>{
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
    if(!enabled)return;
    for(let i=nodes.length-1;i>=0;i--){
      if(!nodes[i].isConnected)nodes.splice(i,1);
    }
    for(const box of document.querySelectorAll('aside[aria-label="Conselho da Zio"]')){
      const face=box.shadowRoot?.querySelector('.face');
      if(!face || face.querySelector('.ec-cap'))continue;
      // O retrato e o gorro têm volumes independentes, com a mesma perspectiva.
      const style=decoration(face,'style','ec-depth');
      style.textContent=`
        .line .face{transform:none;transform-style:flat;isolation:isolate;margin-top:5em}
        .face .zb.head,.face .ec-hat-plane{
          transform:perspective(400px) rotateY(24deg) rotateZ(-7deg) rotateY(-6deg) rotateX(4deg);
          transform-style:preserve-3d;transform-origin:center
        }
        .face .zb.head.layer{z-index:1}
        .face .ec-hat-plane{position:absolute;inset:0;z-index:2;pointer-events:none}
      `;
      hat(decoration(face,'span','ec-hat-plane'),true);
    }
  }
  const base=document.currentScript.src;
  const gold='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAA8FBMVEX///8zATUwADQ0ATgzAjcyATVVDGx6LJJoDpIzATZrIn6rS9DKW/utKPqnGfs5AU9CCkjPbfpZCHrdi/uhGe6OFtJzBLsyADacJ9lCAV1HAmY3BTJWAYuUCPF2AceCAtp+AdRtArZlAatYAZVHAXdrKSm5mkzAsqHQrU7ImCSLUimFOBvbdAK3VQlEEDBuOzb82C/87pD8+9D85Gb/4SipX1j8xgH83kz5uwL4qAGWWkz7+LX81hxfAKTrlgD8zhDnhwDYZwDkewBzLCKRTkNNAImVThSeVA1MDRvupgXcqgk+AG795VH0mQCEMzjTXwBUMPX+AAAAAXRSTlMAQObYZgAAA+NJREFUWMPtlll3okgUgCNbMC7VKpAWFGQx0xLjYOzgEncTZ7I4/f//zdwqdgW0u1/mYb6cE8+5xf3qUitXV/9zTIHyOG3xGwpnBDTjcdriN9C56SzLXQM8zxfZo5Yiz+Om6xuWzREwTKkMVKpVLtkVzXDVagW3ldKqC0FfSjVPUEdJAaoHgi8oK7tIcaVSrVGrQH5VEKXbcCQpShIFCFYq0FwqcVQxY/xuyuVGo1b1EKNaGUb0g7VGo1y+yRhJIqjVyl9FQKiKXNMfLrYpgwBHRdyeI6jjMkUZAxmCwCkw60WlJUD9YRjGJ1cATzYB/0l42SLDh+ELBELbE/CS6AtoLBAlngjUtnBGoHV0ImiiugBPKjStYEELIRyU9Y6WKxAELAACAYI/EAh1yMdxXdMEoZ65nlmOkzRV1w3TBAXHXX8FRJXnOEg3TUPXVU3iuJy1zDC61ulokmFYCLoWK0C1bTAMalqGoWqAnruUaboFvXRUw2hZsi9oY4Fs4QZ4P71F5+9HmkHwHAa6ktoEEBgk1FGbZ7YzEUjkWU1HjB4KdFw9CFCmoOhzC+X6QL+hoBnGboMnT4YvQvGANI7QjGJK2HY8lEz37u4Pn2+YXs+OlPe9Xg9idz69/sPgSMAyfzrO8NFjCIy+f39qmWQHimbryXWdcYQzmXaZ+GpgqUF3Nho9e7nDETCez58WuoDnUdAXWBBnurS7A4qN9W+7Du77eeVGYAHefIKBBT6TyQT+rdf9TbyGDIFBJk/TDOPJnUQCIEMAxbsJAV4+MP0xgZc/zRCMXfdYQNYPCCakdE+xXK9TBcOhc4nAzRL41cWYmabqCczZNMZ6ve33N5vdkWCyPOZFtjzBq/WyTrDdAImVUKBte7//K0kXoRZBRt19gvv73W5HJ+9pvGD/TjJAIYOjppT7my0oyv6kAouAUDcehwKU25Q7mhqsk2NgI2QuFqZpImQvYyPQ3zwMUj5AsODtnWzEb+9vGBvJBkH+sN8CQJwteHc/nwmwk4CZZekqILVeZ9FegGn8LYF7kcD5DcHjELb7PCkwf+YVHofzgF8SPKYI1J8QjOFIOFPBcrnNETifn86pIDGNsBXzBeNI8JFSwfScYBQIXPflVDA9HPIF83AOMwXbXMEqKH+1IgJDAvRgDOA0PVdBICCnOxYQfAFkHy6tIBAs0gSbzYPyK4LJpYJwxmKCl8NhivPxgXr2FTIEBEg/K1iFN0goeE0KNtlH2vItfoGAwCTIH/9sA/r4SsgS9JeHVMFHQvDjR4aALSRvjz0c696XFdwL9yE7TMa3KsVcCJWeDzWcwALBb4yr/xL/Atj4hemV2OOfAAAAAElFTkSuQmCC';
  let flightTimer,timer,peek,notice,hideNotice,measure,claiming=false;
  style.textContent+=`
    .ec-flight{position:absolute;inset:0;z-index:1;opacity:.96;overflow:hidden;--sled:82px;--dx:1vw;--dy:2px}
    .ec-sled{position:absolute;width:var(--sled);left:0;top:0;visibility:hidden}
    .ec-sled.flying{visibility:visible;will-change:transform;animation:ec-cross 10.66s linear forwards}
    .ec-sled svg{width:100%;display:block;overflow:visible}
    .ec-sled svg{shape-rendering:geometricPrecision}
    /* Arco parabólico com velocidade horizontal constante. */
    @keyframes ec-cross{
      ${Array.from({length:33},(_,i)=>{
        const t=i/32, u=2*t-1;
        const x='calc(var(--dx) * '+(100*t)+' - var(--sled) * '+(1-t)+')';
        return (100*t)+'%{transform:translate3d('+x+',calc(var(--dy) * '+(8+33*u*u)+'),0) rotate('+(18*u)+'deg)}';
      }).join('')}
    }
    .ec-hoof-b{opacity:0}
    .flying .ec-hoof-a,.flying .ec-hoof-b{animation:ec-step .64s steps(1,end) infinite}
    .flying .ec-hoof-b{animation-delay:-.32s}
    @keyframes ec-step{0%{opacity:1}50%{opacity:0}}
    .ec-chute{position:absolute;left:10%;top:62%}
    .flying .ec-chute{animation:ec-release .9s linear infinite}
    @keyframes ec-release{from{opacity:0}to{opacity:1}}
    .ec-parcel{position:absolute;width:max(7px,calc(var(--sled) * .09));aspect-ratio:1;background:linear-gradient(to right,transparent 40%,#fbe4ac 40% 60%,transparent 60%),var(--wrap);animation:ec-drop 1.55s cubic-bezier(.42,0,.86,.6) forwards}
    .ec-parcel:before{content:'';position:absolute;inset:-15% -15% 72%;background:inherit}
    @keyframes ec-drop{0%{opacity:1;transform:translate(0,0)}65%{opacity:1}100%{opacity:0;transform:translate(2vw,calc(var(--dy) * 68)) rotate(105deg)}}
    .ec-dust{position:absolute;left:3%;top:70%;width:clamp(2px,.18vw,4px);aspect-ratio:1;background:#fff4bd;box-shadow:0 0 4px #ffc453;opacity:0}
    .flying .ec-dust{animation:ec-spark 1.2s ease-out infinite}
    @keyframes ec-spark{0%{opacity:0}15%{opacity:1}100%{opacity:0;transform:translate(calc(var(--sled) * -.72),var(--rise)) scale(.35)}}
    #hero-title.ec-title{position:relative;width:fit-content;max-width:100%;margin-inline:auto}
    .ec-drift>svg{display:block;width:100%;height:100%}.ec-drift{line-height:0;position:absolute;left:-5%;width:110%;bottom:-.07em;height:.72em;filter:drop-shadow(0 2px #91cced);z-index:1}
    .ec-peek{position:fixed;z-index:49;width:clamp(46px,6vw,68px);aspect-ratio:1;padding:0;border:0;background:transparent;cursor:pointer;touch-action:manipulation;transform:translateX(var(--out));transition:transform .48s ease;filter:drop-shadow(0 3px 2px #16072188)}
    @media(min-width:768px) and (hover:hover) and (pointer:fine){.ec-peek{width:clamp(64px,8vw,92px)}}
    .ec-peek.ec-show{transform:translateX(var(--in)) rotate(var(--tilt))}
    .ec-peek img{display:block;width:100%;image-rendering:pixelated;pointer-events:none}
    .ec-peek img.ec-shake{animation:ec-shake .24s ease-in-out}
    @keyframes ec-shake{
      25%{transform:rotate(calc(-1 * var(--shake,14deg)))}
      55%{transform:rotate(var(--shake,14deg))}
      80%{transform:rotate(calc(-.55 * var(--shake,14deg)))}
    }
    .ec-peek.ec-rare{filter:drop-shadow(0 0 7px #ffe866)}
    .ec-peek:focus-visible{outline:2px solid #ffe28c}
    .ec-toast{position:fixed;z-index:81;top:54%;left:50%;transform:translate(-50%,-50%);background:#281639;color:#fff1c3;padding:12px 16px;max-width:85vw;width:max-content;text-align:center;border:2px solid #edca77;border-radius:10px;pointer-events:none}
    @media(prefers-reduced-motion:reduce){.ec-sled.flying{animation-duration:16s}.flying .ec-chute{animation-duration:1.35s}.ec-parcel{animation-duration:2.1s}.flying .ec-dust{animation-duration:2s}.flying .ec-hoof-a,.flying .ec-hoof-b{animation-duration:1s}.flying .ec-hoof-b{animation-delay:-.5s}.ec-peek{transition:transform .42s ease-out;--shake:5deg}}
    @media print{.ec-peek,.ec-toast{display:none}}
  `;
  function scenery(){
    const header=document.querySelector('.site-header'),logo=header?.querySelector('.brand-logo img');
    if(logo){
      const sky=decoration(header,'span','ec-flight');
      measure=new ResizeObserver(()=>{
        sky.style.setProperty('--sled',Math.max(72,Math.min(112,logo.offsetWidth*.45,sky.clientWidth*.25))+'px');
        sky.style.setProperty('--dx',sky.clientWidth/100+'px');
        sky.style.setProperty('--dy',sky.clientHeight/100+'px');
      });
      measure.observe(sky);
      measure.observe(logo);
      const sled=make(sky,'span','ec-sled flying');
      sled.addEventListener('animationend',event=>{
        if(event.target!==sled || !sky.isConnected)return;
        sled.classList.remove('flying');
        flightTimer=setTimeout(()=>sled.classList.add('flying'),8000+Math.random()*4000);
      });
      const deer='<path d="M43 13h12l4-6h4V4h-4V1h2v2h4V0h2v5h-2v3h5v4h-7l-4 7H46l-6-7V9z"/>'+
        '<path class="ec-hoof-a" d="M45 17h5l-7 8h-6v-2h4zM54 17h5l5 5h5v3h-6z"/>'+
        '<path class="ec-hoof-b" d="M45 17h4l4 7h-5v-2h-1zM56 17h4l-3 8h-5v-2h3z"/>';
      sled.innerHTML='<svg viewBox="0 0 106 32" fill="#10081e"><path d="M1 16h5v-4h6V9h5V5h-4v3h-3V4h4V2h8v3h3v5h-2v3h4v3h6v-3h5v4h-3v5h-5v3h3v2h5v-3h3v4h-4v2H5v-2h5v-3H6v-4H3zM14 25v3h12v-3z" fill-rule="evenodd"/>'+deer+
        '<g transform="translate(34 0)">'+deer+'</g><path d="M26 14Q39 23 58 12Q74 22 92 12" fill="none" stroke="#10081e" stroke-width="1.5"/></svg>';
      for(let i=0;i<7;i++){
        const dust=make(sled,'i','ec-dust');
        dust.style.animationDelay=(-i/7*1.2)+'s';
        dust.style.setProperty('--rise',[4,-3,8,2,-5,6,0][i]+'px');
      }
      // Solte na posição atual. A caixa cai independente do movimento do trenó.
      const chute=make(sled,'span','ec-chute');
      const wraps=['#ae3152','#347f79','#8451bd','#da619a','#3871ad'];
      let count=0;
      chute.addEventListener('animationiteration',()=>{
        if(document.hidden || !sky.isConnected || !sled.classList.contains('flying'))return;
        const origin=chute.getBoundingClientRect(), bounds=sky.getBoundingClientRect();
        if(origin.x<bounds.left || origin.x>=bounds.right)return;
        const box=make(sky,'span','ec-parcel');
        box.style.left=(origin.x-bounds.left)+'px';
        box.style.top=(origin.y-bounds.top)+'px';
        box.style.setProperty('--wrap',wraps[count++%wraps.length]);
        box.onanimationend=box.onanimationcancel=()=>box.remove();
      });
    }
    const title=document.getElementById('hero-title');
    if(title){
      title.classList.add('ec-title');
      // A neve e os enfeites acompanham o tamanho do título.
      const drift=decoration(title,'span','ec-drift');
      const candy='<path fill="#fff" d="M0 16V3H2V1H4V0H9V1H11V3H13V7H9V4H4V16Z"/><path fill="#e5203b" d="M0 13H4V16H0ZM0 7H4V10H0ZM1 2H5V5H1ZM7 0H10V3H7ZM9 5H13V7H9Z"/>';
      const parcel=(paper,shade,ribbon)=>rect(1,5,16,11,shade)+rect(1,7,13,8,paper)+rect(0,3,18,3,paper)+rect(7,3,3,13,ribbon)+rect(4,0,3,3,ribbon)+rect(10,0,3,3,ribbon);
      let pine='';
      for(let x=2;x<238;x+=2){
        const y=28+Math.round(3*Math.sin(x*.145));
        pine+=rect(x,y,3,2,'#104735')+rect(x,y-(x%4?2:0),2,3,x%6?'#208250':'#52a74c');
        if(x%10===0)pine+=rect(x,y,2,2,'#ce1836');
      }
      drift.innerHTML='<svg width="100%" height="100%" viewBox="0 0 240 36" preserveAspectRatio="none">'+
        '<path fill="#bee8fe" d="M0 29V22H4V18H14V16H31V19H47V17H64V15H72V17H87V19H99V16H111V14H129V16H142V19H159V17H172V15H184V18H198V19H210V16H228V18H236V21H240V29H235V32H204V34H169V32H143V33H110V35H78V33H49V34H14V32H4V29Z"/>'+
        '<path fill="#fff" d="M0 27V20H5V17H14V14H30V16H42V18H51V15H62V13H72V15H81V17H98V14H112V12H128V14H140V16H156V15H168V13H185V15H196V17H211V14H226V16H235V19H240V26H233V29H207V31H177V29H141V30H109V32H80V30H48V31H15V29H4V27Z"/>'+
        '<g transform="translate(12 6) rotate(-25) scale(-.8 .8)">'+candy+'</g>'+
        '<g transform="translate(117 3) rotate(20)">'+candy+'</g>'+
        '<g transform="translate(221 9) rotate(-18) scale(.75)">'+candy+'</g>'+
        pine+'<g transform="translate(20 20) rotate(-15)">'+parcel('#ee283f','#ae1732','#ffd25a')+'</g>'+
        '<g transform="translate(177 12) rotate(12)">'+parcel('#24dedc','#078eac','#ffcf35')+'</g>'+
        '<path fill="#9341c1" d="M53 23V19H55V17H60V19H62V24H60V26H55V23Z"/><path fill="#ff559a" d="M153 26V21H155V19H160V21H162V26H160V28H155V26Z"/>'+
        rect(55,19,2,2,'#ffeaff')+rect(155,21,2,2,'#fff')+'</svg>';
    }
  }
  function message(value){
    if(!enabled)return;
    clearTimeout(hideNotice);notice?.remove();
    notice=make(document.body,'div','ec-toast');notice.setAttribute('role','status');notice.textContent=value;
    hideNotice=setTimeout(()=>notice.remove(),3900);
  }
  async function claim(){
    if(claiming)return;
    claiming=true;
    try{
      const [{auth,db},fs]=await Promise.all([import(new URL('firebase.js',base).href),import('https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js')]);
      await auth.authStateReady();
      const uid=auth.currentUser?.uid;
      if(!uid){
        sessionStorage.setItem('ec-gift-pending','1');
        message('Presente reservado! Entre nesta aba para receber o emblema.');
        return;
      }
      const key='ec-gift-2026-'+uid;
      let local=false;
      try{localStorage.setItem(key,'1');local=true}catch{}
      let saved=false;
      try{await fs.updateDoc(fs.doc(db,'usuarios',uid),{presenteNatal2026:true});saved=true}catch{}
      if(!saved&&!local)throw Error();
      window.dispatchEvent(new CustomEvent('ec-natal-premio',{detail:uid}));
      sessionStorage.removeItem('ec-gift-pending');
      message(saved?'Presente dourado no seu perfil! Confira os Emblemas da jornada.':'Emblema salvo neste navegador. A conta não sincronizou.');
    }catch{message('Não foi possível guardar o presente.')}
    finally{claiming=false}
  }
  function rareDraw(){
    const roll=new Uint8Array(1);
    do{crypto.getRandomValues(roll)}while(roll[0]>=250);
    return roll[0]%50===0;
  }
  let left=Math.random()<.5;
  function schedule(){if(enabled)timer=setTimeout(appear,15000+Math.random()*16000)}
  function appear(){
    if(!enabled)return;
    if(document.hidden||document.querySelector('dialog[open],input:focus,textarea:focus,.zio-greet[aria-expanded=true]'))return schedule();
    const rare=rareDraw(),b=peek=make(document.body,'button','ec-peek'+(rare?' ec-rare':''));
    left=!left;b.type='button';b.style[left?'left':'right']='0';
    b.style.setProperty('--out',left?'-125%':'125%');b.style.setProperty('--in',left?'-12%':'12%');b.style.setProperty('--tilt',left?'12deg':'-12deg');
    const top=Math.max(innerHeight*.34,(document.querySelector('.site-nav')?.getBoundingClientRect().bottom||0)+8);
    b.style.top=(top+Math.random()*Math.max(0,innerHeight*.62-top))+'px';
    b.setAttribute('aria-label',rare?'Presente dourado, toque três vezes':'Presente de Natal');
    const img=make(b,'img','');img.alt='';img.draggable=false;img.src=gold;
    if(!rare)img.style.filter='hue-rotate('+[-51,95,176,226,280][Math.floor(Math.random()*5)]+'deg)';
    let taps=0;
    function leave(){
      b.disabled=true;b.classList.remove('ec-show');
      timer=setTimeout(()=>{b.remove();schedule()},520);
    }
    b.onclick=()=>{
      clearTimeout(timer);taps++;
      img.classList.remove('ec-shake');
      void img.offsetWidth;
      img.classList.add('ec-shake');
      if(rare&&taps<3){message(taps===1?'Mais dois toques!':'Só mais um toque!');timer=setTimeout(leave,5500);return}
      b.disabled=true;if(rare)claim();
      timer=setTimeout(leave,300);
    };
    b.getBoundingClientRect();b.classList.add('ec-show');
    timer=setTimeout(leave,rare?9500:4600);
  }
  function resetSeason(){
    clearTimeout(flightTimer);
    clearTimeout(timer);clearTimeout(hideNotice);peek?.remove();notice?.remove();measure?.disconnect();
    document.getElementById('hero-title')?.classList.remove('ec-title');
  }
  function apply(){
    resetSeason();
    cancelAnimationFrame(frame);window.removeEventListener('resize',size);
    nodes.splice(0).forEach(n=>n.remove());
    supports.splice(0).forEach(n=>{n.classList.remove('ec-support');if(n.classList.contains('face'))n.style.removeProperty('margin-top')});
    canvas=ctx=null;
    if(!enabled)return;
    scenery();schedule();
    try{
      if(sessionStorage.getItem('ec-gift-pending'))import(new URL('firebase.js',base).href).then(async({auth})=>{
        await auth.authStateReady();if(enabled&&auth.currentUser)claim();
      }).catch(()=>{});
    }catch{}
    trim();guideHat();hat(document.querySelector('.zio-model .zb.head:not(.layer)'));
    canvas=decoration(document.body,'canvas','ec-flakes');ctx=canvas.getContext('2d');
    size();window.addEventListener('resize',size);animate();
  }
  motion.addEventListener('change',animate);document.addEventListener('visibilitychange',animate);
  const observer=new MutationObserver(changes=>{
    if(changes.some(change=>Array.from(change.addedNodes).some(node=>node.nodeName==='ASIDE')))guideHat();
  });
  window.etherNatal=active=>{
    if(enabled===active)return;
    enabled=active;
    observer.disconnect();
    if(enabled)observer.observe(document.body,{subtree:true,childList:true});
    apply();
  };
  window.etherNatal(window.etherNatalActive===true);
})();
