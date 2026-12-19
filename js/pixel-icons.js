// Sprites EtherCraft. Cada comando contém cor e duas coordenadas hexadecimais.
// Letras maiúsculas desenham retângulos, minúsculas desenham linhas.
(() => {
const colors = {k:'21172f',w:'fffbe1',g:'ffcd36',o:'eb8032',r:'ed4047',p:'fb78ba',v:'9961ea',b:'448edb',c:'5eeff5',l:'98e948',d:'379353',s:'a4b2bc',m:'975236',t:'ffcc95',n:'424063'};
const sprites = {
'🧙':'V49bc T59aa K6969 K9999 W6bad W7e9e K6969 K9999 W7e8e V27d8 V56a7 V6356 V6386 V8295 V92b3 G7788 W496b Wb9cb K7a8a',
'⚔':'m1ed2 m2ee2 s22cd w32cb w4bc3 s4cd3 g1a5e g2a6e g9eda gaeea mccde',
'🛡':'S22d9 S3aCb S5cAd S7e8e B34c9 B4aBb B6c9c G6699 G5788 G77a8 W6767',
'🏹':'m24a1 m34b1 mA1e5 mB1e6 me56d s246d g2cC2 g3dD3 Wb2d3 Wc2d4 R1b3d',
'🪄':'m2da5 m3ea6 v7889 g9296 g74b4 W9494 Cc7e7 Cd6d8 G3436 G2535',
'🐉🐲':'V13e4 V25d6 D449b D64bc L67b9 K5879 K98b9 W6868 Wa8a8 D4aCd L5bBd K6b6b Kabab W5e6e WaeBe',
'🐺🦊🐱':'S2147 Sb1d7 S34ca S4bBc W6a9d P3244 Pb2c4 K4668 K96b8 W4646 W9696 K798a',
'🐸':'D3266 D92c6 L45ba L26da L3bCc W4365 W93b5 K5455 Ka4a5 D4999 K5aAa P3848 Pb8c8',
'👑':'G24dB g2479 g87d4 G728a G1bEb R7799 C3a4a CbabA W3444 W7272 Wc4d4',
'💎':'B24da B3bCb B5cAd B7e8e C42b8 C34c8 C15e7 W4354 W3566 W776a C89ab c699d',
'🔥':'R728c R647b Ra6bd R38cd R2acb R5eae O57ac O69bd O39bb G69ac G7b9e W7c8d',
'❄':'c717e c818e c17e7 c18e8 c33cc c3cc3 c5263 c92a3 c2a39 cC9da c5d6c c9cad W6788',
'🌿':'d3dba d4eb5 D2275 L3356 D9acB L8adb D91d5 Lb2d4 D489c L388a',
'⚡':'G72b3 G6495 G5687 G4898 G79aa gA96e g996e g896d W7283 W5667',
'🌙':'G5192 G3365 G256a G38ab G5bcd G8bdd Gc9dc W5363 W3548 Gc2c6 Ga4e4',
'⭐★☆':'G7185 G6296 G55a9 G15e6 G37c7 G499b G3a6d G9acd g4a2e gbade W6577',
'☁':'S29eb W54a9 W46c9 W27da W19ea C4bcb',
'🧪':'S52a3 C669b C48bb C3acD L49bc L5dAd L7799 W566a W7b8b',
'💰':'G5284 G92b3 M5546 M5595 G469c G2aDd G38cC G5eAe M779c M68a8 M6bAb W485a',
'🏞':'B22dD C23d7 G4354 s28a3 S77bc S58ca S69dA W8395 W93a5 D2aDd L29aB B8bCd',
'🔮':'V43bB V25da V3BcC P4688 W4658 W6485 C98ba Ca7ab M6c9d G4ebe',
'☕':'S34d9 K97b8 W346b W35aA W49ab M4586 G2cDc s5263 s8293',
'🗿':'S42bd S34ca N56a7 S759a N5bab W5484 N68ad S759a K4657 K9697',
'⚙':'S619e S1699 S16e9 S44bb s33cc s34bc s3cc3 s4cb3 N56a9 N659a C6788',
'▶':'L323d L446b L659a L86b9 Lb7d8',
'👁':'W36c9 W17e8 W54aB B65aA K7689 W6777',
'🌍':'B42bb B34cb B26d9 B5cAd L4376 L35a6 L4689 D8a9c Lb8ca C5464',
'❓':'V42b4 V3546 Va5c7 V88b9 V699a P6c8e W4354',
'💞💘':'P2234 P5264 P1365 P2566 P3657 R67d9 R6688 Rb6c8 R7aca R8bbb R9cad W7777',
'🌹':'D778e D399a L49ab L9acb R4296 R36b7 R5988 P5365 M76a6',
'🧬':'v32cd v42dd c3cc2 c4cd2 g53b3 g55b5 p59b9 p4bcB',
'🛠⚒':'m2dd2 m3ee3 m32dc m33cc S24a3 S1567 Sa2d6 S969b sA1e5',
'🌌':'N22dd v28a2 v29b2 v2cb3 v3dd4 p4dd5 b8dd8 W4444 Wbabb C6888 C7779',
'✨':'G618c G3679 G469a Ga9eb Gc7cd W6768 Cb3d3 Cc2c4',
'📖':'B24dc W236a W94ca W92da S758b S3555 Sa5c5 S3858 Sa8c8',
'✏':'g2cb3 g2db4 g3ec5 g4ed5 Rb2c4 Rc3d5 W93c6 T2a5d K1d2e',
'🗑':'S44bd N568b N969b S23d4 S6292',
'📚':'M2ace W4bcC B48da W59c9 R35b7 W46a6 G62d4',
'🚧':'M324d Mb2cd G24d9 r2489 r6499 ra4d7 r2889',
'🟢🟡':'L44bb L26d9 L62ad W4656',
'📋':'M32cd W44bc S6294 B6686 B68a8 B6a9a',
'🔁':'c26b6 c25b5 c9299 ca3c5 c4acA c4bcb c474d c395b',
'⬅':'C36d9 C456a C547b C636c C2778 W5787',
'⏳':'G32c3 G3ccd S44b5 S5aab S6699 G7788 G6abB',
'✅✓':'l297d l287c l7dd3 l7cd2 l6cd3',
'❌':'r33cc r43dc r34cd r3cc3 r4cd3 r3dc4',
'🎉':'G49aa G3bcc G2c6d G2a59 R49aB R3b6d V7284 Cb5d6 P4264 Lc9d9',
'🎁':'R34cd R25d7 G728d G2585 G4394 P4273 Pa2b4',
'🎀':'P2449 P3698 Pa4d9 P78b8 R6789 r783d r88cd',
'🧭':'S43bc S35ca S2699 S26d9 N45ba N54ab r7ac3 r8ab4 w794c G7788',
'🥾':'M52bB M3ace N2dce G5595 G5898 T53a3',
'⛑':'R43bb R35ca R27db W6589 W5797',
'🎣':'m2dc2 m3ec3 sc3cc sccac saaaa Rb9dA',
'⛏':'m2cb3 m3dc4 S42a3 S74c5 Sb5d9 S6576',
'🍺':'S44dc K968a G35ac G48ad W23b5 W4285 W3677 W4a4b',
'🪵':'M43cB M35bC T39ad T2a8c M498b T5a7a m57c3 m87c5',
'🍂':'O4297 G5475 O557b m23ad R9abb Ra8dc',
'🌾':'g2dc3 G395a Ga4b7 G6679 G9aCa G7486 Gc2d4 G5b8c'
};

const art = new Map();
for(const [keys,design] of Object.entries(sprites)) for(const key of keys) art.set(key,design);
function raster(key) {
  const grid = Array(256).fill('');
  const put = (x,y,color) => { grid[y*16+x] = color; };
  for(const cmd of art.get(key).split(' ')) {
    const [brush,...coords] = cmd;
    const [x,y,u,v] = coords.map(n=>parseInt(n,16));
    const color = brush.toLowerCase();
    if(brush === color) {
      const count = Math.max(1,Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=count;i++) put(Math.round(x+(u-x)*i/count),Math.round(y+(v-y)*i/count),color);
    } else {
      for(let j=Math.min(y,v);j<=Math.max(y,v);j++)
        for(let i=Math.min(x,u);i<=Math.max(x,u);i++) put(i,j,color);
    }
  }
  if(key==='🦊'||key==='🐱') grid.forEach((c,i)=>{if(c==='s')grid[i]=key==='🦊'?'o':'t';});
  if(key==='🐱') for(const x of [2,11]) for(const y of [8,10]) for(let i=x;i<x+3;i++) put(i,y,'n');
  return grid.map((c,i)=>{
    if(!c) return [-1,1,-16,16].some(n=>grid[i+n])?'#21172f':null;
    if(key==='☆' && [-1,1,-16,16].every(n=>grid[i+n])) return null;
    if(key==='🟡' && c==='l') c='g';
    const rgb = colors[c];
    const light = !grid[i+16] ? .66 : !grid[i+1] ? .82 : 1;
    return '#'+rgb.replace(/../g,h=>Math.round(parseInt(h,16)*light).toString(16).padStart(2,'0'));
  });
}

const labels = 'Mago|Espadas|Escudo|Arco|Varinha|Dragão|Dragão|Lobo|Raposa|Gato|Sapo|Coroa|Diamante|Fogo|Neve|Folhas|Raio|Lua|Estrela|Favorito|Favoritar|Nuvem|Poção|Moedas|Montanhas|Orbe|Café|Estátua|Engrenagem|Reproduzir|Olho|Mundo|Ajuda|Corações|Amor|Rosa|DNA|Ferramentas|Ferramentas|Galáxia|Brilho|Livro|Editar|Excluir|Livros|Em construção|Concluído|Pendente|Prancheta|Repetir|Voltar|Aguarde|Sucesso|Verificado|Erro|Festa|Presente|Laço|Bússola|Botas|Capacete|Vara de pesca|Picareta|Bebida|Madeira|Outono|Trigo'.split('|');
const names = new Map([...art.keys()].map((key,i)=>[key,labels[i]]));
const cache = new Map();
const scriptURL = document.currentScript.src;
const iconRoot = new URL('../assets/icons/pixel/', scriptURL);
const customNames = {'👑':'crown','🐉':'dragon','🐲':'dragon-face','⚔':'swords','🎁':'gift','🎄':'christmas','✏':'edit','💎':'diamond','🎆':'fireworks','📖':'book','⚙':'settings'};
function customTexture(key,tile){
  const name=customNames[key]||'u'+key.codePointAt(0).toString(16);
  const url=new URL(name+'.png',iconRoot).href;
  const img=new Image();
  img.onload=()=>{tile.classList.remove('game-icon','game-icon--crown');tile.style.backgroundImage='url("'+url+'")';};
  img.src=url;
}
function texture(key) {
  if (!cache.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext('2d');
    raster(key).forEach((pixel,index)=>{
      if(!pixel) return;
      ctx.fillStyle = pixel;
      ctx.fillRect(index%16,Math.floor(index/16),1,1);
    });
    cache.set(key,canvas.toDataURL());
  }
  return cache.get(key);
}
art.set('🎆',art.get('🎉'));names.set('🎆','Fogos');art.set('🎄','D7284 D5376 L6486 D39ba L49a9 D2cdd L3cbc M7d8e G7272 R6969 G9b9b');names.set('🎄','Natal');
const pattern = new RegExp('['+[...art.keys()].join('')+']\\uFE0F?', 'gu');
const ignored = 'script,style,noscript,textarea,select,option,svg,code,pre,[contenteditable],.ec-pixel';
function replaceText(node) {
  const value = node.data;
  if(!node.parentElement || !value || value.search(pattern)<0 || node.parentElement.closest(ignored)) return;
  const fragment = document.createDocumentFragment();
  let start = 0;
  for(const match of value.matchAll(pattern)) {
    const key = String.fromCodePoint(match[0].codePointAt(0));
    fragment.append(value.slice(start,match.index));
    const tile = document.createElement('span');
    tile.className = 'ec-pixel';
    tile.setAttribute('role','img');
    tile.setAttribute('aria-label',names.get(key));
    tile.style.cssText = 'display:inline-block;width:1.15em;height:1.15em;vertical-align:-.19em;image-rendering:pixelated;pointer-events:none;flex:none;overflow:hidden;line-height:1;background:center/contain no-repeat';
    if(key==='👑' && document.querySelector('link[href*="base.css"]')) {
      tile.classList.add('game-icon','game-icon--crown');
      tile.style.removeProperty('background');
    } else tile.style.backgroundImage = 'url('+texture(key)+')';
    customTexture(key,tile);
    // Mantém o valor original para controles que consultam textContent.
    const source = document.createElement('span');
    source.hidden = true;
    source.style.display = 'none';
    source.textContent = match[0];
    tile.append(source);
    start = match.index + match[0].length;
    if(value[start] && !/\s/.test(value[start])) tile.style.marginRight = '.22em';
    fragment.append(tile);
  }
  fragment.append(value.slice(start));
  node.replaceWith(fragment);
}
function paint(root) {
  if(!root.isConnected) return;
  if(root.nodeType===3) return replaceText(root);
  if(root.nodeType!==1 || root.matches(ignored)) return;
  const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes = [];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(replaceText);
}
paint(document.body);
new MutationObserver(records=>{
  for(const record of records) {
    if(record.type==='characterData') paint(record.target);
    else record.addedNodes.forEach(paint);
  }
}).observe(document.body,{subtree:true,childList:true,characterData:true});
})();
