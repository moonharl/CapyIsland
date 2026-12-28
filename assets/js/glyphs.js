(() => {
  'use strict';
  const atlases = new Map();
  document.querySelectorAll('meta[name="capy-glyph-atlas"]').forEach(meta => {
    const page = meta.dataset.page.toUpperCase();
    if (/^[0-9A-F]{2}$/.test(page)) atlases.set(page, meta.content);
  });
  const ready = new Set();
  const skip = 'script,style,textarea,input,pre,code,select,[contenteditable],.capy-glyph,[data-no-glyph]';
  const parse = value => {
    const raw = String(value).trim().toUpperCase().replace(/^U\+|^0X/, '');
    if (!/^[0-9A-F]{4}$/.test(raw) || !ready.has(raw.slice(0, 2))) return null;
    return { hex: raw, page: raw.slice(0, 2), index: parseInt(raw.slice(2), 16) };
  };
  function decorate(element, value, automatic = false) {
    const glyph = parse(value);
    if (!glyph) return false;
    const column = glyph.index % 16;
    const row = Math.floor(glyph.index / 16);
    element.textContent = '';
    element.classList.add('capy-glyph');
    element.style.setProperty('--glyph-atlas', 'url("' + atlases.get(glyph.page) + '")');
    element.style.setProperty('--glyph-x', column * 100 / 15 + '%');
    element.style.setProperty('--glyph-y', row * 100 / 15 + '%');
    if (automatic || !element.hasAttribute('aria-label')) element.setAttribute('aria-hidden', 'true');
    else element.setAttribute('role', 'img');
    return true;
  }
  function render(root = document.body) {
    root.querySelectorAll('[data-glyph]:not(.capy-glyph)').forEach(element => decorate(element, element.dataset.glyph));
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.parentElement && !node.parentElement.closest(skip) && /[\uE000-\uF8FF]/.test(node.data)
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      let changed = false;
      for (const character of node.data) {
        const glyph = document.createElement('span');
        if (decorate(glyph, character.charCodeAt(0).toString(16), true)) {
          fragment.append(glyph);
          changed = true;
        } else fragment.append(character);
      }
      if (changed) node.replaceWith(fragment);
    });
  }
  async function init() {
    await Promise.all([...atlases].map(([page, url]) => new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth % 16 === 0 && img.naturalHeight % 16 === 0) ready.add(page);
        resolve();
      };
      img.onerror = resolve;
      img.src = url;
    })));
    render();
    const catalog = document.querySelector('[data-glyph-catalog]');
    if (catalog && ready.has('F1')) {
      for (let i = 0; i < 144; i++) {
        const hex = (0xF100 + i).toString(16).toUpperCase();
        const button = document.createElement('button');
        button.className = 'glyph-tile';
        button.type = 'button';
        button.setAttribute('aria-label', 'Copiar código ' + hex);
        const image = document.createElement('span');
        decorate(image, hex, true);
        const label = document.createElement('span');
        label.textContent = hex;
        button.append(image, label);
        button.addEventListener('click', async () => {
          const code = '&#x' + hex + ';';
          try {
            await navigator.clipboard.writeText(code);
            document.querySelector('[data-glyph-status]').textContent = code + ' copiado.';
          } catch {
            document.querySelector('[data-glyph-status]').textContent = code;
          }
        });
        catalog.append(button);
      }
    }
  }
  window.CapyGlyphs = { render };
  init();
})();
