(() => {
  function mergeGuides(type, saved, guides) {
    const keep = saved.filter(e => {
      if (type==='receitas' && (e.id==='receita-exemplo' || /^Receita de Exemplo$/i.test(e.titulo))) return false;
      if (type === 'dimensoes') {
        if (/aether/i.test([e.id,e.titulo,e.nome].join(' '))) return false;
        if (guides.some(g=>g.id===e.id) && /^Área (dedicada|destinada)/i.test(e.descricao || '')) return false;
      }
      return !(e.id === 'mecanicas-gerais' && e.descricao?.startsWith('Área para documentar'));
    });
    return keep.concat(guides.filter(g=>!keep.some(e=>e.id===g.id)));
  }

  const searchInput = document.getElementById('wiki-search-input');
  const clearButton = document.getElementById('wiki-search-clear');
  const cards = Array.from(document.querySelectorAll('.wiki-card'));
  const filters = Array.from(document.querySelectorAll('.wiki-filter'));
  const emptyState = document.getElementById('wiki-empty');
  const randomButton = document.getElementById('wiki-random-btn');

  if (!searchInput || cards.length === 0) return;

  let activeFilter = 'todos';

  const normalize = (value) =>
    value
      .toLocaleLowerCase('pt-BR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const form = searchInput.form;
  const list = document.createElement('div');
  list.id = 'wiki-suggestions';
  list.setAttribute('role','listbox');
  list.setAttribute('aria-label','Sugestões da biblioteca');
  form.after(list);
  const style = document.createElement('style');
  style.textContent = `
    #wiki-suggestions:not([hidden]){display:grid;margin:6px auto 12px;max-width:46rem;text-align:left;background:#181523;border:1px solid #ac8954;border-radius:10px;overflow:hidden}
    #wiki-suggestions a{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;color:#fff5df;overflow-wrap:anywhere;text-decoration:none}
    #wiki-suggestions small{color:#edc686;flex-shrink:0}
    #wiki-suggestions a:hover,#wiki-suggestions [aria-selected=true]{background:#503766}
  `;
  document.head.append(style);
  searchInput.placeholder = 'Buscar artigos ou livros…';
  for (const [key,val] of Object.entries({role:'combobox','aria-autocomplete':'list','aria-controls':list.id})) searchInput.setAttribute(key,val);
  const articles = new Map();
  let started = false, selected = -1, open = false;
  function closeList() {
    selected = -1;
    list.hidden = true;
    searchInput.setAttribute('aria-expanded','false');
    searchInput.removeAttribute('aria-activedescendant');
  }
  function searchTerms(row) {
    const related = {
      'as-celeiro':'reproducao animal animais cria cruzamento estabulo curral procriacao',
      'as-reproducao':'reproducao animal animais cria cruzamento celeiro curral filhote procriacao',
      'as-produtos':'reproducao animal animais estabulo leite ovos',
      'as-cavalos':'cavalo animal animais estabulo celeiro',
      'as-estufa':'plantio cultivo agricultura horta plantacao',
      'as-colheita':'plantio cultivo agricultura horta plantacao estufa'
    };
    const name = row.nome || row.titulo || '';
    return [name,row.subtitulo,row.descricao,row.conselho,row.notaMargem,row.tags,row.destaques,
      row.materiais?.map?.(m=>m.nome||m),row.resultado?.nome,row.drop?.nome,related[row.id],
      /^sono comunitário$/i.test(name) ? 'cama dormir noite descanso ronco' : ''].flat().join(' ');
  }
  async function loadIndex() {
    if (started) return;
    started = true;
    let api;
    try {
      if (!window.EtherCraftWikiStorage) await import('./wiki-firestore.js');
      api = await window.EtherCraftWikiStorage.ready;
    } catch {}
    await Promise.all(cards.flatMap(card => {
      const sources = [card.href];
      if (card.href.endsWith('/mecanicas.html')) sources.push(new URL('economia.html',card.href).href);
      return sources.map(async href => {
      const page = new URL(href).pathname.split('/').pop().replace('.html','');
      const type = page === 'bestiario' ? 'mobs' : page;
      let rows = [];
      if (api) try {
        const snap = await api.fs.getDocs(api.fs.collection(api.db,'wiki',type,'entries'));
        rows = snap.docs.map(doc => ({id:doc.id,...doc.data()}));
      } catch {}
      if (['mecanicas','dimensoes','receitas'].includes(type) && rows.length) {
        try {
          const guides = await (await fetch('../data/wiki/'+type+'.json',{cache:'no-store'})).json();
          rows = mergeGuides(type, rows, guides);
        } catch {}
      }
      if (!rows.length) try {
        rows = await (await fetch('../data/wiki/'+type+'.json',{cache:'no-store'})).json();
      } catch { return; }
      if (!Array.isArray(rows)) return;
      articles.set(card,(articles.get(card)||[]).concat(rows.flatMap(row => {
        const name = row?.nome || row?.titulo;
        if (!name || !row.id || /de exemplo$/i.test(name)) return [];
        return [{name,href:href+'#'+encodeURIComponent(row.id),
          terms:normalize([searchTerms(row),row.grupo].join(" "))}];
      })));
      updateCards();
      });
    }));
  }
  function updateCards() {
    const query = normalize(searchInput.value);
    const words = query.split(/\s+/);
    const results = [];
    let count = 0;
    closeList();
    list.replaceChildren();
    for (const card of cards) {
      const title = card.dataset.title;
      const allowed = activeFilter === 'todos' || card.dataset.category.split(/\s+/).includes(activeFilter);
      const before = results.length;
      if (allowed && query) {
        const book = {name:title,href:card.href,terms:normalize(title+' '+card.dataset.keywords)};
        for (const item of [book,...(articles.get(card)||[])]) {
          if (!words.every(word=>item.terms.includes(word))) continue;
          const name = normalize(item.name);
          results.push({...item,label:item===book?'Livro':title,score:name===query?0:name.startsWith(query)?1:name.includes(query)?2:3});
        }
      }
      const visible = allowed && (!query || results.length>before);
      card.classList.toggle('is-hidden',!visible);
      if (visible) count++;
    }
    if (emptyState) emptyState.hidden = count>0;
    if (!open || !results.length) return;
    results.sort((a,b)=>a.score-b.score || a.name.localeCompare(b.name,'pt-BR')).slice(0,8).forEach((item,i)=>{
      const link = document.createElement('a');
      link.href = item.href;
      link.id = 'wiki-option-'+i;
      link.tabIndex = -1;
      link.setAttribute('role','option');
      link.textContent = item.name;
      const label = document.createElement('small');
      label.textContent = item.label;
      link.append(label);
      list.append(link);
    });
    list.hidden = false;
    searchInput.setAttribute('aria-expanded','true');
  }
  searchInput.addEventListener('focus',()=>{open=true;updateCards()});
  searchInput.addEventListener('input',()=>{open=true;updateCards();if(searchInput.value.trim())loadIndex()});
  function dismiss(){open=false;closeList()}
  document.addEventListener('pointerdown',e=>{if(!list.contains(e.target)&&!form.contains(e.target))dismiss()});
  searchInput.addEventListener('keydown',e=>{
    if(e.key==='Tab') return dismiss();
    if(e.key==='Escape'&&!list.hidden){e.preventDefault();return dismiss()}
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    if(list.hidden){open=true;updateCards()}
    const n=list.children.length;
    if(!n)return;
    e.preventDefault();
    selected=e.key==='ArrowDown'?(selected+1)%n:selected<=0?n-1:selected-1;
    Array.from(list.children).forEach((el,i)=>el.setAttribute('aria-selected',String(i===selected)));
    const option=list.children[selected];
    searchInput.setAttribute('aria-activedescendant',option.id);
    option.scrollIntoView({block:'nearest'});
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!list.hidden)list.children[Math.max(0,selected)]?.click();
  });

  clearButton?.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
    updateCards();
  });

  filters.forEach((filter) => {
    filter.addEventListener('click', () => {
      open = true;
      activeFilter = filter.dataset.filter || 'todos';

      filters.forEach((button) => {
        const isActive = button === filter;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });

      updateCards();
    });
  });

  randomButton?.addEventListener('click', () => {
    const visibleCards = cards.filter((card) => !card.classList.contains('is-hidden'));
    const pool = visibleCards.length > 0 ? visibleCards : cards;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    if (!chosen) return;

    chosen.scrollIntoView({ behavior: 'smooth', block: 'center' });
    chosen.classList.add('is-random-pick');
    window.setTimeout(() => chosen.classList.remove('is-random-pick'), 1200);
  });

  updateCards();
})();
