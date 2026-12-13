(()=>{
  const fromZio=new URLSearchParams(location.search).get('zio')==='guia';
  const home=document.querySelector('.zio-greet');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const guides={
    ip:['.server-info','Este é o nosso portal de acesso! No Java, copie o endereço completo. No Bedrock, copie o IP e a porta separadamente. Venha viver essa aventura. Te espero no porto!'],
    wiki:['.wiki-search','Esta é a nossa biblioteca! Aqui você vai encontrar os segredos do nosso mundo. Quer saber mais? Pergunte pra mim usando a busca aqui embaixo.'],
    login:['.auth-card','Aqui você pode se registrar e acompanhar sua evolução no reino. Em breve, também poderá receber prêmios exclusivos, mandar cartas para outros jogadores e conversar nas tavernas!'],
    perfil:['#profile-message','Você já chegou ao seu perfil! Aqui pode acompanhar seus emblemas, rever seus favoritos e atualizar os dados do seu personagem.']
  };
  function show(key){
    const [selector,speech]=guides[key];
    const target=document.querySelector(selector);
    if(!target)return;
    const box=document.createElement('aside');
    box.setAttribute('aria-label','Conselho da Zio');
    box.style.cssText='display:block;width:100%;max-width:39rem;margin:1rem auto;scroll-margin-top:6rem';
    const root=box.attachShadow({mode:'open'});
    root.innerHTML=`<style>
    .zb {width:var(--w);height:var(--h);transform-origin:50% 1.6em}
.zb i {position:absolute;display:block;inset:0;background-image:var(--skin);background-size:64em 64em;image-rendering:pixelated;backface-visibility:hidden;transform:translateZ(var(--r))}
.zb i:nth-child(2){transform:rotateY(180deg) translateZ(var(--r));filter:brightness(.75)}
.zb i:nth-child(3),.zb i:nth-child(4){width:calc(2 * var(--r));left:calc(50% - var(--r));transform:rotateY(90deg) translateZ(calc(var(--w) / 2));filter:brightness(.76)}
.zb i:nth-child(4){transform:rotateY(-90deg) translateZ(calc(var(--w) / 2));filter:brightness(.9)}
.zb i:nth-child(5),.zb i:nth-child(6){height:calc(2 * var(--r));top:calc(50% - var(--r));transform:rotateX(90deg) translateZ(calc(var(--h) / 2))}
.zb i:nth-child(6){transform:rotateX(-90deg) translateZ(calc(var(--h) / 2));filter:brightness(.76)}
.zb.head {transform:rotateY(-6deg) rotateX(4deg)}
.zb i {background-position:var(--uv);background-repeat:no-repeat}
.zb.layer {scale:1.055;pointer-events:none}
.zb.head.layer{scale:1.095;transform-origin:center}
.zb.head{transform-origin:center}
    .zb{position:absolute}.face{--skin:url(data:image/png;base64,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);font-size:clamp(5px,1.25vw,8px);width:8em;height:8em;flex:none;position:relative;transform-style:preserve-3d;transform:perspective(400px) rotateY(24deg) rotateZ(-7deg);margin:0 1.2em}
    .line{display:flex;align-items:center;gap:14px;text-align:left}
    .talk{flex:1;background:#fff4d9;color:#361947;border:3px solid #361947;box-shadow:inset 0 -4px #dfc18d,0 4px #160c30aa;border-radius:13px;padding:12px 16px 16px;position:relative;font-size:.88rem;line-height:1.55;text-shadow:none}
    .talk:before{content:'';position:absolute;left:-11px;top:47%;background:#fff4d9;width:15px;height:15px;transform:rotate(45deg);border:solid #361947;border-width:0 0 3px 3px}
    b{display:block;color:#80278b;font-size:.78rem;letter-spacing:.08em;margin-bottom:5px}
    button{cursor:pointer;position:absolute;right:2px;top:1px;width:32px;height:32px;background:none;border:none;font-size:22px;color:#6c247f}
    .words{display:grid}.words span{grid-area:1/1}.reserve{visibility:hidden}
    </style><div class="line"><div class="face" aria-hidden="true"><span class="zb head" style="left:0;top:0em;--w:8em;--h:8em;--r:4em"><i style="--uv:-8em -8em"></i><i style="--uv:-24em -8em"></i><i style="--uv:-16em -8em"></i><i style="--uv:-0em -8em"></i><i style="--uv:-8em -0em"></i><i style="--uv:-16em -0em"></i></span><span class="zb head layer" style="left:0;top:0em;--w:8em;--h:8em;--r:4em"><i style="--uv:-40em -8em"></i><i style="--uv:-56em -8em"></i><i style="--uv:-48em -8em"></i><i style="--uv:-32em -8em"></i><i style="--uv:-40em -0em"></i><i style="--uv:-48em -0em"></i></span></div><div class="talk"><button aria-label="Fechar dica da Zio">×</button><b>ZIO</b><div class="words"><span class="reserve" aria-hidden="true"></span><span class="spoken"></span></div></div></div>`;
    const words=root.querySelector('.spoken');
    root.querySelector('.reserve').textContent=speech;
    target.before(box);
    let i=0,timer;
    if(media.matches) words.textContent=speech;
    else timer=setInterval(()=>{words.textContent=speech.slice(0,++i);if(i>=speech.length)clearInterval(timer)},23);
    function dismiss(){
      clearInterval(timer);box.remove();
      if(home)home.style.removeProperty('display');
      document.removeEventListener('keydown',escape);
      window.removeEventListener('scroll',away);
    }
    function escape(e){if(e.key==='Escape')dismiss()}
    let reached=false; function away(){const top=box.getBoundingClientRect().top;if(top<innerHeight) reached=true;else if(reached)dismiss()}
    root.querySelector('button').onclick=dismiss;
    document.addEventListener('keydown',escape);
    if(home){
      home.style.display='none';
      box.scrollIntoView({block:'start',behavior:media.matches?'instant':'smooth'});
      window.addEventListener('scroll',away,{passive:true});
    }
  }
  if(home){
    for(const row of document.querySelectorAll('.server-info p')){
      const label=row.querySelector('strong')?.textContent;
      if(!['IP:','PORTA:'].includes(label))continue;
      const value=row.lastChild.textContent.trim();
      const button=document.createElement('button');
      button.type='button';
      button.style.cssText='margin:.25rem .5rem;padding:.4rem .65rem;border:1px solid #d7b4ff;border-radius:7px;background:#51297c;color:white;font:inherit;font-size:.8rem;cursor:pointer';
      const caption=label==='PORTA:'?'Copiar porta':value.includes(':')?'Copiar Java':'Copiar IP';
      button.textContent=caption;
      button.onclick=async()=>{
        try{await navigator.clipboard.writeText(value);button.textContent='Copiado!'}
        catch{button.textContent='Selecione o valor para copiar'}
        setTimeout(()=>button.textContent=caption,2300);
      };
      row.append(button);
    }
    document.querySelector('#zio-options a[href="#como-jogar"]').addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();
      history.replaceState(null,'','#como-jogar');
      show('ip');
    });
  }else if(fromZio) {
    show(document.querySelector('.wiki-main')?'wiki':document.querySelector('.login-main')?'login':'perfil');
  }
})();