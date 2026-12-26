(() => {
  function mergeGuides(type, saved, guides) {
    if(type==='encantamentos'){
      const real=e=>e.id!=='encantamento-exemplo' && !/^encantamento de exemplo$/i.test((e.nome||e.titulo||'').trim());
      const byId=new Map(guides.filter(real).map(g=>[g.id,g]));
      for(const e of saved) if(real(e)){
        const original=byId.get(e.id);
        const merged={...original,...e};
        if(original?.nomeAnterior && e.nome===original.nomeAnterior) merged.nome=original.nome;
        byId.set(e.id,merged);
      }
      return [...byId.values()].map(entry=>{
        const nome=entry.nome?.replace(/\s*·\s*(CE|SE)\s*$/i,'').trim();
        return nome && nome!==entry.nome ? {...entry,nome,nomeComSigla:entry.nome} : entry;
      });
    }
    const keep = saved.filter(e => {
      if (type==='receitas' && (e.id==='receita-exemplo' || /^Receita de Exemplo$/i.test(e.titulo))) return false;
      if (type === 'dimensoes') {
        if (/aether/i.test([e.id,e.titulo,e.nome].join(' '))) return false;
        if (guides.some(g=>g.id===e.id) && /^Área (dedicada|destinada)/i.test(e.descricao || '')) return false;
      }
      return !(e.id === 'mecanicas-gerais' && e.descricao?.startsWith('Área para documentar'));
    });
    if (type==='mecanicas') for (const e of keep) {
      const gem=guides.find(g=>g.id===e.id && g.niveis);
      if(gem) Object.assign(e,{niveis:gem.niveis,valores:gem.valores});
    }
    return keep.concat(guides.filter(g=>!keep.some(e=>e.id===g.id)));
  }

  const root = document.getElementById('wiki-content-list');
  if (!root) return;

  const type = document.body.dataset.wikiType;
  const dataUrl = document.body.dataset.wikiData;
  const toolbar = document.getElementById('wiki-admin-toolbar');
  const addButton = document.getElementById('wiki-admin-add');
  const editor = document.getElementById('wiki-editor');
  const editorForm = document.getElementById('wiki-editor-form');
  const editorFields = document.getElementById('wiki-editor-fields');
  const editorCancel = document.getElementById('wiki-editor-cancel');
  const editorTitle = document.getElementById('wiki-editor-title');

  let entries = [];
  let editingId = null;
  let activeEntryId = null;
  let firestoreRole = 'guest';
  let bookResizeObserver = null;
  let pendingUploads = 0;
  let savingEntry = false;
  let noticeTimer = null;
  let menuPageIndex = null, menuPageCount=0;

  const BOOK_WIDTH = 1412;
  const BOOK_HEIGHT = 833;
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
    return [name,row.nomeComSigla,row.nomeAnterior,row.subtitulo,row.descricao,row.conselho,row.notaMargem,row.tags,row.destaques,
      row.materiais?.map?.(m=>m.nome||m),row.resultado?.nome,row.drop?.nome,related[row.id],
      /^sono comunitário$/i.test(name) ? 'cama dormir noite descanso ronco' : ''].flat().join(' ');
  }
  let menuQuery = '', selectedTopic = '';
  function topics(row) {
    if(type==='encantamentos')return [...new Set([row.grupo,row.subtitulo,...(row.materiais||[]).map(m=>m.nome)].filter(Boolean))];
    const title=foldSearch(row.titulo || row.nome || '');
    const extra = title==='cavalo companheiro' ? ['Montarias','Cavalos','Animais'] :
      title==='sono comunitario' ? ['Tempo'] : [];
    return [...new Set([...(Array.isArray(row.destaques)?row.destaques:[]),...extra]
      .map(x=>String(x).trim()).filter(Boolean).map(x=>foldSearch(x)==='relogio'?'Tempo':x))];
  }
  const MENU_ITEMS_PER_PAGE = 6;
  let grouped=true;
  const compareIndex=(a,b)=>String(a).localeCompare(String(b),'pt-BR',{sensitivity:'base',numeric:true});
  function sectionOf(row) {
    const id=String(row.id||'');
    const title=foldSearch(row.titulo||row.nome||'');
    const hint=foldSearch([row.tipo,row.categoria,row.subtitulo,row.tema].join(' '));
    if(type==='economia')return 'Mecânicas de Economia';
    if(row.grupo)return String(row.grupo);
    if(type==='receitas'){
      if(/sopa|ensopado|comida|panqueca|bolo/.test(title))return 'Culinária';
      if(/^(livro|guia|receitas da taverna)/.test(title))return 'Livros e guias';
      if(id.startsWith('taverna-')||/cerveja|vinho|bebida|cafe|hidromel|vodka/.test(title))return 'Bebidas';
      if(id.startsWith('corte-')||/cortador/.test(title))return 'Cortador de pedra';
      if(/espada|machado|martelo|maca de cobre|armadura|picareta/.test(title))return 'Equipamentos';
      if(/cacto|flor|planta/.test(title))return 'Plantas';
      return 'Itens e utilidades';
    }
    if(type==='mecanicas'){
      if(id.startsWith('gema-')||/\bgema\b/.test(hint))return 'Gemas';
      if(/^theosis-(gemas|fusao|nucleo|remocao|po)$/.test(id)||/gema|encaixe/.test(title))return 'Encaixe e fusão de gemas';
      if(/caldeirao|barril|bebida|destila|cervej/.test(title)||/brewery/.test(hint))return 'Bebidas';
      if(/celeiro|estabulo|cavalo|animais|montaria|berrante|reproducao/.test(title))return 'Animais e montarias';
      if(/^as-(estufa|colheita)$/.test(id)||/estufa|agricultura/.test(title))return 'Agricultura';
      if(id.startsWith('as-')||/estacoes|calendario|clima/.test(title))return 'Clima e estações';
      if(id.startsWith('theosis-')||/bigorna|espada|armadura|forja|acessorio|equipamento/.test(title))return 'Forja e equipamentos';
      if(/arvore|madeira|minera|colheita/.test(title))return 'Coleta de recursos';
      return 'Vida no servidor';
    }
    if(type==='dimensoes')return /portal|regresso/.test(id+' '+title)?'Portais':'Reinos';
    if(type==='mobs')return topicFor(row)==='chefe'?'Chefes':'Criaturas';
    return row.categoria||row.tipo||categoryMeta.title;
  }
  function indexPages(rows){
    const pages=[];
    const counts=new Map();
    if(grouped && type==='encantamentos')for(const row of rows) counts.set(row.familia,(counts.get(row.familia)||0)+1);
    for(const row of rows){
      const group=grouped?sectionOf(row):'Todos os artigos';
      let page=pages.at(-1);
      const size=counts.get(row.familia);
      const split=row.familia && size<=MENU_ITEMS_PER_PAGE && page?.items.at(-1)?.familia!==row.familia && page?.items.length+size>MENU_ITEMS_PER_PAGE;
      if(!page||page.group!==group||page.items.length===MENU_ITEMS_PER_PAGE||split){
        page={group,items:[]};pages.push(page);
      }
      page.items.push(row);
    }
    return pages;
  }

  const foldSearch = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const isSleep = entry => /^sono comunit[aá]rio$/i.test(entry.titulo?.trim()) || /^one[ _-]?player[ _-]?sleeper$/i.test(entry.subtitulo?.trim());
  const desktopBookMedia = window.matchMedia('(min-width: 56rem)');

  const CLOUDINARY_CLOUD_NAME = 'uofznsju';
  const CLOUDINARY_UPLOAD_PRESET = 'ethercraft_wiki';
  const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
  const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/webp', 'image/jpeg']);

  const escapeHtml = (value = '') => String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');

  function friendlyAdminError(error) {
    const code = error?.code || '';
    if (code === 'auth-required') return 'Entre na sua conta administrativa para alterar a Wiki.';
    if (code === 'permission-denied' || code === 'firestore/permission-denied') return 'O Firestore recusou a alteração. Confirme se esta conta possui o cargo admin.';
    if (code === 'unavailable' || code === 'firestore/unavailable') return 'O Firestore está temporariamente indisponível. Tente novamente.';
    return error?.message || 'Não foi possível concluir a alteração.';
  }

  function showWikiNotice(message, kind = 'info') {
    let notice = document.getElementById('wiki-system-notice');
    if (!notice) {
      notice = document.createElement('p');
      notice.id = 'wiki-system-notice';
      notice.className = 'wiki-system-notice';
      notice.setAttribute('role', 'status');
      notice.setAttribute('aria-live', 'polite');
      document.body.appendChild(notice);
    }
    notice.textContent = message;
    notice.className = `wiki-system-notice is-visible is-${kind}`;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => notice.classList.remove('is-visible'), kind === 'error' ? 7000 : 4200);
  }

  function updateSaveButton() {
    const saveButton = editorForm?.querySelector('[type="submit"]');
    if (!saveButton) return;
    saveButton.disabled = savingEntry || pendingUploads > 0;
    saveButton.textContent = savingEntry ? 'Salvando…' : pendingUploads > 0 ? `Enviando ${pendingUploads} imagem(ns)…` : 'Salvar';
  }

  const imageOrFallback = (src, alt, fallback) => {
    if (!src) return `<span class="${fallback.className}">${fallback.text}</span>`;
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'${fallback.className}',textContent:'${fallback.text}'}))">`;
  };

  const typeLabel = {
    receitas: 'receita', mobs: 'mob', encantamentos: 'encantamento',
    dimensoes: 'dimensão', mitologia: 'artigo', economia: 'conteúdo', mecanicas: 'mecânica'
  }[type] || 'conteúdo';

  const categoryMeta = {
    mecanicas: { icon: '🧬', iconImage: 'assets/images/wiki/category-icons/mecanicas.png', title: 'MECÂNICAS', eyebrow: '', descriptionLines: ['Ofícios, descobertas e segredos', 'do reino de EtherCraft.'] },
    receitas: { icon: '🛠️', iconImage: 'assets/images/wiki/category-icons/receitas.png', title: 'RECEITAS', eyebrow: '', descriptionLines: ['Receitas especiais, materiais e formas', 'de criação de itens.'] },
    mobs: { icon: '🐲', iconImage: 'assets/images/wiki/category-icons/bestiario.png', title: 'BESTIÁRIO', eyebrow: '', descriptionLines: ['Criaturas, chefes, características e recompensas', 'encontradas pelo mundo.'] },
    dimensoes: { icon: '🌌', iconImage: 'assets/images/wiki/category-icons/dimensoes.png', title: 'Dimensões', eyebrow: '', descriptionLines: ['Mundos especiais, portais, perigos', 'e recursos exclusivos.'] },
    encantamentos: { icon: '✨', iconImage: 'assets/images/wiki/category-icons/encantamentos.png', title: 'Encantamentos', eyebrow: '', descriptionLines: ['Efeitos especiais e os equipamentos', 'em que podem ser aplicados.'] },
    mitologia: { icon: '📜', title: 'Mitologia', eyebrow: '', descriptionLines: ['Deuses, povos e lendas de EtherCraft.'] },
    economia: { icon: '💰', iconImage: 'assets/images/wiki/category-icons/economia.png', title: 'Mecânicas de Economia', eyebrow: '', descriptionLines: ['Comércio, recompensas, moedas e circulação de recursos.'] }
  }[type] || { icon: '📖', title: 'Wiki', eyebrow: 'Categoria', description: 'Conteúdo oficial do EtherCraft.' };

  function getSitePrefix() {
    const path = window.location.pathname;
    if (path.includes('/pages/wiki/')) return '../../';
    if (path.includes('/pages/')) return '../';
    return './';
  }

  function turnMenuPage(direction) {
    const targetPage = menuPageIndex + (direction === 'next' ? 1 : -1);
    if (targetPage < 0 || targetPage >= menuPageCount) return;
    menuPageIndex = targetPage;
    render();
  }

  async function ensureWikiStorage() {
    if (window.EtherCraftWikiStorage) return window.EtherCraftWikiStorage;
    const script = document.createElement('script');
    script.src = new URL(`${getSitePrefix()}js/wiki-firestore.js?v=20260926-firestore2`, window.location.href).href;
    const loaded = new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () => reject(new Error('Não foi possível carregar o módulo Firestore da Wiki.'));
    });
    document.head.appendChild(script);
    await loaded;
    return window.EtherCraftWikiStorage;
  }

  async function loadJsonFallback() {
    const response = await fetch(dataUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error('Falha ao carregar dados da Wiki.');
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  }

  async function loadEntries() {
    if(type==='encantamentos'){
      let catalog=[];
      try {
        catalog=mergeGuides(type,[],await loadJsonFallback());
        if(catalog.length){entries=catalog;render();}
      } catch(error){console.warn('Grimório indisponível',error);}
      try {
        const saved=await (await ensureWikiStorage()).loadEntries(type,dataUrl);
        const combined=mergeGuides(type,saved,catalog);
        if(combined.length && (!catalog.length || saved.some(e=>combined.some(c=>c.id===e.id)))){
          entries=combined;render();
        }
      } catch(error){console.warn('Edições do grimório indisponíveis',error);}
      if(!entries.length)root.innerHTML='<p class="wiki-empty">Não foi possível abrir o grimório. Atualize a página.</p>';
      return;
    }
    try {
      const storage = await ensureWikiStorage();
      entries = await storage.loadEntries(type, dataUrl);
      if (!entries.length) entries = await loadJsonFallback();
      else if (['mecanicas','dimensoes','receitas'].includes(type)) {
        const guides = await loadJsonFallback().catch(() => []);
        entries = mergeGuides(type, entries, guides);
      }
      render();
    } catch (error) {
      console.warn('EtherCraft Wiki: Firestore indisponível, usando JSON local.', error);
      try {
        entries = await loadJsonFallback();
        render();
      } catch (fallbackError) {
        root.innerHTML = `<p class="wiki-empty">${escapeHtml(fallbackError.message)}</p>`;
      }
    }
  }

  function isAdmin() {
    return firestoreRole === 'admin' || window.EtherCraftAuth?.currentUser?.role === 'admin';
  }

  function imageField(label, name, value = '') {
    const safeName = escapeHtml(name);
    return `<div class="wiki-image-field">
      <label>${escapeHtml(label)}<input name="${safeName}" value="${escapeHtml(value)}" placeholder="URL da imagem"></label>
      <label class="wiki-upload-picker">Enviar imagem
        <input type="file" accept=".png,.webp,.jpg,.jpeg,image/png,image/webp,image/jpeg" data-wiki-upload-for="${safeName}">
      </label>
      <p class="wiki-upload-status" data-wiki-upload-status="${safeName}" aria-live="polite">PNG, WEBP ou JPG, até 10 MB.</p>
    </div>`;
  }

  function imageCollectionField(label, name, value = '') {
    const safeName = escapeHtml(name);
    return `<div class="wiki-image-field">
      <label>${escapeHtml(label)}<input name="${safeName}" value="${escapeHtml(value)}" placeholder="URLs separadas por vírgula"></label>
      <label class="wiki-upload-picker">Enviar imagens
        <input type="file" multiple accept=".png,.webp,.jpg,.jpeg,image/png,image/webp,image/jpeg" data-wiki-upload-many-for="${safeName}">
      </label>
      <p class="wiki-upload-status" data-wiki-upload-status="${safeName}" aria-live="polite">Selecione uma imagem para cada item, na mesma ordem.</p>
    </div>`;
  }

  async function sendImage(file) {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) throw new Error('Formato não permitido. Use PNG, WEBP ou JPG.');
    if (file.size > MAX_IMAGE_SIZE) throw new Error('A imagem deve ter no máximo 10 MB.');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(CLOUDINARY_UPLOAD_URL, { method: 'POST', body: formData });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.secure_url) {
      throw new Error(payload?.error?.message || 'O Cloudinary não concluiu o upload.');
    }
    return payload.secure_url;
  }

  function bindUploadFields() {
    editorFields?.querySelectorAll('[data-wiki-upload-for]').forEach(fileInput => {
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;

        const targetName = fileInput.dataset.wikiUploadFor;
        const targetInput = editorFields.querySelector(`[name="${targetName}"]`);
        const status = editorFields.querySelector(`[data-wiki-upload-status="${targetName}"]`);
        if (!targetInput || !status) return;

        fileInput.disabled = true;
        pendingUploads += 1;
        updateSaveButton();
        status.textContent = 'Enviando imagem…';
        status.classList.remove('is-error', 'is-success');
        try {
          targetInput.value = await sendImage(file);
          targetInput.dispatchEvent(new Event('change', { bubbles: true }));
          status.textContent = 'Imagem enviada e vinculada ao conteúdo.';
          status.classList.add('is-success');
        } catch (error) {
          console.error('EtherCraft Wiki: falha no upload da imagem.', error);
          status.textContent = error?.message || 'Não foi possível enviar a imagem.';
          status.classList.remove('is-success');
          status.classList.add('is-error');
        } finally {
          pendingUploads = Math.max(0, pendingUploads - 1);
          fileInput.disabled = false;
          fileInput.value = '';
          updateSaveButton();
        }
      });
    });

    editorFields?.querySelectorAll('[data-wiki-upload-many-for]').forEach(fileInput => {
      fileInput.addEventListener('change', async () => {
        const files = Array.from(fileInput.files || []);
        if (!files.length) return;

        const targetName = fileInput.dataset.wikiUploadManyFor;
        const targetInput = editorFields.querySelector(`[name="${targetName}"]`);
        const status = editorFields.querySelector(`[data-wiki-upload-status="${targetName}"]`);
        if (!targetInput || !status) return;

        fileInput.disabled = true;
        pendingUploads += 1;
        updateSaveButton();
        status.classList.remove('is-error', 'is-success');
        try {
          const uploadedUrls = [];
          for (let index = 0; index < files.length; index += 1) {
            status.textContent = `Enviando imagem ${index + 1} de ${files.length}…`;
            uploadedUrls.push(await sendImage(files[index]));
          }
          targetInput.value = uploadedUrls.join(', ');
          targetInput.dispatchEvent(new Event('change', { bubbles: true }));
          status.textContent = `${uploadedUrls.length} imagem(ns) enviada(s) e vinculada(s).`;
          status.classList.add('is-success');
        } catch (error) {
          console.error('EtherCraft Wiki: falha no upload das imagens.', error);
          status.textContent = error?.message || 'Não foi possível enviar as imagens.';
          status.classList.add('is-error');
        } finally {
          pendingUploads = Math.max(0, pendingUploads - 1);
          fileInput.disabled = false;
          fileInput.value = '';
          updateSaveButton();
        }
      });
    });
  }

  if (toolbar && addButton) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'wiki-tools-toggle';
    toggle.setAttribute('aria-label','Ferramentas de edição da Wiki');
    toggle.setAttribute('aria-controls','wiki-tools-panel');
    const panel = document.createElement('div');
    panel.id = 'wiki-tools-panel';
    panel.innerHTML = '<button type="button" data-action="edit">Editar artigo atual</button><button type="button" data-action="delete">Excluir artigo atual</button>';
    panel.prepend(addButton);
    toolbar.replaceChildren(toggle,panel);
    function displayTools(open) {
      panel.hidden = !open;
      toggle.textContent = open ? '×' : '+';
      toggle.setAttribute('aria-expanded',String(open));
      if (open) for (const button of panel.querySelectorAll('[data-action]')) {
        button.hidden = !entries.some(item => item.id === activeEntryId);
      }
    }
    displayTools(false);
    toggle.onclick = () => displayTools(panel.hidden && isAdmin());
    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || !isAdmin()) return;
      displayTools(false);
      if (button.dataset.action === 'edit') openEditor(activeEntryId);
      if (button.dataset.action === 'delete') deleteEntry(activeEntryId);
    });
    document.addEventListener('click', event => {
      if (!panel.hidden && !toolbar.contains(event.target)) displayTools(false);
    });
    document.addEventListener('keydown', event => {
      if (!panel.hidden && event.key === 'Escape') { displayTools(false); toggle.focus(); }
    });
    window.addEventListener('ethercraft:auth-changed', () => displayTools(false));
  }

  function renderRecipe(entry) {
    const ingredients = entry.ingredientes || {};
    const slots = Array.from({ length: 9 }, (_, index) => {
      const key = entry.grade?.[index];
      const item = key ? ingredients[key] : null;
      return `<div class="crafting-slot" style="position:relative" title="${escapeHtml(item?.nome || 'Slot vazio')}">${item ? imageOrFallback(item.icone, item.nome, { className: 'crafting-empty', text: '◆' }) : '<span class="crafting-empty">·</span>'}${item?.quantidade > 1 ? '<b style="position:absolute;bottom:0;right:0;color:white;background:#35213d;padding:1px 3px;line-height:1">'+escapeHtml(String(item.quantidade))+'</b>' : ''}</div>`;
    }).join('');
    const result = entry.resultado || {};
    return `<article class="wiki-entry recipe-entry" data-entry-id="${escapeHtml(entry.id)}">
      <header class="wiki-entry-heading"><p class="article-kicker">Receita especial</p><h2>${escapeHtml(entry.titulo)}</h2></header>
      ${window.EtherHud && entry.grade && entry.resultado ? window.EtherHud.bench(entry) : `<div class="crafting-table" aria-label="Receita de ${escapeHtml(entry.titulo)}"><div class="crafting-title">Crafting</div><div class="crafting-layout"><div class="crafting-grid">${slots}</div><div class="crafting-arrow" aria-hidden="true">➜</div><div class="crafting-result" title="${escapeHtml(result.nome || 'Resultado')}">${imageOrFallback(result.icone, result.nome || 'Resultado', { className: 'crafting-empty', text: '★' })}</div></div></div>`}
      <div class="recipe-copy"><p>${escapeHtml(entry.descricao)}</p><p class="recipe-result-name">Resultado: ${escapeHtml(result.nome || 'Item')}</p>${entry.id==="berrante-de-cavalo" ? '<a href="mecanicas.html#berrante">Como usar o berrante</a>' : ""}</div>
      <div class="wiki-entry-continuation" aria-hidden="true"></div>
    </article>`;
  }

  function renderMob(entry) {
    const drop = entry.drop || {};
    return `<article class="wiki-entry bestiary-entry" data-entry-id="${escapeHtml(entry.id)}">
      <header class="wiki-entry-heading"><p class="article-kicker">Criatura</p><h2>${escapeHtml(entry.nome)}</h2></header>
      <div class="mob-image-box">${imageOrFallback(entry.imagem, entry.nome, { className: 'mob-placeholder', text: '🐲' })}</div>
      <div class="mob-copy"><p>${escapeHtml(entry.descricao)}</p><div class="mob-drop"><span class="mob-drop-icon">${imageOrFallback(drop.icone, drop.nome || 'Drop', { className: 'crafting-empty', text: '◆' })}</span><span>${escapeHtml(drop.nome || 'Sem drop cadastrado')}</span></div></div>
      <div class="wiki-entry-continuation" aria-hidden="true"></div>
    </article>`;
  }

  function renderEnchantment(entry) {
    if(entry.familia){
      const related=entries.filter(r=>r.familia===entry.familia && r.id!==entry.id)
        .map(r=>`<a style="color:#532c70" href="#${escapeHtml(r.id)}" data-related="${escapeHtml(r.id)}">${escapeHtml(r.nome)}</a>`).join(' · ');
      const equipment=(entry.materiais||[]).map(m=>escapeHtml(m.nome)).join(', ');
      return `<article class="wiki-entry article-entry" data-entry-id="${escapeHtml(entry.id)}">
        <header class="wiki-entry-heading"><p class="article-kicker">${escapeHtml(entry.grupo)} · ${escapeHtml(entry.subtitulo)}</p><h2>${escapeHtml(entry.nome)}</h2></header>
        <div class="article-image-box"><img alt="" style="image-rendering:pixelated" src="${escapeHtml(entry.imagem||window.etherEnchantBooks?.[entry.id]||window.etherEnchantBooks?.base||bookIcons.enchanted_book)}"></div>
        <div class="article-copy"><p>${escapeHtml(entry.descricao)}</p><p>Aplica-se a ${equipment}.</p>
        ${related?'<p>Runas afins · '+related+'</p>':''}</div>
        <div class="wiki-entry-continuation" aria-hidden="true"></div></article>`;
    }
    const materials = Array.isArray(entry.materiais) ? entry.materiais : [];
    const materialIcons = materials.map(material => `<span class="enchant-material" title="${escapeHtml(material.nome || 'Equipamento')}">${imageOrFallback(material.icone, material.nome || 'Equipamento', { className: 'enchant-material-fallback', text: material.fallback || '◆' })}<span class="sr-only">${escapeHtml(material.nome || 'Equipamento')}</span></span>`).join('');
    return `<article class="wiki-entry enchant-entry" data-entry-id="${escapeHtml(entry.id)}"><header class="wiki-entry-heading"><p class="article-kicker">Encantamento</p><h2>${escapeHtml(entry.nome)}</h2></header><div class="enchant-image-box">${imageOrFallback(entry.imagem, entry.nome, { className: 'enchant-placeholder', text: '✨' })}</div><div class="enchant-copy"><p>${escapeHtml(entry.descricao)}</p><div class="enchant-materials">${materialIcons || '<span class="enchant-no-materials">Compatibilidade ainda não cadastrada.</span>'}</div></div><div class="wiki-entry-continuation" aria-hidden="true"></div></article>`;
  }

  // Texturas de itens do Minecraft disponíveis via PrismarineJS/minecraft-assets.
  const itemArt = {
    "envelhecimento-em-barril": "potion",
    "theosis-despertar": "experience_bottle",
    "as-calendario": "clock_00",
    "theosis-po": "glowstone_dust",
    "as-verao": "melon_slice",
    "as-lua": "redstone",
    "as-outono": "sweet_berries",
    "theosis-cinzel": "hopper",
    "caldeirao-da-taverna": "cauldron",
    "as-calor": "blaze_powder",
    "as-frio": "snowball",
    "theosis-gemas": "emerald",
    "regresso-portal": "compass_00",
    "frost-realm": "snowball",
    "portal-gelado": "quartz",
    "portal-purgatorio": "flint_and_steel",
    "as-inverno": "carrot",
    "theosis-tomos": "enchanted_book",
    "theosis-raridade": "diamond_chestplate",
    "as-primavera": "wheat",
    "heat-realm": "blaze_rod",
    "theosis-bigorna": "ender_eye",
    "as-migracao": "egg",
    "as-celeiro": "wheat",
    "as-reproducao": "egg",
    "as-estufa": "wheat_seeds",
    "as-colheita": "beetroot",
    "as-cavalos": "saddle",
    "as-produtos": "feather"
};
  const bookIcons = {"book":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAIVBMVEUAAADW1ta3t7eZmZlbW1tlSxdUPhNSLhBEJQoxIQQWEAXuGgy6AAAAAXRSTlMAQObYZgAAAFhJREFUeNpjQAEzJ0Dp0kwoHRo6AUK3hkYC6bLQ0IjQsAkM01MjQoFCnRCZ0A4HhpnqoUDayIBhuVAZkFaewcBVqA6iVzEAhSA0UEi5A0QDhSA0UGgVigsAYf4glv1MND8AAAAASUVORK5CYII=","enchanted_book":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAAPFBMVEUAAADW1ta3t7fTohbUlhqZmZlbW1ukLCtlSxfFEzmdGzeJISBUPhNSLhBEMxBsFxdEJQphFBQxIQQWEAV8/BcXAAAAAXRSTlMAQObYZgAAAG1JREFUeNp1z0EWgyAMBNA0NA0WwTG5/101Ik9dOLv5ZBbQa8zsWWvOlyxLzREbr6pTbi3kPJ7/0yUx7hIAOy5aiO4Vv5jwIZoShIXI64djhfRlFsMpgGgRgzt1EeZSeh2CskYdAvhKt7j76683mGkGwVjE2/sAAAAASUVORK5CYII=","writable_book":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAMFBMVEUAAADe3t7W1tbKysq3t7etra2ZmZl/f39sbGxbW1t1Mh5sLBldIhBNGAc5EAMWEAVwwMc9AAAAAXRSTlMAQObYZgAAAHVJREFUeNpjQALCAe8egGhmQbnTa8EMccFVuy4AGU+Ni+NWA4XenQoMlHsFFLqzerGE1LvVbxnundplYbr63QSGez6rBRvfpSQw/FE5FdiY4vaWgf+Qz+Nmt3f/GYBCKRZvgTRQyO0FiAYKgfkgof8MH5DcAABzoDDwD9IkHAAAAABJRU5ErkJggg=="};
  const anvilPNG = 'https://minecraft.wiki/images/thumb/Anvil_%28N%29_JE3.png/150px-Anvil_%28N%29_JE3.png?d438e';
  function bookExtras(entry,horse) {
    if (type==='receitas' && String(entry.id).startsWith('taverna-')) return '<div class="book-extra"><strong>Aprenda com o Taberneiro</strong><br><a href="mecanicas.html#caldeirao-da-taverna">Como usar o caldeirão</a> · <a href="mecanicas.html#envelhecimento-em-barril">Como envelhecer em barril</a></div>';
    if(type==='mecanicas' && entry.id==='berrante') return '<div class="book-extra"><strong>Artigos relacionados</strong><br><a href="receitas.html#berrante-de-cavalo">Como criar o berrante</a> · <a href="#cavalo-companheiro" data-related="'+escapeHtml(entries.find(e=>slugify(e.titulo)==='cavalo-companheiro')?.id||'')+'">Cavalo Companheiro</a></div>';
    if (type !== 'mecanicas') return '';
    const links = {
      berrante:['cavalo-companheiro'],
      bigorna:['theosis-bigorna'],
      'theosis-bigorna':['bigorna','theosis-gemas'],
      'theosis-gemas':['theosis-bigorna','theosis-remocao'],
      'as-reproducao':['as-celeiro','as-produtos'],
      'as-celeiro':['as-reproducao','as-produtos'],
      'as-produtos':['as-celeiro','as-reproducao']
    };
    const related = (horse ? ['berrante'] : links[entry.id] || []).map(id=>{
      const target = entries.find(e=>e.id===id || slugify(e.titulo)===id);
      return target ? '<a href="#'+slugify(target.titulo)+'" data-related="'+escapeHtml(target.id)+'">'+escapeHtml(target.titulo)+'</a>' : '';
    }).filter(Boolean);
    const more = related.length ? '<div class="book-extra"><strong>Artigos relacionados</strong><br>'+related.join(' · ')+'</div>' : '';
    const arcane = entry.id==='theosis-bigorna';
    if (!arcane && entry.id!=='bigorna') return more;
    const base = 'https://raw.githubusercontent.com/PrismarineJS/minecraft-assets/master/data/1.20.2/items/';
    const icons = {
      B:['Bloco de ferro','https://minecraft.wiki/images/Invicon_Block_of_Iron.png?94f04'],
      F:['Barra de ferro',base+'iron_ingot.png'],
      A:['Bigorna',anvilPNG], O:['Olho do Ender',base+'ender_eye.png'],
      R:[entry.titulo,anvilPNG]
    };
    function slot(key) {
      const icon=icons[key];
      const img=icon ? '<img title="'+icon[0]+'" alt="'+icon[0]+'" src="'+icon[1]+'" referrerpolicy="no-referrer">' : '';
      return key==='A' ? '<a class="book-slot" href="#bigorna" data-related="bigorna">'+img+'</a>' : '<span class="book-slot">'+img+'</span>';
    }
    const grid=arcane?'...AO....':'BBB.F.FFF';
    return '<div class="book-extra"><strong>Na bancada de criação</strong>'+(arcane?' · posição livre':'')+
      '<div class="book-recipe"><div class="book-grid">'+[...grid].map(slot).join('')+'</div>→'+slot('R')+'</div></div>'+more;
  }

  let gemTimer;
  function gemGallery(entry) {
    if(entry.niveis) {
      const images=entry.niveis.map((src,i)=>`<div class="gem-tier"><img width="56" height="56" style="image-rendering:pixelated;max-width:100%;height:auto" alt="${escapeHtml(entry.titulo)}" src="${escapeHtml(src)}"><span>Nível ${i+1}</span></div>`).join('');
      return `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));text-align:center;break-inside:avoid;margin-bottom:1rem">${images}</div>`;
    }
    if(['theosis-fusao','theosis-gemas'].includes(entry.id) && entries.some(g=>g.niveis?.[2])) return `<div style="text-align:center;break-inside:avoid;margin-bottom:1em"><a data-gem-link data-related style="display:block;color:inherit"><img width="64" height="64" alt="" style="display:block;margin:auto;image-rendering:pixelated"><span></span></a></div>`;
    return '';
  }
  function startGems() {
    clearInterval(gemTimer);
    const link=root.querySelector('[data-gem-link]');
    if(!link)return;
    const gems=entries.filter(g=>g.niveis?.[2]);
    let index=0;
    function show(){
      const gem=gems[index];
      link.dataset.related=gem.id;
      link.href='#'+gem.id;
      link.querySelector('img').src=gem.niveis[2];
      link.querySelector('span').textContent=gem.titulo+' · Nível 3';
    }
    show();
    gemTimer=setInterval(()=>{
      index=(index+1)%gems.length;
      show();
    },3000);
  }
  function renderArticle(entry) {
    const gallery=gemGallery(entry);
    const levels=entry.niveis ? `<div style="break-inside:avoid;margin:1em 0"><strong style="color:#513019">Valores padrão do Theosis</strong>${entry.valores.map((v,i)=>'<div>Nível '+(i+1)+' · '+escapeHtml(v)+'</div>').join('')}<a style="color:inherit" data-related="theosis-gemas" href="#theosis-gemas">Como encaixar uma gema</a></div>` : '';
    const item = Object.hasOwn(itemArt,entry.id) ? itemArt[entry.id] : '';
    const book = bookIcons[/encantamento|magia|ritual/i.test(entry.titulo) ? 'enchanted_book' : /diário|registro|caderno/i.test(entry.titulo) ? 'writable_book' : 'book'];
    const horse = /^cavalo companheiro$/i.test(entry.titulo?.trim()) || /^pet[ _-]?horse$/i.test(entry.subtitulo?.trim());
    const oak = /^derrubada de [áa]rvores$/i.test(entry.titulo?.trim()) || /^tree[ _-]?timber$/i.test(entry.subtitulo?.trim());
    // Minecraft Wiki · https://minecraft.wiki/w/Oak · Oak_JE14.png
    const art = entry.id==="theosis-nucleo" ? "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAzUExURVtbXd/d3cDAwDg5OgBSiUItBwEdWkDk+XJzdZWXmohoJWhHCykeC4Ds/CcfCysZCwAAAHNuP+8AAAARdFJOU/////////////////////8AJa2ZYgAAAAlwSFlzAAAOwwAADsMBx2+oZAAAABl0RVh0U29mdHdhcmUAUGFpbnQuTkVUIDUuMS4xMhMBR3QAAAC4ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEQAAAFoAAABphwQAAQAAAGwAAAAAAAAAYAAAAAEAAABgAAAAAQAAAFBhaW50Lk5FVCA1LjEuMTIAAAMAAJAHAAQAAAAwMjMwAaADAAEAAAABAAAABaAEAAEAAACWAAAAAAAAAAIAAQACAAQAAABSOTgAAgAHAAQAAAAwMTAwAAAAANmnmpXJtwtfAAAAa0lEQVQoU1WN6xaAIAiDyVulVLz/08amZe2Hx32DITYlMBOILD8gS+D/A5hzDRo+vCACgA6QolewhiDnsoZt37kFX5uWQyJD8biqWi4J1oG2qhg6u3fgsYOGF+pXph9X2kUDEegcGOBpNLMbOrAMZz8LvE4AAAAASUVORK5CYII=" :
      entry.id==="theosis-remocao" ? "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEIAAABCCAYAAADjVADoAAAABHNCSVQICAgIfAhkiAAADPxJREFUeJztW19QU1ce/hKSm4QLNEAIGLpYYhFmdRWm6tqa6bbT4jh9aLt1K92dHWcffPChM22nPu7Y2DenOPrky+7DjtPpSKed2j9TZ4u6uzYqQ6nFbShBAQtrEkD+h4SEf9mHy+/m3HNP4IKgfeB7SXLuybn3fPf7fb/fObkBNrCBDWxgA78shEKh9KO+hmwwr+fgoVAozU8+FAql0+n0L44Qy3oMyk/+/Pnzuomn0+l0U1MT3njjDdN6XMNKQYooBSCt9eDV1dWorq7O+hlQSHqECpEB+ICMImwAygCkAIwBmHmQ0dvb21FbW6t+Zt8DQFdXl+47RIbJZHoYCpEB1AEooQY+NNaMkPb2dgDQKIAngCcIWPeQ0RFAyGaWRMiKQkZkjqK7bwQiX3kAUAjsh4AEYHmzXJVCGhoaACxPQnV1taYP3//YsWMBAP7GxsZLRs4rQFYF8DCaPg0phDdCI/14MgCFyEUy95WXlzefPn06cPr06RcNXitgQAE8KA4rVnASIItCyPC6uro0EywqKgIAjI6OAsgQIeo3OjqqI/TMmTP09hoA/zvvvJNNIYYVwOGz1RJB0BDCEsGCiCgp0V4fT8By/S5evEhNPCGrJYDwWc7im8dWOYAFQN5bb731u4aGhrP9/f2VHR0dKCsr03SqqKhAIpGALMsAlImNjIyoxx0OBxwOB0pKSjT9CNS3ra0NdrsdUG7c4f379x8oLCzM7+jocEEhY7UIPVBlefTo0d2VlZVvS5LkW65vSUmJGgoEUgDfjwcbPuPj4wAAp9MJs9m8d+/evXu3bdsWam1tPf/VV1/9d7VzWVVoLEWALMt49tln1QmwMBoy2dDU1ITOzk5Nm9PpVN/HYrHVErKy0Dh69Oju119//YPS0tJjOTk5FYByh5LJJEkWwWAQLS0t8Hg82LJlCwB9KBBu3LiByspKXSjw6OrqgsvlQkdHB0pKStDX1wdJUpJXMplUz2+z2Vxer/e5ffv27ZRl+f7t27cHjfGAkCFFiBRAEiXQnaG7fv/+fQDAiRMnYLGII5Cqz9ra2iVTL41ZXV2NpqYmtLW1qcd4ElepkKWzxsGDB3c//vjjb1utVl95eTkAPQHxeBwAwB8PBoOafkeOHEFlZSUA4OOPPwYAbN26FUCm1F4ulOj4mTNnEA6HNceIkMHBQU3fcDiMRCIRCgaD569evZqNEHFoHHp+8+4DezwflEjDx0zOmgoAiEajGBkZQV5enmaE2dlZAMDCwgKSyaTa7na74Xa7MTQ0BAC4efMmrly5Aq/Xi0gkAgDo6elBOBzGU089BQBwuVwqAS6XSxdOdLylpQULCwuQJEk9P4UK3ZiRkRGMjIxAkiRYrVbXZtOt5+qqCnfm2nLu/zwQ50NGGxpvHqza/aQn/23JYvb1DyYAAOOjykTwxB803ywtLRUQm7kQXrK8QqqqqjAzo63YT506pRIhAqsIXpn8+aemppSGnz8BADiL3ACAitJcTCZmQy0dI+cvBO6RQpTQePNg1UEigAYcjlsBAJH+O9ozLRJCyuAnTBdCoOMUu4FAQHPc4/HAarVq+hw6dEhHAJt62QKLCOHPOxX8h/Y8FVUAAJc8q7YxhJwwA8DclOkTrBHKy8tVvwCUmKW4BQCfzwefL5N1I5EI+vr6VIlng2hNAijksQY5NTWVUYMByDmSH1hcfU7G5tD6/bjP6jCj7tcFAcli9iWmJjRfyNv+F/VEIrAXA2TMky6edX4AKhmkkEgkgkgkgqqqKnUMUSbp6upSN37C4bCGdA0olBdDQ52PrITG98GJmonJ2RrqbgKAPz3jTQNAfGZBaTTPY8sTeQGrxeSb87ykGZ+kznsBEcFWfuxnUgWFlJEsc+DAAXXyLCjttrW1qTeGD1X+fJbI14gn50K3e2M1iUVPd1iVxfc3P4aVbbFXdj2h2QSJT6cAAL/acwAFBQWBpdJnNmQzzWztBJ4QUR1CRHR2duomzN8YSp+Dg4M1/Tf/DQCw27Q7Cd+GoloiZElhaGhiGgBQVvcCACVtbdq0KbBUQcVPlEe2iWdTFm+qbB1CIeP3+3XjsKESi8VCvb29NdFoFAAwelspxArzlCp4elaJgG9DUZMFUBQgO2yZi2beA0AikUBPT4/PbDajsrIyIEmSj5f+WoP3kM8//xwA8Nprrwm9gycgFArVxOPxGrYPrwQASKaUFG4CgBe3bUoDgPsxB4CMV1T6XgWgEMG+GlFItjRqFLz5kk9Q/XL48GGcO3dOV1KzCqD1D71Gbl0FkPGGsSnFLL67O2ISEgEoZBARBQUFAIDe3l4AQG5urvpqlBCeCIptmhivMJHU2eMiAsbGxgBArXDpuzRW5NZVlQTDRACKV2yvb1CJmJycBJBRBqGoqAiFhYWGPIQngsDLnV9LiNJkLBYL3bt3r4YfixTAZrje1kuqNxBYIjR2TCFBpgkAweYmyA4bdr50WG0jRRAhyWQS0WjUZ7fbVUKW8xByeUp/NHGaMJ+mRQRMTExoPcBu1/W9c/2i6gMEMkkWatZgDZPPHqx5UrgA0CmFRbaQ4dMdlcJ8wcaHDJAJgenpac25RKSRHwAZQ+SzRTI1A7tNymQNmiyfPUS4G7gAWTLDvedltU0UOj09PT7WQ5ZbC6ifFytC6u90OlkPqAH00mcx9lNAeMd5EAkEC6AogMIiPp2CLGm9ghRCfQBgqPULDAF48sU/q21ECJtlenp6fDk5OZAkKWC1Wn3OSeVOUcDQYogWd3R8Lu8lJBKJUGtra00ikdCEgIiAe9/9U9dGxphM6UngoSux49Mp1TTN3mcw8MNl9TOFCm+q4AjJZqqzd66gqMQasFpMvopSxWdolUurwv7BBOLJuVAkmqqZc2t/GxUpQUQAmSCFwthUEkVbdyEdCQqPf/Nj2KTbQ+NDg6rLhd7rapuIkO5LHyI+s7CkqaZSC4jeS/msDjPKiu0ByWL28cvinr6EuhhyuLUEsLhz/aImFbITZGHybAe/Vy4qrAxv55u9z6AMwMAPl9U2UZa59fU5nYcQIbRuHZ+Yw79ujPocduDpuqKW6dR8/rUfhreNxxYUAhYnKCJg7KcAIpwHiDyhaOsuo1MDsIonZkghIkJYDLV+oSnKRP2Gx1L48kp070RCiVm6UzSxQqYvXwyx/VislACCBVCkzspcXXQtfqa9wuHhYbUPERILaRdHPO4GLiA+ncL2+ga1TTVfbRZUJ8pOsLf1klDKPHI370Au18bXMhQ67HjUpiqCyGDvGkma4PV6lYtbLLUBIL9GKRVYQkT1R7C5STc+HU/N6yfmsJrR26r9rVc0kdzNO3Tf5UtrUYg5rGaNp+jNUjIDsKl7EkDG7Cg9ihQiIkQE1k+ygQ8BEUQE8As1dledYLdJwvGVOkJQRMkOG8rKyjAwMKC28RUknxUAhZB8aD1kLSHyAP6Oi8ry4uJijHIhpiuolgL9ss0SwkNEiFEPMQqRB4gkz6O4uNjQ+BYAsEuWV2dm508A2AlAExYEIoRVBU9StpDhFSLKMkDGJFnpihRAIUDSp8mySpBlWVeBUkXpsCoE2izmzvw821+BzK/hAIAjL1TVp5Lpk9HxeB0A1enJGwhERrZ2AksIoKiDLefJL4ZjCvEsEdOzCzof4D3A6H4otZP5lhXmdj/msPk/vNb9EYA0wIXG3y/faQbQ/HKtp356Pn0SylMoS06cbeMXX6KQoTI+2+JOuWtcLHMhIFpriHyBb7NazN15Vov/y5v/UwkgCD3ii/ZIM4Dmp39fUB+Px0/Oz89rCGEhIolffIkgWtyJFkMsVkuA3W7vdrlc/qam+zoCCIYe6jx+/LiGEJogX2cAWkKIJAoRWq/waxUKDX4xZPJsB5AJCZYIEQHkGcxeZbfL5fKfOnUqKwGEFT3dSoTEYrE6tj0bIfwqdCqoxKhRIhzeXZqJybK8JAEEp9NpmADCqh7zfffdd+sTiYSqEBERLIiI3mtfatqzEUHw7FCKtOXSJKOE7uLiYv/Zs2cNE0B4oOediRCbzVYHZN+6KygowMDAgEoEvyXIZw3yCs8OH4qLi7P+NMC0r5oAwpo8+E0hI8uyJmR4I73+6d8A6CvZ0Slt3UJE/Ob5VwBkT4vz8/MrDoFsWJM/rrz//vvNAJobGxvrE4nEybm5ubql+rO1BA+H1azbWtP1cTi63W63/7333ntgAgjr8t8IImR0dFRDSLC5CYD+FzVSBP8LlHeP9vFrl8vV7Xa7/cePH//IZDKt6Z9d1vVPInzavRu4AEC/GcwTQV7h2ak8r0lpsLGxcc0JIDyU/1MRId3/+bQOME6E97f718wDlsND/WPZH/dV1adm5k7araY6IFNP0FYd1Q8LaVN3vkPyf/Zd77oTQHgk/7DjF3dEhGgx9LDwSP9qSIu7eHIuP89q8X/zU/ShE/BLggmP+IZsYAN6/B+Ccios34ZvLgAAAABJRU5ErkJggg==" :
      entry.id==="theosis-bigorna" ? anvilPNG : isSleep(entry) ? "https://minecraft.wiki/images/thumb/Red_Bed_%28N%29_JE3.png/150px-Red_Bed_%28N%29_JE3.png?4d561" : oak ? 'https://minecraft.wiki/images/thumb/Oak_JE14.png/199px-Oak_JE14.png?720ef' : horse ? 'data:image/png;base64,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' : entry.imagem || (item ? 'https://raw.githubusercontent.com/PrismarineJS/minecraft-assets/master/data/1.20.2/items/'+item+'.png' : book);
    const chips = topics(entry).map(fact => `<button type="button" class="article-chip" data-topic="${escapeHtml(fact)}" aria-pressed="false">${escapeHtml(fact)}</button>`).join('');
    return `<article class="wiki-entry article-entry" data-entry-id="${escapeHtml(entry.id)}"><header class="wiki-entry-heading"><p class="article-kicker">${escapeHtml(entry.subtitulo || '')}</p><h2>${escapeHtml(entry.titulo)}</h2></header>${gallery || `<div class="article-image-box"><img referrerpolicy="no-referrer" src="${escapeHtml(art)}" alt="${escapeHtml(entry.titulo)}" onerror="this.onerror=null;this.src='${book}'"></div>`}<div class="article-copy"><p>${escapeHtml(entry.descricao)}</p>${levels}${chips ? `<div class="article-chips">${chips}</div>` : ''}</div>${bookExtras(entry,horse)}<div class="wiki-entry-continuation" aria-hidden="true"></div></article>`;
  }

  const narrators = {
    geral: ['Velho Aventureiro', 'Exploração, dimensões, sobrevivência, criaturas comuns e assuntos gerais'],
    magia: ['Grande Arquimago', 'Magias, encantamentos e rituais'],
    campo: ['Fazendeiro, Guardião das Colheitas', 'Agricultura, alimentos e cultivo'],
    forja: ['Mestre da Forja', 'Gemas, forjas, armaduras e equipamentos'],
    bebidas: ['Taberneiro Real', 'Receitas de bebidas, efeitos e como recuperar a sobriedade'],
    comercio: ['Mercador dos Sete Reinos', 'Onde encontrar itens e como vendê-los'],
    chefe: ['Caçador de Feras', 'Somente chefes'],
    lindisei: ['Guardiã, Deusa Lindisei', 'Raças e relacionamentos']
  };

  function topicFor(entry) {
    if (Object.hasOwn(narrators, entry.tema)) return entry.tema;
    const tags = Array.isArray(entry.tags) ? entry.tags : [];
    const subject = [entry.categoria, entry.tipo, ...tags, entry.titulo || entry.nome]
      .join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[_-]/g, ' ');
    if (type === 'mobs') return entry.boss === true || entry.isBoss === true || /\b(boss|bosses|chefes?)\b/.test(subject) ? 'chefe' : 'geral';
    if (type === 'encantamentos') return 'magia';
    if (type === 'economia') return 'comercio';
    if (type === 'dimensoes') return 'geral';
    if (/\b(racas?|relacionamentos?|casamento|namoro|vampirismo|licantropia)\b/.test(subject)) return 'lindisei';
    if (/\b(bebidas?|cervejas?|vinhos?|hidromel|embriaguez|sobriedade|destilacao)\b/.test(subject)) return 'bebidas';
    if (/\b(magias?|encantamentos?|ritual|rituais)\b/.test(subject)) return 'magia';
    if (/\b(gemas?|forjas?|armaduras?|equipamentos?|elmos?|botas?|peitorais)\b/.test(subject)) return 'forja';
    if (/\b(agricultura|cultivo|alimentos?|comidas?|plantio|colheitas?|lavouras?|batatas?|trigo)\b/.test(subject)) return 'campo';
    if (/\b(vendas?|vender|compras?|comercio|lojas?|mercado)\b/.test(subject)) return 'comercio';
    return 'geral';
  }

  function authorFields(entry) {
    const choices = Object.entries(narrators).filter(([key]) => type === 'mobs' ? ['geral','chefe'].includes(key) : key !== 'chefe');
    return `<label>Tema e autoria<select name="tema"><option value="">Automático</option>${choices.map(([key,[name,scope]]) => `<option value="${key}" ${entry.tema === key ? 'selected' : ''}>${name} — ${scope}</option>`).join('')}</select></label>
      <label>Conselho prático (opcional)<textarea name="conselho">${escapeHtml(entry.conselho || '')}</textarea></label>
      <label>Nota de margem (use só de vez em quando)<textarea name="notaMargem">${escapeHtml(entry.notaMargem || '')}</textarea></label>`;
  }

  function authorNote(entry) {
    const key = topicFor(entry);
    const [name] = narrators[key];
    const title = key === 'lindisei' ? 'Conselho da Deusa Lindisei' : 'Conselho do ' + name.split(',')[0];
    const tip = entry.conselho ? `<p><strong>${title}</strong>${escapeHtml(entry.conselho)}</p>` : '';
    const margin = entry.notaMargem || (isSleep(entry) ? 'O Grande Arquimago jurou que ouviu um dragão à noite. “Era o Velho Aventureiro”, escreveu o Fazendeiro. “Bastou virar o velho de lado e o dragão sumiu.”' : '');
    const note = margin ? `<p><em>À margem do livro — ${escapeHtml(margin)}</em></p>` : '';
    return (tip || note) ? `<div class="reading-aside">${tip}${note}</div>` : "";
  }

  function renderEntry(entry) {
    if(window.EtherHud && (window.EtherHud.plant(entry)||entry.id==='corte-madeira')) return window.EtherHud.article(entry);
    if (type === 'receitas') return /^(taverna|corte)-/.test(entry.id) ? renderArticle(entry) : renderRecipe(entry);
    if (type === 'mobs') return renderMob(entry);
    if (type === 'encantamentos') return renderEnchantment(entry);
    return renderArticle(entry);
  }

  function syncBookScale() {
    const frame = root.querySelector('.wiki-category-book-frame');
    const book = frame?.querySelector('.wiki-category-book');
    if (!frame || !book) return;

    if (!desktopBookMedia.matches) {
      frame.style.removeProperty('height');
      book.style.removeProperty('--wiki-book-scale');
      return;
    }

    const scale = frame.getBoundingClientRect().width / BOOK_WIDTH;
    book.style.setProperty('--wiki-book-scale', String(scale));
    frame.style.height = `${BOOK_HEIGHT * scale}px`;
  }

  let readingObserver;
  const readingStyle = document.createElement('style');
  readingStyle.textContent = `
    .wiki-detail-main > section.container {box-sizing:border-box; margin-inline:auto}
    .wiki-detail-main {overflow-x:clip}
    @media (min-width:56rem) {
      /* Logical coordinates of the 1412 × 833 page artwork, before scaling. */
      .wiki-category-book-frame > .wiki-category-book {
        box-sizing:border-box; padding:37px 132px 49px;
        grid-template-columns:repeat(2,minmax(0,1fr));column-gap:34px;
      }
      .wiki-category-book .wiki-category-page-left {margin-inline:0}
      .wiki-category-book .wiki-category-page-left .wiki-category-reading {padding:12px 16px 0 4px}
      .wiki-category-book .wiki-category-page-right {padding:3px 4px 0 16px}
      .wiki-category-book .wiki-category-identity {transform:translateY(10px)}
      .wiki-category-book .wiki-category-menu-heading::after {width:480px}
    }
    .reading-leaf .gem-tier {display:flex;flex-direction:column;align-items:center;gap:.5rem;min-width:0}
    .reading-leaf .gem-tier img,.reading-leaf [data-gem-link] img {
      display:block;float:none;margin:0 auto;object-fit:contain;align-self:center
    }
    .reading-leaf .gem-tier span {text-align:center;color:#513019}
    .reading-leaf [data-gem-link] {text-align:center}

    .wiki-category-book {grid-template-rows:minmax(0,1fr)}
    .wiki-category-book .wiki-category-page-left {min-height:0}
    .wiki-category-page-left .wiki-category-reading {
      display:grid;grid-template-rows:minmax(0,1fr) auto auto;min-width:0;overflow:hidden;
      color:#53381f;overflow-wrap:anywhere;
    }
    .wiki-category-menu {grid-template-columns:minmax(0,1fr)}
    .wiki-category-menu ol,.wiki-category-menu li {min-width:0;grid-template-columns:minmax(0,1fr)}
    .wiki-category-menu li a.wiki-category-menu-link {display:block;box-sizing:border-box;width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:none}
    .reading-leaf button.article-chip {font-family:inherit;cursor:pointer;color:#4a311c}
    .reading-leaf button.article-chip:is(:hover,:focus-visible,[aria-pressed=true]) {background:#623574;color:white;border-color:#48235d}
    #wiki-admin-toolbar.is-visible {display:block;width:auto;left:12px;bottom:max(12px,env(safe-area-inset-bottom));padding:0;border:0;background:none}
    #wiki-tools-toggle {display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:linear-gradient(#8653ba,#3b185c);border:2px solid #ffe5a1;color:white;font:700 28px/1 system-ui;padding:0;box-shadow:0 3px 9px #180b36aa}
    #wiki-tools-panel:not([hidden]) {position:absolute;left:0;bottom:54px;width:min(17rem,90vw);display:grid;gap:6px;padding:10px;background:#221332;border:1px solid #d9b6ff;border-radius:12px;box-shadow:0 4px 18px #13052177}
    #wiki-tools-panel [hidden],#wiki-tools-panel[hidden]{display:none}
    #wiki-tools-panel [data-action=delete]{color:#ffbcba}
    @media(max-width:55.99rem){
      .wiki-category-identity .wiki-category-title {position:relative;top:2px}
      .wiki-category-book .wiki-category-page-left .wiki-category-reading {padding-top:calc(1.1rem + 8px)}
    }
    .topic-search {display:block;position:relative;flex:1 1 0;min-width:0}
    .topic-search input[type=search] {padding:7px 2.25rem 7px .65rem;min-height:42px;height:100%}
    .topic-search::after {content:"";position:absolute;right:.55rem;top:50%;transform:translateY(-50%);width:1.35rem;height:1.35rem;image-rendering:pixelated;pointer-events:none;background:center/contain no-repeat url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%2016%22%20shape-rendering%3D%22crispEdges%22%3E%3Cpath%20fill%3D%22%23623714%22%20d%3D%22M4%200h1v1h-1zM5%200h1v1h-1zM6%200h1v1h-1zM7%200h1v1h-1zM8%200h1v1h-1zM9%200h1v1h-1zM2%201h1v1h-1zM3%201h1v1h-1zM10%201h1v1h-1zM11%201h1v1h-1zM1%202h1v1h-1zM12%202h1v1h-1zM1%203h1v1h-1zM12%203h1v1h-1zM0%204h1v1h-1zM13%204h1v1h-1zM0%205h1v1h-1zM13%205h1v1h-1zM0%206h1v1h-1zM13%206h1v1h-1zM0%207h1v1h-1zM13%207h1v1h-1zM0%208h1v1h-1zM13%208h1v1h-1zM1%209h1v1h-1zM12%209h1v1h-1zM1%2010h1v1h-1zM11%2010h1v1h-1zM12%2010h1v1h-1zM2%2011h1v1h-1zM3%2011h1v1h-1zM10%2011h1v1h-1zM11%2011h1v1h-1zM13%2011h1v1h-1zM4%2012h1v1h-1zM5%2012h1v1h-1zM6%2012h1v1h-1zM7%2012h1v1h-1zM8%2012h1v1h-1zM9%2012h1v1h-1zM11%2012h1v1h-1zM14%2012h1v1h-1zM12%2013h1v1h-1zM15%2013h1v1h-1zM13%2014h1v1h-1zM15%2014h1v1h-1zM14%2015h1v1h-1zM15%2015h1v1h-1z%22%2F%3E%3Cpath%20fill%3D%22%23efb329%22%20d%3D%22M4%202h1v1h-1zM5%202h1v1h-1zM6%202h1v1h-1zM7%202h1v1h-1zM8%202h1v1h-1zM9%202h1v1h-1zM3%203h1v1h-1zM10%203h1v1h-1zM2%204h1v1h-1zM11%204h1v1h-1zM2%205h1v1h-1zM11%205h1v1h-1zM2%206h1v1h-1zM11%206h1v1h-1zM2%207h1v1h-1zM11%207h1v1h-1zM2%208h1v1h-1zM11%208h1v1h-1zM3%209h1v1h-1zM10%209h1v1h-1zM4%2010h1v1h-1zM5%2010h1v1h-1zM6%2010h1v1h-1zM7%2010h1v1h-1zM8%2010h1v1h-1zM9%2010h1v1h-1zM12%2011h1v1h-1zM13%2012h1v1h-1zM14%2013h1v1h-1zM14%2014h1v1h-1z%22%2F%3E%3Cpath%20fill%3D%22%23b96b12%22%20d%3D%22M10%202h1v1h-1zM11%202h1v1h-1zM11%203h1v1h-1zM12%204h1v1h-1zM12%205h1v1h-1zM12%206h1v1h-1zM12%207h1v1h-1zM1%208h1v1h-1zM12%208h1v1h-1zM2%209h1v1h-1zM11%209h1v1h-1zM2%2010h1v1h-1zM3%2010h1v1h-1zM10%2010h1v1h-1zM4%2011h1v1h-1zM5%2011h1v1h-1zM6%2011h1v1h-1zM7%2011h1v1h-1zM8%2011h1v1h-1zM9%2011h1v1h-1z%22%2F%3E%3Cpath%20fill%3D%22%23ffe575%22%20d%3D%22M4%201h1v1h-1zM5%201h1v1h-1zM6%201h1v1h-1zM7%201h1v1h-1zM8%201h1v1h-1zM9%201h1v1h-1zM2%202h1v1h-1zM3%202h1v1h-1zM2%203h1v1h-1zM1%204h1v1h-1zM1%205h1v1h-1zM1%206h1v1h-1zM1%207h1v1h-1zM12%2012h1v1h-1zM13%2013h1v1h-1z%22%2F%3E%3Cpath%20fill%3D%22%23fffbed%22%20d%3D%22M4%203h1v1h-1zM9%203h1v1h-1zM3%204h1v1h-1zM10%204h1v1h-1zM5%205h1v1h-1zM6%205h1v1h-1zM5%206h1v1h-1zM3%208h1v1h-1zM10%208h1v1h-1zM4%209h1v1h-1zM9%209h1v1h-1z%22%2F%3E%3C%2Fsvg%3E")}
    .topic-tools select {flex:0 1 auto}
    @media(max-width:55.99rem){
      .category-break {display:none}
      .wiki-category-page-left .wiki-category-identity {
        box-sizing:border-box;width:84%;margin:0 0 0 10%;padding:0;
        grid-template-columns:18% minmax(0,1fr);gap:2%;
        height:clamp(3.3rem,15.5vw,5rem);transform:translateY(clamp(7px,2.6vw,13px));
      }
      .wiki-category-identity .wiki-category-title strong {font-size:clamp(.85rem,4.25vw,1.5rem);line-height:1.1;margin:0;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .wiki-category-identity .wiki-category-title > span {font-size:clamp(.6rem,2.85vw,.85rem);line-height:1.1;margin-top:2px;text-wrap:pretty}
      .wiki-category-page-right .wiki-category-menu-heading {position:relative;top:-.45rem;justify-self:center;width:fit-content;max-width:94%;align-self:start}
      .wiki-category-menu-heading small {display:block;line-height:1.2;letter-spacing:.05em}
      .wiki-category-menu-heading h2 {margin:.25rem 0 0;font-size:clamp(1.35rem,6.5vw,1.65rem);line-height:1}
      .topic-search input[type=search] {padding-left:.5rem;padding-right:2rem}
      .topic-search::after {width:1.15rem;height:1.15rem;right:.45rem}
      .wiki-category-menu .topic-tools select {width:clamp(4.8rem,24vw,7rem);font-size:clamp(12px,3.85vw,14px)}
    }
    .wiki-order{display:flex;align-items:center;gap:6px;min-width:0}
    .wiki-order :is(select,button){font:inherit;font-size:14px;min-height:34px;padding:4px 7px;border:1px solid #947953;border-radius:6px;color:#472d19;background:#efe4bf;cursor:pointer}
    .wiki-order select{flex:1;min-width:0;text-overflow:ellipsis}
    .wiki-order button{color:#fff4da;background:#60366e;white-space:nowrap}
    .wiki-order select:disabled{opacity:1;cursor:default}
    .topic-tools {display:flex;gap:6px;min-width:0}
    .topic-tools select {min-width:0;max-width:43%;font:inherit;font-size:14px;color:#472d19;background:#efe4bf;border:1px solid #947953;border-radius:6px}
    .book-extra {clear:both;break-inside:avoid;padding-top:.8em;color:#472d19}
    .book-extra a {color:#612d74;text-decoration:underline;text-underline-offset:3px}
    .book-recipe {display:flex;align-items:center;gap:5%;margin-top:.6em;--cell:min(17%,54px)}
    .book-grid {display:grid;grid-template-columns:repeat(3,1fr);width:min(56%,162px)}
    .book-recipe .book-slot {display:grid;place-items:center;aspect-ratio:1;background:#beab7e55;border:1px solid #897549;box-sizing:border-box}
    .book-slot img {width:80%;height:80%;object-fit:contain;image-rendering:pixelated}
    .book-recipe>.book-slot {width:var(--cell)}
    .wiki-category-reading .reading-leaf {
      height:100%;min-width:0;overflow:hidden;column-count:1;column-fill:auto;column-gap:24px;
      line-height:1.5;scroll-behavior:auto;
    }
    .wiki-category-reading .reading-leaf .wiki-entry {
      display:block;min-height:0;height:auto;max-height:none;overflow:visible;
    }
    .reading-leaf .wiki-entry-heading {margin-bottom:1rem;break-inside:avoid}
    .reading-leaf .wiki-entry > :is(.article-image-box,.mob-image-box,.enchant-image-box) {
      float:left;width:27%;margin:0 1rem .6rem 0;break-inside:avoid;
    }
    .reading-leaf .wiki-entry > .crafting-table {break-inside:avoid;margin:0 auto .75rem}
    .reading-leaf .wiki-entry > :is(.article-copy,.recipe-copy,.mob-copy,.enchant-copy) {
      display:block;max-height:none;height:auto;overflow:visible;width:auto;padding:0;
    }
    .reading-leaf .wiki-entry-continuation {display:none}
    .reading-leaf :is(.article-chips,.wiki-entry-admin-actions,.mob-drop) {clear:both;break-inside:avoid}
    .reading-leaf .wiki-entry {break-inside:auto}
    .reading-leaf .wiki-entry-heading {display:block;width:100%;float:none}
    .reading-leaf .wiki-entry-heading h2 {margin-bottom:0}
    @media(min-width:56rem){
      .reading-leaf .wiki-entry > :is(.article-image-box,.mob-image-box,.enchant-image-box){width:28%;margin-right:20px}
    }
    .reading-leaf .reading-aside {
      clear:both;padding-top:.75rem;break-inside:avoid; -webkit-column-break-inside:avoid;
    }
    .wiki-category-reading .reading-aside :is(p,em) {
      color:#53381f!important;text-shadow:none;margin:0;line-height:1.5;
    }
    .reading-aside p + p {padding-top:.6rem}
    .wiki-category-reading .reading-aside strong {
      display:block;width:fit-content;max-width:100%;padding:.28rem .55rem;
      margin:0 0 .45rem;background:#623675;color:#fff!important;border-radius:.28rem;
      font-size:.9em;line-height:1.4;break-after:avoid;
    }
    .reading-leaf .article-image-box img[src^="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQ"], .reading-leaf .article-image-box img[src*="PrismarineJS/minecraft-assets/"] {
      width:clamp(3.5rem,16vw,5rem);height:auto;aspect-ratio:1;object-fit:contain;image-rendering:pixelated;
    }
    .reading-controls[hidden]{display:none}
    .reading-signature {grid-row:3;border-top:1px solid #79573766;padding:.55rem 0 .25rem;text-align:left;font-size:.9em}
    .reading-controls:not([hidden]) {display:flex;align-items:center;justify-content:space-between;gap:.3rem;padding:.35rem 0;flex-wrap:wrap;font-size:.85em}
    .reading-controls button {font:inherit;color:inherit;background:#78502113;border:1px solid #78502166;border-radius:5px;padding:.35em .55em;cursor:pointer}
    .reading-controls button:disabled {visibility:hidden}
    @media(max-width:55.99rem){
      .wiki-category-book {grid-template-rows:auto auto}
      .wiki-category-book .wiki-category-page-left {grid-template-rows:auto clamp(24rem,63svh,38rem)}
      .reading-leaf .wiki-entry > :is(.article-image-box,.mob-image-box,.enchant-image-box){float:none;width:100%;margin:0 auto .5rem;min-height:0;max-height:7rem}
      .reading-leaf .wiki-entry img {max-height:7rem}
    }`;
  document.head.append(readingStyle);

  function bindReading() {
    readingObserver?.disconnect();
    const area = root.querySelector('.wiki-category-reading');
    if (!area) return;
    const leaf = area.querySelector('.reading-leaf');
    const signature = area.querySelector('.reading-signature');
    const controls = area.querySelector('.reading-controls');
    const [back,next] = controls.querySelectorAll('button');
    let index = 0, total = 1;
    function showPage() {
      index = Math.max(0,Math.min(index,total-1));
      leaf.scrollLeft = index * (leaf.clientWidth + 24);
      back.disabled = index === 0;
      next.disabled = index === total-1;
      signature.style.visibility = next.disabled ? 'visible' : 'hidden';
      controls.querySelector('span').textContent = (index+1) + ' / ' + total;
    }
    function measure() {
      if (!area.isConnected || !leaf.clientWidth) return;
      controls.hidden = true;
      controls.hidden = leaf.scrollWidth <= leaf.clientWidth + 1;
      total = Math.max(1,Math.round((leaf.scrollWidth+24)/(leaf.clientWidth+24)));
      showPage();
    }
    back.onclick = () => { index--; showPage(); if (back.disabled) next.focus({preventScroll:true}); };
    next.onclick = () => { index++; showPage(); if (next.disabled) back.focus({preventScroll:true}); };
    if ('ResizeObserver' in window) {
      readingObserver = new ResizeObserver(measure);
      readingObserver.observe(area);
    }
    leaf.addEventListener('load',measure,true);
    document.fonts?.ready.then(measure);
    measure();
  }

  function bindBookScale() {
    bookResizeObserver?.disconnect();
    const frame = root.querySelector('.wiki-category-book-frame');
    if (!frame) return;

    if ('ResizeObserver' in window) {
      bookResizeObserver = new ResizeObserver(syncBookScale);
      bookResizeObserver.observe(frame);
    }
    syncBookScale();
  }

  function articleHeading(value) {
    return typeof value==='string' ? value.replace(/\p{L}/u,letter=>letter.toLocaleUpperCase('pt-BR')) : value;
  }

  function render() {
    for(const entry of entries){
      if(entry.nome) entry.nome=articleHeading(entry.nome);
      if(entry.titulo) entry.titulo=articleHeading(entry.titulo);
    }
    if (!entries.length) {
      root.innerHTML = '<div class="wiki-empty-panel"><span>📚</span><p>Nenhum conteúdo cadastrado nesta área ainda.</p></div>';
      return;
    }
    const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    const hashEntry = entries.find(item => String(item.id) === hashId || slugify(item.nome || item.titulo) === hashId || (item.nomeComSigla && slugify(item.nomeComSigla) === hashId) || (item.nomeAnterior && slugify(item.nomeAnterior) === hashId));
    const menuRows = window.EtherHud ? window.EtherHud.menu(entries) : entries;
    const sortedEntries = menuRows.slice().sort((first, second) => {
      if(grouped){const diff=compareIndex(sectionOf(first),sectionOf(second));if(diff)return diff;
        if(type==="encantamentos" && first.ordem && second.ordem)return first.ordem-second.ordem;}
      const firstLabel = first.nome || first.titulo || 'Conteúdo';
      const secondLabel = second.nome || second.titulo || 'Conteúdo';
      return String(firstLabel).localeCompare(String(secondLabel), 'pt-BR', { sensitivity: 'base', numeric: true });
    });
    const activeEntry = entries.find(item => String(item.id) === String(activeEntryId)) || hashEntry || menuRows.find(row=>slugify(row.titulo || row.nome || "")===hashId && hashId) || sortedEntries[0];
    activeEntryId = activeEntry.id;
    root.innerHTML = `<div class="wiki-category-book-frame"><article class="wiki-category-book">
      <section class="wiki-category-page wiki-category-page-left" aria-label="Conteúdo de ${escapeHtml(categoryMeta.title)}">
        <header class="wiki-category-identity">
          <span class="wiki-category-icon" aria-hidden="true">${categoryMeta.iconImage ? `<img src="${getSitePrefix()}${escapeHtml(categoryMeta.iconImage)}" alt="">` : escapeHtml(categoryMeta.icon)}</span>
          <span class="wiki-category-title">${categoryMeta.eyebrow ? `<small>${escapeHtml(categoryMeta.eyebrow)}</small>` : ''}<strong>${escapeHtml(categoryMeta.title)}</strong><span>${(categoryMeta.descriptionLines || [categoryMeta.description]).map(line => escapeHtml(line)).join(' <br class="category-break">')}</span></span>
        </header>
        <div class="wiki-category-reading"><div class="reading-leaf">${renderEntry(activeEntry)}${authorNote(activeEntry)}</div>
          <nav class="reading-controls" aria-label="Páginas do artigo" hidden><button type="button">← Voltar</button><span aria-live="polite"></span><button type="button">Continuar lendo →</button></nav>
          <div class="reading-signature">Por ${escapeHtml(narrators[topicFor(activeEntry)][0])}</div></div>
      </section>
      <aside class="wiki-category-page wiki-category-page-right">
        <header class="wiki-category-menu-heading"><small>Índice da categoria</small><h2>Menu</h2></header>
        <nav class="wiki-category-menu" style="grid-template-rows:auto auto minmax(0,1fr) auto;row-gap:.45rem" aria-label="Conteúdos de ${escapeHtml(categoryMeta.title)}">
          <div class="topic-tools"><label class="topic-search"><input type="search" aria-label="Pesquisar neste livro" placeholder="Pesquisar neste livro…" style="display:block;box-sizing:border-box;width:100%;min-width:0;font:inherit;font-size:16px;color:#472d19;background:#fff6d880;border:1px solid #947953;border-radius:6px"></label><select aria-label="Filtrar por assunto"><option value="">Assuntos</option></select></div>
          <div class="wiki-order"><select aria-label="Ir para o tipo de artigo" data-section></select><button type="button" data-order aria-pressed="${grouped}" title="Alternar entre tipos e ordem alfabética">${grouped?'Ver A–Z':'Por tipo'}</button></div>
          <div data-results style="display:contents"></div>
        </nav>
      </aside>
    </article></div>`;
    startGems();
    window.EtherHud?.start(root,activeEntry,menuQuery,foldSearch);
    updateSearchHint();
    const field = root.querySelector('input[type=search]');
    root.querySelectorAll('[data-related]').forEach(link=>link.onclick=event=>{
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      activeEntryId=link.dataset.related;
      menuPageIndex=null;
      selectedTopic=menuQuery='';
      history.replaceState(null,'',link.hash);
      render();
      const heading=root.querySelector('.wiki-entry-heading h2');
      if (heading) {heading.tabIndex=-1;heading.focus({preventScroll:true});}
    });
    const section=root.querySelector('[data-section]');
    root.querySelector('[data-order]').onclick=()=>{grouped=!grouped;menuPageIndex=null;render()};
    const picker=root.querySelector('.topic-tools select');
    const catalog=[...new Set(entries.flatMap(topics))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
    picker.hidden=!catalog.length;
    for (const tag of catalog) picker.add(new Option(tag,tag));
    picker.value=selectedTopic;
    function chooseTopic(tag) {
      selectedTopic=picker.value=tag;
      field.value=menuQuery='';
      menuPageIndex=tag?0:null;
      refreshMenu();
    }
    picker.onchange=()=>chooseTopic(picker.value);
    root.querySelectorAll('[data-topic]').forEach(button=>button.onclick=()=>{
      chooseTopic(selectedTopic===button.dataset.topic?'':button.dataset.topic);
      if (root.querySelector('.topic-tools').getBoundingClientRect().top>innerHeight-130)
        picker.scrollIntoView({block:'center'});
    });
    field.value = menuQuery;
    field.oninput = () => {
      selectedTopic=picker.value='';
      menuQuery = field.value;
      menuPageIndex = menuQuery.trim() ? 0 : null;
      refreshMenu();
    };
    function refreshMenu() {
      root.querySelectorAll('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.topic===selectedTopic)));
      const words = foldSearch(menuQuery).split(/\s+/).filter(w=>!['de','do','da','dos','das','no','na','em','e'].includes(w));
      const matches = sortedEntries.filter(row=>{
        const labels=topics(row);
        if(selectedTopic) return labels.includes(selectedTopic);
        const terms = foldSearch(searchTerms(row)+' '+sectionOf(row)+' '+labels.join(' '));
        return words.every(w=>terms.includes(w));
      });
      const pages=indexPages(matches);
      const totalMenuPages=menuPageCount=Math.max(1,pages.length);
      if(menuPageIndex===null)menuPageIndex=pages.findIndex(page=>page.items.some(row=>String(row.id)===String(activeEntryId)));
      menuPageIndex=Math.max(0,Math.min(menuPageIndex,totalMenuPages-1));
      const current=pages[menuPageIndex];
      section.replaceChildren();
      const groups=new Map();
      pages.forEach(({group},i)=>{if(!groups.has(group))groups.set(group,i)});
      for(const [name,index] of groups)section.add(new Option(name,String(index)));
      if(!current)section.add(new Option('Sem resultados','0'));
      section.disabled=groups.size<2;
      section.value=String(groups.get(current?.group)??0);
      section.onchange=()=>{menuPageIndex=Number(section.value);refreshMenu()};
      const menuPageEntries=current?.items||[];
      const menuItems = menuPageEntries.map(item => {
        const label = item.nome || item.titulo || 'Conteúdo';
        const slug = slugify(label);
        const isActive = String(item.id) === String(activeEntryId);
        return `<li><a href="#${escapeHtml(slug)}" title="${escapeHtml(label)}" class="wiki-category-menu-link${isActive ? ' is-active' : ''}" data-entry-select="${escapeHtml(item.id)}"${isActive ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a></li>`;
      }).join('');
      const menuPagination = totalMenuPages > 1 ? `<div class="wiki-category-menu-pagination" aria-label="Paginação do índice">
        <button type="button" data-menu-page="previous" aria-label="Página anterior"${menuPageIndex === 0 ? ' disabled' : ''}>‹</button>
        <span>Página ${menuPageIndex + 1} de ${totalMenuPages}</span>
        <button type="button" data-menu-page="next" aria-label="Próxima página"${menuPageIndex === totalMenuPages - 1 ? ' disabled' : ''}>›</button>
      </div>` : '';
  
      root.querySelector('[data-results]').innerHTML = `
            <ol style="overflow-x:hidden;overflow-y:auto;min-height:0" data-menu-page-number="${menuPageIndex + 1}">${menuItems || '<li role="status">Nenhum artigo encontrado.</li>'}</ol>
            ${menuPagination}
      `;
      root.querySelectorAll('[data-entry-select]').forEach(link => link.addEventListener('click', event => {
        event.preventDefault();
        activeEntryId = link.dataset.entrySelect;
        const selected = menuRows.find(item => String(item.id) === String(activeEntryId));
        history.replaceState(null, '', `#${slugify(selected?.nome || selected?.titulo || activeEntryId)}`);
        render();
        const heading=root.querySelector('.wiki-entry-heading');
        if(heading && heading.getBoundingClientRect().top<0) heading.scrollIntoView({block:'center'});
      }));
      root.querySelectorAll('[data-menu-page]').forEach(button => button.addEventListener('click', () => {
        turnMenuPage(button.dataset.menuPage);
      }));
    }
    refreshMenu();


    bindBookScale();
    bindReading();
  }

  async function syncAdminState() {
    try {
      const storage = await ensureWikiStorage();
      const api = await storage.ready;
      firestoreRole = await api.currentRole();
    } catch (error) {
      firestoreRole = String(window.EtherCraftAuth?.currentUser?.role || 'guest').trim().toLowerCase();
    }
    toolbar?.classList.toggle('is-visible', isAdmin());
    render();
  }

  async function deleteEntry(id) {
    if (!isAdmin()) return;
    const entry = entries.find(item => item.id === id);
    const label = entry?.nome || entry?.titulo || id;
    if (!window.confirm(`Excluir “${label}” da Wiki? Esta alteração será publicada para todos.`)) return;
    try {
      const storage = await ensureWikiStorage();
      await storage.deleteEntry(type, id);
      entries = entries.filter(item => item.id !== id);
      if (String(activeEntryId) === String(id)) {
        activeEntryId = entries[0]?.id || null;
        menuPageIndex = null;
      }
      render();
      showWikiNotice(`“${label}” foi excluído da Wiki.`, 'success');
    } catch (error) {
      console.error('EtherCraft Wiki: falha ao excluir.', error);
      showWikiNotice(friendlyAdminError(error), 'error');
    }
  }

  function fieldsFor(entry = {}) {
    if (type === 'receitas') {
      const grid = entry.grade || Array(9).fill('');
      const ingredients = entry.ingredientes || {};
      const slotNames = grid.map(key => key ? (ingredients[key]?.nome || key) : '');
      const slotIcons = grid.map(key => key ? (ingredients[key]?.icone || '') : '');
      return `<label>Título<input name="titulo" required value="${escapeHtml(entry.titulo || '')}"></label><label>Descrição<textarea name="descricao" required>${escapeHtml(entry.descricao || '')}</textarea></label><label>Nome do resultado<input name="resultadoNome" required value="${escapeHtml(entry.resultado?.nome || '')}"></label>${imageField('Imagem do resultado', 'resultadoIcone', entry.resultado?.icone || '')}<fieldset><legend>Grade 3x3</legend><div class="wiki-editor-grid">${slotNames.map((name, i) => `<div class="editor-slot-pair"><label>Slot ${i + 1} — item<input name="slot${i}" value="${escapeHtml(name)}"></label>${imageField('Imagem', `slotIcon${i}`, slotIcons[i])}</div>`).join('')}</div></fieldset>`;
    }
    if (type === 'mobs') return `<label>Nome do mob<input name="nome" required value="${escapeHtml(entry.nome || '')}"></label>${imageField('Imagem do mob', 'imagem', entry.imagem || '')}<label>Descrição<textarea name="descricao" required>${escapeHtml(entry.descricao || '')}</textarea></label><label>Nome do drop<input name="dropNome" value="${escapeHtml(entry.drop?.nome || '')}"></label>${imageField('Ícone do drop', 'dropIcone', entry.drop?.icone || '')}`;
    if (type === 'encantamentos') {
      const mats = Array.isArray(entry.materiais) ? entry.materiais : [];
      return `<label>Nome do encantamento<input name="nome" required value="${escapeHtml(entry.nome || '')}"></label>${imageField('Imagem/ícone principal', 'imagem', entry.imagem || '')}<label>Descrição<textarea name="descricao" required>${escapeHtml(entry.descricao || '')}</textarea></label><label>Equipamentos compatíveis — separados por vírgula<input name="materiais" value="${escapeHtml(mats.map(item => item.nome).join(', '))}"></label>${imageCollectionField('Ícones dos equipamentos — mesma ordem', 'materiaisIcones', mats.map(item => item.icone || '').join(', '))}`;
    }
    return `<label>Título<input name="titulo" required value="${escapeHtml(entry.titulo || '')}"></label><label>Subtítulo/categoria<input name="subtitulo" value="${escapeHtml(entry.subtitulo || '')}"></label>${imageField('Imagem', 'imagem', entry.imagem || '')}<label>Descrição<textarea name="descricao" required>${escapeHtml(entry.descricao || '')}</textarea></label><label>Destaques — separados por vírgula<input name="destaques" value="${escapeHtml((entry.destaques || []).join(', '))}"></label>`;
  }

  function openEditor(id = null) {
    if (!isAdmin() || !editor || !editorFields) return;
    editingId = id;
    const entry = id ? entries.find(item => item.id === id) : {};
    if (id && !entry) {
      showWikiNotice('Este conteúdo não foi encontrado. Recarregue a página e tente novamente.', 'error');
      return;
    }
    editorTitle.textContent = id ? `Editar ${typeLabel}` : `Adicionar ${typeLabel}`;
    editorFields.innerHTML = fieldsFor(entry) + authorFields(entry);
    if (type === 'mitologia') {
      const groups = ["Primordiais","Deuses da Natureza","Deuses da Humanidade","Campeões Divinos","Valquírias","Povos Originários","Crônicas e Lendas","Cultos e Santuários","Relíquias Divinas"];
      const label = document.createElement('label');
      label.textContent = 'Divisão de Mitologia';
      const select = document.createElement('select');
      select.name = 'grupo';
      select.required = true;
      select.add(new Option('Selecione uma divisão', ''));
      if (entry?.grupo && !groups.includes(entry.grupo)) groups.push(entry.grupo);
      for (const group of groups) select.add(new Option(group, group));
      select.value = entry?.grupo || '';
      label.append(select);
      editorFields.append(label);
    }
    pendingUploads = 0;
    savingEntry = false;
    bindUploadFields();
    updateSaveButton();
    editor.setAttribute('role', 'dialog');
    editor.setAttribute('aria-modal', 'true');
    editor.setAttribute('aria-labelledby', 'wiki-editor-title');
    editor.hidden = false;
    document.body.classList.add('wiki-editor-open');
    editorFields.querySelector('input, textarea')?.focus();
  }

  function closeEditor() {
    if (savingEntry || pendingUploads > 0) return;
    if (editor) editor.hidden = true;
    if (editorFields) editorFields.innerHTML = '';
    document.body.classList.remove('wiki-editor-open');
    editingId = null;
  }
  function slugify(value) { return String(value || 'item').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function formValue(formData, name) { return String(formData.get(name) || '').trim(); }

  function formToEntry(formData) {
    if (type === 'receitas') {
      const title = formValue(formData, 'titulo'); const grade = []; const ingredients = {};
      for (let i = 0; i < 9; i += 1) {
        const name = formValue(formData, `slot${i}`); const icon = formValue(formData, `slotIcon${i}`);
        if (!name) { grade.push(null); continue; }
        const key = `${slugify(name)}-${i}`; grade.push(key); ingredients[key] = { nome: name, icone: icon };
      }
      return { id: editingId || `${slugify(title)}-${Date.now()}`, titulo: title, descricao: formValue(formData, 'descricao'), resultado: { nome: formValue(formData, 'resultadoNome'), icone: formValue(formData, 'resultadoIcone') }, grade, ingredientes: ingredients };
    }
    if (type === 'mobs') {
      const name = formValue(formData, 'nome');
      return { id: editingId || `${slugify(name)}-${Date.now()}`, nome: name, imagem: formValue(formData, 'imagem'), descricao: formValue(formData, 'descricao'), drop: { nome: formValue(formData, 'dropNome'), icone: formValue(formData, 'dropIcone') }, tags: [] };
    }
    if (type === 'encantamentos') {
      const name = formValue(formData, 'nome');
      const names = formValue(formData, 'materiais').split(',').map(item => item.trim()).filter(Boolean);
      const icons = formValue(formData, 'materiaisIcones').split(',').map(item => item.trim());
      return { id: editingId || `${slugify(name)}-${Date.now()}`, nome: name, imagem: formValue(formData, 'imagem'), descricao: formValue(formData, 'descricao'), materiais: names.map((material, index) => ({ nome: material, icone: icons[index] || '', fallback: '◆' })) };
    }
    const title = formValue(formData, 'titulo');
    return { id: editingId || `${slugify(title)}-${Date.now()}`, titulo: title, subtitulo: formValue(formData, 'subtitulo'), imagem: formValue(formData, 'imagem'), descricao: formValue(formData, 'descricao'), destaques: formValue(formData, 'destaques').split(',').map(item => item.trim()).filter(Boolean) };
  }

  async function persistEntry(entry) {
    const storage = await ensureWikiStorage();
    await storage.saveEntry(type, entry);
    const index = entries.findIndex(item => item.id === entry.id);
    if (index >= 0) entries[index] = entry; else entries.unshift(entry);
    activeEntryId = entry.id;
    menuPageIndex = null;
    render();
  }

  addButton?.addEventListener('click', () => openEditor());
  editorCancel?.addEventListener('click', closeEditor);
  editorForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!isAdmin()) return;
    if (pendingUploads > 0) {
      showWikiNotice('Aguarde o envio das imagens terminar antes de salvar.', 'error');
      return;
    }
    savingEntry = true;
    updateSaveButton();
    try {
      const data = new FormData(editorForm);
      const entry = formToEntry(data);
      if (type === 'mitologia') entry.grupo = formValue(data, 'grupo');
      for (const field of ['tema', 'conselho', 'notaMargem']) entry[field] = formValue(data, field);
      await persistEntry(entry);
      const label = entry.nome || entry.titulo || 'Conteúdo';
      savingEntry = false;
      closeEditor();
      showWikiNotice(`“${label}” foi publicado na Wiki.`, 'success');
    } catch (error) {
      console.error('EtherCraft Wiki: falha ao publicar.', error);
      showWikiNotice(friendlyAdminError(error), 'error');
    } finally {
      savingEntry = false;
      updateSaveButton();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && editor && !editor.hidden) closeEditor();
  });

  window.addEventListener('ethercraft:auth-changed', syncAdminState);
  window.addEventListener('resize', syncBookScale, { passive: true });
  function updateSearchHint() {
    const search = root.querySelector('.topic-search input');
    if (search) search.placeholder = desktopBookMedia.matches ? 'Pesquisar neste livro…' : 'Pesquisar';
  }
  desktopBookMedia.addEventListener?.('change', updateSearchHint);
  desktopBookMedia.addEventListener?.('change', syncBookScale);
  window.EtherCraftWiki = { refreshAdmin: syncAdminState, reload: loadEntries };
  loadEntries().then(syncAdminState);
})();
