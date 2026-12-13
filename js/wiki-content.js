(() => {
  function mergeGuides(type, saved, guides) {
    const keep = saved.filter(e => {
      if (type === 'dimensoes') {
        if (/aether/i.test([e.id,e.titulo,e.nome].join(' '))) return false;
        if (guides.some(g=>g.id===e.id) && /^Área (dedicada|destinada)/i.test(e.descricao || '')) return false;
      }
      return !(e.id === 'mecanicas-gerais' && e.descricao?.startsWith('Área para documentar'));
    });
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
  let menuPageIndex = null;

  const BOOK_WIDTH = 1412;
  const BOOK_HEIGHT = 833;
  const MENU_ITEMS_PER_PAGE = 8;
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
    dimensoes: 'dimensão', economia: 'conteúdo', mecanicas: 'mecânica'
  }[type] || 'conteúdo';

  const categoryMeta = {
    mecanicas: { icon: '🧬', iconImage: 'assets/images/wiki/category-icons/mecanicas.png', title: 'MECÂNICAS', eyebrow: '', descriptionLines: ['Ofícios, descobertas e segredos', 'do reino de EtherCraft.'] },
    receitas: { icon: '🛠️', iconImage: 'assets/images/wiki/category-icons/receitas.png', title: 'RECEITAS', eyebrow: '', descriptionLines: ['Receitas especiais, materiais e formas', 'de criação de itens.'] },
    mobs: { icon: '🐲', iconImage: 'assets/images/wiki/category-icons/bestiario.png', title: 'BESTIÁRIO', eyebrow: '', descriptionLines: ['Criaturas, chefes, características e recompensas', 'encontradas pelo mundo.'] },
    dimensoes: { icon: '🌌', iconImage: 'assets/images/wiki/category-icons/dimensoes.png', title: 'Dimensões', eyebrow: '', descriptionLines: ['Mundos especiais, portais, perigos', 'e recursos exclusivos.'] },
    encantamentos: { icon: '✨', iconImage: 'assets/images/wiki/category-icons/encantamentos.png', title: 'Encantamentos', eyebrow: '', descriptionLines: ['Efeitos especiais e os equipamentos', 'em que podem ser aplicados.'] },
    economia: { icon: '💰', iconImage: 'assets/images/wiki/category-icons/economia.png', title: 'Economia', eyebrow: '', descriptionLines: ['Comércio, recompensas, moedas e circulação de recursos.'] }
  }[type] || { icon: '📖', title: 'Wiki', eyebrow: 'Categoria', description: 'Conteúdo oficial do EtherCraft.' };

  function getSitePrefix() {
    const path = window.location.pathname;
    if (path.includes('/pages/wiki/')) return '../../';
    if (path.includes('/pages/')) return '../';
    return './';
  }

  function turnMenuPage(direction) {
    const targetPage = menuPageIndex + (direction === 'next' ? 1 : -1);
    if (targetPage < 0 || targetPage * MENU_ITEMS_PER_PAGE >= entries.length) return;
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
    try {
      const storage = await ensureWikiStorage();
      entries = await storage.loadEntries(type, dataUrl);
      if (!entries.length) entries = await loadJsonFallback();
      else if (['mecanicas','dimensoes'].includes(type)) {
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

  function adminEditButton(id) {
    if (!isAdmin()) return '';
    return `<div class="wiki-entry-admin-actions"><button class="wiki-entry-edit" type="button" data-edit-id="${escapeHtml(id)}">✏️ Editar</button><button class="wiki-entry-delete" type="button" data-delete-id="${escapeHtml(id)}">🗑️ Excluir</button></div>`;
  }

  function renderRecipe(entry) {
    const ingredients = entry.ingredientes || {};
    const slots = Array.from({ length: 9 }, (_, index) => {
      const key = entry.grade?.[index];
      const item = key ? ingredients[key] : null;
      return `<div class="crafting-slot" title="${escapeHtml(item?.nome || 'Slot vazio')}">${item ? imageOrFallback(item.icone, item.nome, { className: 'crafting-empty', text: '◆' }) : '<span class="crafting-empty">·</span>'}</div>`;
    }).join('');
    const result = entry.resultado || {};
    return `<article class="wiki-entry recipe-entry" data-entry-id="${escapeHtml(entry.id)}">
      <header class="wiki-entry-heading"><p class="article-kicker">Receita especial</p><h2>${escapeHtml(entry.titulo)}</h2></header>
      <div class="crafting-table" aria-label="Receita de ${escapeHtml(entry.titulo)}"><div class="crafting-title">Crafting</div><div class="crafting-layout"><div class="crafting-grid">${slots}</div><div class="crafting-arrow" aria-hidden="true">➜</div><div class="crafting-result" title="${escapeHtml(result.nome || 'Resultado')}">${imageOrFallback(result.icone, result.nome || 'Resultado', { className: 'crafting-empty', text: '★' })}</div></div></div>
      <div class="recipe-copy"><p>${escapeHtml(entry.descricao)}</p><p class="recipe-result-name">Resultado: ${escapeHtml(result.nome || 'Item')}</p>${adminEditButton(entry.id)}</div>
      <div class="wiki-entry-continuation" aria-hidden="true"></div>
    </article>`;
  }

  function renderMob(entry) {
    const drop = entry.drop || {};
    return `<article class="wiki-entry bestiary-entry" data-entry-id="${escapeHtml(entry.id)}">
      <header class="wiki-entry-heading"><p class="article-kicker">Criatura</p><h2>${escapeHtml(entry.nome)}</h2></header>
      <div class="mob-image-box">${imageOrFallback(entry.imagem, entry.nome, { className: 'mob-placeholder', text: '🐲' })}</div>
      <div class="mob-copy"><p>${escapeHtml(entry.descricao)}</p><div class="mob-drop"><span class="mob-drop-icon">${imageOrFallback(drop.icone, drop.nome || 'Drop', { className: 'crafting-empty', text: '◆' })}</span><span>${escapeHtml(drop.nome || 'Sem drop cadastrado')}</span></div>${adminEditButton(entry.id)}</div>
      <div class="wiki-entry-continuation" aria-hidden="true"></div>
    </article>`;
  }

  function renderEnchantment(entry) {
    const materials = Array.isArray(entry.materiais) ? entry.materiais : [];
    const materialIcons = materials.map(material => `<span class="enchant-material" title="${escapeHtml(material.nome || 'Equipamento')}">${imageOrFallback(material.icone, material.nome || 'Equipamento', { className: 'enchant-material-fallback', text: material.fallback || '◆' })}<span class="sr-only">${escapeHtml(material.nome || 'Equipamento')}</span></span>`).join('');
    return `<article class="wiki-entry enchant-entry" data-entry-id="${escapeHtml(entry.id)}"><header class="wiki-entry-heading"><p class="article-kicker">Encantamento</p><h2>${escapeHtml(entry.nome)}</h2></header><div class="enchant-image-box">${imageOrFallback(entry.imagem, entry.nome, { className: 'enchant-placeholder', text: '✨' })}</div><div class="enchant-copy"><p>${escapeHtml(entry.descricao)}</p><div class="enchant-materials">${materialIcons || '<span class="enchant-no-materials">Compatibilidade ainda não cadastrada.</span>'}</div>${adminEditButton(entry.id)}</div><div class="wiki-entry-continuation" aria-hidden="true"></div></article>`;
  }

  // Texturas de itens do Minecraft disponíveis via PrismarineJS/minecraft-assets.
  const itemArt = {
    "envelhecimento-em-barril": "potion",
    "theosis-despertar": "experience_bottle",
    "as-calendario": "clock_00",
    "theosis-po": "glowstone_dust",
    "as-verao": "melon_slice",
    "theosis-remocao": "iron_pickaxe",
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
    "theosis-fusao": "diamond",
    "theosis-raridade": "diamond_chestplate",
    "as-primavera": "wheat",
    "heat-realm": "blaze_rod",
    "theosis-nucleo": "amethyst_shard",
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
  function renderArticle(entry) {
    const item = Object.hasOwn(itemArt,entry.id) ? itemArt[entry.id] : '';
    const book = bookIcons[/encantamento|magia|ritual/i.test(entry.titulo) ? 'enchanted_book' : /diário|registro|caderno/i.test(entry.titulo) ? 'writable_book' : 'book'];
    const horse = /^cavalo companheiro$/i.test(entry.titulo?.trim()) || /^pet[ _-]?horse$/i.test(entry.subtitulo?.trim());
    const oak = /^derrubada de [áa]rvores$/i.test(entry.titulo?.trim()) || /^tree[ _-]?timber$/i.test(entry.subtitulo?.trim());
    const art = oak ? 'data:image/png;base64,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' : horse ? 'data:image/png;base64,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' : entry.imagem || (item ? 'https://raw.githubusercontent.com/PrismarineJS/minecraft-assets/master/data/1.20.2/items/'+item+'.png' : book);
    const chips = (Array.isArray(entry.destaques) ? entry.destaques : []).map(fact => `<span class="article-chip">${escapeHtml(fact)}</span>`).join('');
    return `<article class="wiki-entry article-entry" data-entry-id="${escapeHtml(entry.id)}"><header class="wiki-entry-heading"><p class="article-kicker">${escapeHtml(entry.subtitulo || '')}</p><h2>${escapeHtml(entry.titulo)}</h2></header><div class="article-image-box"><img src="${escapeHtml(art)}" alt="${escapeHtml(entry.titulo)}" onerror="this.onerror=null;this.src='${book}'"></div><div class="article-copy"><p>${escapeHtml(entry.descricao)}</p>${chips ? `<div class="article-chips">${chips}</div>` : ''}${adminEditButton(entry.id)}</div><div class="wiki-entry-continuation" aria-hidden="true"></div></article>`;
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
    const note = entry.notaMargem ? `<p><em>À margem do livro — ${escapeHtml(entry.notaMargem)}</em></p>` : '';
    return (tip || note) ? `<div class="reading-aside">${tip}${note}</div>` : "";
  }

  function renderEntry(entry) {
    if (type === 'receitas') return renderRecipe(entry);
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

    const scale = frame.clientWidth / BOOK_WIDTH;
    book.style.setProperty('--wiki-book-scale', String(scale));
    frame.style.height = `${BOOK_HEIGHT * scale}px`;
  }

  let readingObserver;
  const readingStyle = document.createElement('style');
  readingStyle.textContent = `
    .wiki-category-book {grid-template-rows:minmax(0,1fr)}
    .wiki-category-book .wiki-category-page-left {min-height:0}
    .wiki-category-page-left .wiki-category-reading {
      display:grid;grid-template-rows:minmax(0,1fr) auto auto;min-width:0;overflow:hidden;
      color:#53381f;overflow-wrap:anywhere;
    }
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

  function render() {
    if (!entries.length) {
      root.innerHTML = '<div class="wiki-empty-panel"><span>📚</span><p>Nenhum conteúdo cadastrado nesta área ainda.</p></div>';
      return;
    }
    const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    const hashEntry = entries.find(item => String(item.id) === hashId || slugify(item.nome || item.titulo) === hashId);
    const sortedEntries = [...entries].sort((first, second) => {
      const firstLabel = first.nome || first.titulo || 'Conteúdo';
      const secondLabel = second.nome || second.titulo || 'Conteúdo';
      return String(firstLabel).localeCompare(String(secondLabel), 'pt-BR', { sensitivity: 'base', numeric: true });
    });
    const activeEntry = entries.find(item => String(item.id) === String(activeEntryId)) || hashEntry || sortedEntries[0];
    activeEntryId = activeEntry.id;
    const totalMenuPages = Math.max(1, Math.ceil(sortedEntries.length / MENU_ITEMS_PER_PAGE));
    const activeMenuIndex = sortedEntries.findIndex(item => String(item.id) === String(activeEntryId));
    const activeMenuPage = Math.max(0, Math.floor(activeMenuIndex / MENU_ITEMS_PER_PAGE));
    if (menuPageIndex === null) menuPageIndex = activeMenuPage;
    menuPageIndex = Math.min(Math.max(0, menuPageIndex), totalMenuPages - 1);
    const menuPageEntries = sortedEntries.slice(menuPageIndex * MENU_ITEMS_PER_PAGE, (menuPageIndex + 1) * MENU_ITEMS_PER_PAGE);
    const menuItems = menuPageEntries.map(item => {
      const label = item.nome || item.titulo || 'Conteúdo';
      const slug = slugify(label);
      const isActive = String(item.id) === String(activeEntryId);
      return `<li><a href="#${escapeHtml(slug)}" class="wiki-category-menu-link${isActive ? ' is-active' : ''}" data-entry-select="${escapeHtml(item.id)}"${isActive ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a></li>`;
    }).join('');
    const menuPagination = totalMenuPages > 1 ? `<div class="wiki-category-menu-pagination" aria-label="Paginação do índice">
      <button type="button" data-menu-page="previous" aria-label="Página anterior"${menuPageIndex === 0 ? ' disabled' : ''}>‹</button>
      <span>Página ${menuPageIndex + 1} de ${totalMenuPages}</span>
      <button type="button" data-menu-page="next" aria-label="Próxima página"${menuPageIndex === totalMenuPages - 1 ? ' disabled' : ''}>›</button>
    </div>` : '';

    root.innerHTML = `<div class="wiki-category-book-frame"><article class="wiki-category-book">
      <section class="wiki-category-page wiki-category-page-left" aria-label="Conteúdo de ${escapeHtml(categoryMeta.title)}">
        <header class="wiki-category-identity">
          <span class="wiki-category-icon" aria-hidden="true">${categoryMeta.iconImage ? `<img src="${getSitePrefix()}${escapeHtml(categoryMeta.iconImage)}" alt="">` : escapeHtml(categoryMeta.icon)}</span>
          <span class="wiki-category-title">${categoryMeta.eyebrow ? `<small>${escapeHtml(categoryMeta.eyebrow)}</small>` : ''}<strong>${escapeHtml(categoryMeta.title)}</strong><span>${(categoryMeta.descriptionLines || [categoryMeta.description]).map(line => escapeHtml(line)).join('<br>')}</span></span>
        </header>
        <div class="wiki-category-reading"><div class="reading-leaf">${renderEntry(activeEntry)}${authorNote(activeEntry)}</div>
          <nav class="reading-controls" aria-label="Páginas do artigo" hidden><button type="button">← Voltar</button><span aria-live="polite"></span><button type="button">Continuar lendo →</button></nav>
          <div class="reading-signature">Por ${escapeHtml(narrators[topicFor(activeEntry)][0])}</div></div>
      </section>
      <aside class="wiki-category-page wiki-category-page-right">
        <header class="wiki-category-menu-heading"><small>Índice da categoria</small><h2>Menu</h2></header>
        <nav class="wiki-category-menu" aria-label="Conteúdos de ${escapeHtml(categoryMeta.title)}">
          <ol data-menu-page-number="${menuPageIndex + 1}">${menuItems}</ol>
          ${menuPagination}
        </nav>
      </aside>
    </article></div>`;
    root.querySelectorAll('[data-entry-select]').forEach(link => link.addEventListener('click', event => {
      event.preventDefault();
      activeEntryId = link.dataset.entrySelect;
      const selected = entries.find(item => String(item.id) === String(activeEntryId));
      history.replaceState(null, '', `#${slugify(selected?.nome || selected?.titulo || activeEntryId)}`);
      render();
    }));
    root.querySelectorAll('[data-menu-page]').forEach(button => button.addEventListener('click', () => {
      turnMenuPage(button.dataset.menuPage);
    }));
    root.querySelectorAll('[data-edit-id]').forEach(button => button.addEventListener('click', () => openEditor(button.dataset.editId)));
    root.querySelectorAll('[data-delete-id]').forEach(button => button.addEventListener('click', () => deleteEntry(button.dataset.deleteId)));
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
  desktopBookMedia.addEventListener?.('change', syncBookScale);
  window.EtherCraftWiki = { refreshAdmin: syncAdminState, reload: loadEntries };
  loadEntries().then(syncAdminState);
})();
