// Loaded after the interactive sections have read their original English content.
// Only the text changes. Videos, links, focus, open papers and canvases stay in place.
(() => {
  const button = document.querySelector('.language');
  const label = button.querySelector('span');
  const bindings = [];

  function bind(node, translation) {
    bindings.push([node, node.nodeValue, translation]);
  }
  // Each {} stands for one existing child element in source order, e.g. a link
  // or an icon. Bind the text on either side without interpreting HTML.
  for (const el of document.querySelectorAll('[data-zh]')) {
    const parts = el.dataset.zh.split('{}');
    if (parts.length !== el.children.length + 1) {
      console.warn('Check translation placeholders:', el);
      continue;
    }
    parts.forEach((part, i) => {
      const next = el.children[i] || null;
      let node = next ? next.previousSibling : el.lastChild;
      if (node?.nodeType !== Node.TEXT_NODE) {
        if (!part) return;
        node = el.insertBefore(new Text(), next);
      }
      bind(node, part);
    });
  }
  for (const name of ['label', 'title', 'alt', 'placeholder', 'content']) {
    const attr = 'data-zh-' + name;
    for (const el of document.querySelectorAll('[' + attr + ']')) {
      const node = el.getAttributeNode(name === 'label' ? 'aria-label' : name);
      if (node) bind(node, el.getAttribute(attr));
    }
  }

  // Use a nearby heading or row to compensate for different line breaks above it.
  const landmarks = [
    '#home', '.profile-notes section', '.theme', '.chapters', '.screen', '.stage-copy', '.reel',
    '.section-head', '.glimmer', '.product-slide:not([inert]) .glimmer-demo', '.tools', '.paper:not([hidden])', '.empty',
    '.split h2', '.updates li', '.fold', '.bio > p', '#experience', '.atlas', '.route-stops',
    '.timeline li', 'footer'
  ].join(',');
  function readingPosition() {
    if (scrollY < 2) return null;
    const line = document.querySelector('header').offsetHeight + 16;
    // On phones the captions above a demo can take an extra line in English.
    // Keep a player near the middle of the viewport still while the text reflows.
    for (const el of document.querySelectorAll('.screen, .product-slide:not([inert]) .glimmer-demo')) {
      const {top, height} = el.getBoundingClientRect();
      const center = top + height / 2;
      if (center > line && center < innerHeight * .8) return {el, top};
    }
    let closest, distance = Infinity;
    for (const el of document.querySelectorAll(landmarks)) {
      const {top, bottom} = el.getBoundingClientRect();
      if (bottom <= line || top >= innerHeight) continue;
      if (Math.abs(top - line) < distance) {
        closest = {el, top};
        distance = Math.abs(top - line);
      }
    }
    return closest;
  }
  function display(zh, keepPosition = false) {
    const position = keepPosition && readingPosition();
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    for (const [node, english, chinese] of bindings) node.nodeValue = zh ? chinese : english;
    label.lang = zh ? 'en' : 'zh-CN';
    label.textContent = zh ? 'EN' : '中文';
    document.dispatchEvent(new Event('localechange'));
    if (position) {
      const delta = position.el.getBoundingClientRect().top - position.top;
      if (Math.abs(delta) > .5) window.scrollBy({top: delta, behavior: 'instant'});
    }
  }
  function shareLanguage() {
    if (location.protocol === 'file:') return;
    const url = new URL(location.href);
    if (document.documentElement.lang === 'zh-CN') url.searchParams.set('lang', 'zh');
    else url.searchParams.delete('lang');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }
  button.addEventListener('click', () => {
    const zh = document.documentElement.lang === 'en';
    display(zh, true);
    try { localStorage.setItem(languageKey, zh ? 'zh' : 'en'); }
    catch { /* A private browser can still switch languages. */ }
    shareLanguage();
    // Back and Forward between sections should keep the reader's latest choice.
    window.addEventListener('popstate', shareLanguage);
  });
  button.hidden = false;
  if (startInChinese) display(true);
})();
