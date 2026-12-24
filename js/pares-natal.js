function randomInt(n){
  const limit=2**32-(2**32%n), a=new Uint32Array(1);
  do{crypto.getRandomValues(a)}while(a[0]>=limit);
  return a[0]%n;
}
const keys='CAPACETE PEITORAL CALÇA BOTA ESPADA PICARETA LANÇA MARTELO PÁ ENXADA MACHADO'.split(' ');
const close=Date.parse('2026-12-25T02:00:00Z');
function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=randomInt(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export function plan(e,rows,now){
  if(!e.ativo || e.sorteado || !['inscricoes','sorteio'].includes(e.fase))return;
  if(e.total!==rows.size || rows.size>499)throw Error('Sincronize a contagem no painel');
  if(rows.size<4)return;
  const closed=now>=close, pending=[], updates=new Map();
  for(const [id,p] of rows){
    if(!p.nick?.trim())throw Error('Cadastro incompleto');
    if(!Object.hasOwn(p,'sorteadoUid')){
      if(p.parNatal || p.finalizado || p.escolha)throw Error('Registro parcial');
      pending.push(id);
    }else if(p.parNatal!=='jogador'||p.sorteadoUid===id||rows.get(p.sorteadoUid)?.sorteadoUid!==id){
      throw Error('Par prévio inconsistente');
    }
  }
  shuffle(pending);
  const count=pending.length-(closed?0:pending.length%2);
  for(let i=0;i<count;i++){
    const id=pending[i], target=pending[i^1];
    const [reservaNatal,reservaNatal2,reservaNatal3]=shuffle([...keys]);
    updates.set(id,{sorteadoUid:target??id,sorteadoNick:target?rows.get(target).nick:'Zio',
      parNatal:target?'jogador':'zio',reservaNatal,reservaNatal2,reservaNatal3});
  }
  const paresNatal=String(rows.size-pending.length+count);
  if(!closed && !count && e.paresNatal===paresNatal)return;
  return {updates,event:closed?{paresNatal,sorteado:true,fase:'presentes'}:{paresNatal}};
}
