// Dynamic labels use the same language as the surrounding document.
function localize(english, chinese) {
  return document.documentElement.lang === 'zh-CN' ? chinese : english;
}

// Let fragment navigation and scroll restoration finish before animating user clicks.
window.addEventListener('pageshow', () => {
  requestAnimationFrame(() => document.documentElement.classList.add('ready'));
}, {once: true});

// One clock drives only the visible scenes. A manual pause also stops CSS and media.
window.pageMotion = (() => {
  const toggle = document.querySelector('.motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = new Map();
  const visible = new Set();
  const entrances = new WeakMap();
  let lastScroll = -Infinity;
  window.addEventListener('scroll', () => { lastScroll = performance.now(); }, {passive: true});
  let playing = !preference.matches, frame = 0, last = 0;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const draw = scenes.get(entry.target);
      if (draw) {
        if (entry.isIntersecting) visible.add(draw);
        else visible.delete(draw);
      }
      entry.target.classList.toggle('offscreen', !entry.isIntersecting);
    }
    schedule();
  });
  // The footer only uses a CSS animation, so it needs no frame callback.
  observer.observe(document.querySelector('footer'));
  function schedule() {
    if (playing && !document.hidden && visible.size) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      last = frame = 0;
    }
  }
  function tick(now) {
    // Keep motion in seconds, including on 90/120 Hz displays and after long frames.
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
    last = now;
    frame = requestAnimationFrame(tick);
    for (const draw of visible) draw(dt);
  }
  function motionLabel() {
    toggle.title = playing ? localize('Pause animation', '暂停动画') : localize('Play animation', '开启动画');
    toggle.setAttribute('aria-label', toggle.title);
  }
  document.addEventListener('localechange', motionLabel);
  function sync() {
    document.documentElement.classList.toggle('still', !playing);
    motionLabel();
    toggle.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
    if (!playing) {
      document.querySelectorAll('video').forEach(video => video.pause());
      for (const animation of document.getAnimations()) {
        if (!animation.animationName && !animation.transitionProperty) animation.finish();
      }
    }
    document.dispatchEvent(new Event('motionchange'));
    schedule();
  }
  toggle.addEventListener('click', () => { playing = !playing; sync(); });
  preference.addEventListener('change', () => { playing = !preference.matches; sync(); });
  document.addEventListener('visibilitychange', schedule);
  toggle.hidden = false;
  sync();
  return {
    get playing() { return playing; },
    watch(element, draw) {
      scenes.set(element, draw);
      observer.observe(element);
    },
    // Don't start downloading videos passed during a long scroll to another section.
    watchMedia(element, threshold, update) {
      let pending;
      function enter() {
        const remaining = 110 - (performance.now() - lastScroll);
        if (remaining > 0) pending = setTimeout(enter, Math.ceil(remaining));
        else update(true);
      }
      new IntersectionObserver(entries => {
        clearTimeout(pending);
        if (entries[entries.length - 1].intersectionRatio >= threshold) enter();
        else update(false);
      }, {threshold: [0, threshold]}).observe(element);
    },
    // Match the progress bars to presented frames. Keep native events for seeks and old browsers.
    watchTime(video, paint) {
      video.addEventListener('timeupdate', paint);
      if (!video.requestVideoFrameCallback) return;
      let callback = null;
      function next() {
        if (callback === null && !video.paused && !video.ended) {
          callback = video.requestVideoFrameCallback(() => {
            callback = null;
            paint();
            next();
          });
        }
      }
      function stop() {
        if (callback !== null) video.cancelVideoFrameCallback(callback);
        callback = null;
      }
      video.addEventListener('playing',next);
      video.addEventListener('pause',stop);
      video.addEventListener('emptied',stop);
    },
    arrive(element, delay = 0, dy = 16) {
      if (!playing || preference.matches || !element) return;
      entrances.get(element)?.cancel();
      entrances.set(element, element.animate([
        {opacity: .24, transform: 'translate3d(0,' + dy + 'px,0)'},
        {opacity: 1, transform: 'translate3d(0,0,0)'}
      ], {duration: 440, delay, easing: 'cubic-bezier(.2,.8,.23,1)', fill: 'backwards'}));
    }
  };
})();

(() => {
  const header = document.querySelector('header');
  const menu = document.querySelector('.menu');
  const bar = document.getElementById('nav');
  const nav = Array.from(bar.querySelectorAll('a'));
  const sections = nav.map(link => document.querySelector(link.hash));
  const progress = header.querySelector('.reading');
  let current = nav.findIndex(link => link.hasAttribute('aria-current'));
  let tops = [], markers = [], range = 0, pinned = false;
  function updateNavigation(measured = false) {
    const y = scrollY;
    const cursor = y + innerHeight * .32;
    let active = 0;
    for (let i = 1; i < tops.length && tops[i] <= cursor; i++) active = i;
    if (y >= range - 2) active = sections.length - 1;
    progress.style.transform = 'scaleX(' + Math.min(1,Math.max(0,y/range)) + ')';
    if (pinned !== (y > 12)) {
      pinned = y > 12;
      header.classList.toggle('pinned',pinned);
    }
    if (current === active && !measured) return;
    if (current !== active) {
      nav[current]?.removeAttribute('aria-current');
      nav[active].setAttribute('aria-current','location');
      current = active;
    }
    bar.style.setProperty('--marker', markers[active] + 'px');
  }
  // Layout changes (including opening an archive item) invalidate the offsets.
  // Scrolling itself needs only the scroll position and a compositor transform.
  function measureNavigation() {
    const y = scrollY;
    tops = sections.map(section => section.getBoundingClientRect().top + y);
    const start = bar.getBoundingClientRect().left;
    markers = nav.map(link => {
      const box = link.getBoundingClientRect();
      return box.left + box.width / 2 - start;
    });
    range = Math.max(1,document.documentElement.scrollHeight - innerHeight);
    updateNavigation(true);
  }
  function toggleMenu(open) {
    if (header.classList.contains('open') === open) return;
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  // An explicit return also works after history.pushState navigation in mobile WebKit.
  document.querySelectorAll('a[href="#home"]').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== '#home') history.pushState(null, '', '#home');
    window.scrollTo({top: 0, left: 0});
    if (event.detail === 0) header.querySelector('.brand').focus({preventScroll:true});
  }));
  menu.addEventListener('click', () => toggleMenu(!header.classList.contains('open')));
  // The mobile backdrop belongs to the header. Handle taps on the element itself
  // so touch browsers treat its whole area as a click target.
  header.addEventListener('click', event => {
    if (!event.target.closest('.menu, .language')) toggleMenu(false);
  });
  matchMedia('(max-width: 760px)').addEventListener('change', () => toggleMenu(false));
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  window.addEventListener('scroll', () => updateNavigation(), {passive: true});
  window.addEventListener('resize', measureNavigation);
  const layout = new ResizeObserver(measureNavigation);
  for (const el of [document.body, bar, ...sections]) layout.observe(el);
  measureNavigation();

  const limit = 6;
  const papers = Array.from(document.querySelectorAll('.paper'));
  // Keep the Spotlight collection tied to the conferences' presentation labels.
  const spotlight = new Set(papers.filter(paper =>
    /^(Oral|Spotlight|Highlight)\b/.test(paper.querySelector('.honor')?.textContent)
  ));
  const featured = document.querySelector('.profile-notes a[href="#spotlight"] span');
  featured.textContent = spotlight.size + ' featured papers';
  featured.dataset.zh = spotlight.size + ' 篇精选论文';
  const filters = document.querySelectorAll('.filters button');
  const query = document.querySelector('#query');
  const expand = document.querySelector('.expand');
  const status = document.querySelector('#result-count');
  const empty = document.querySelector('.empty');
  const list = document.querySelector('#paper-list');
  let category = 'all';
  let expanded = false;
  // Index both languages once so changing the interface never changes a query.
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const searchText = papers.map(paper => {
    const terms = [paper.textContent, paper.id.slice(6)];
    for (const el of paper.querySelectorAll('[data-zh]')) terms.push(el.dataset.zh);
    const title = paper.querySelector('.paper-title');
    if (title.dataset.zh) {
      const original = document.createElement('p');
      original.lang = 'en';
      original.className = 'original-title';
      original.textContent = title.textContent;
      paper.querySelector('.paper-text').prepend(original);
    }
    return normalize(terms.join(' '));
  });

  let count, displayed;
  function paperLabels() {
    status.textContent = displayed < count
      ? localize('Showing ' + displayed + ' of ' + count + ' papers', '已显示 ' + displayed + ' 篇，共 ' + count + ' 篇')
      : localize(count + (count === 1 ? ' paper' : ' papers'), '共 ' + count + ' 篇论文');
    expand.textContent = expanded
      ? localize('Show fewer papers', '收起论文列表')
      : localize('Show all ' + count + ' papers', '查看全部 ' + count + ' 篇论文');
  }
  document.addEventListener('localechange', paperLabels);

  function renderPapers(linkedPaper) {
    const terms = normalize(query.value).split(' ').filter(Boolean);
    const selected = category === 'spotlight';
    count = displayed = 0;
    papers.forEach((paper, i) => {
      const inCategory = selected ? spotlight.has(paper) : category === 'all' || paper.dataset.category.split(' ').includes(category);
      const match = inCategory && terms.every(term => searchText[i].includes(term));
      if (match) count++;
      const hide = !match || (!selected && !expanded && count > limit && paper !== linkedPaper);
      if (paper.hidden !== hide) paper.hidden = hide;
      if (!hide) displayed++;
      else if (paper.open) paper.open = false;
    });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    paperLabels();
    expand.hidden = selected || count <= limit;
    empty.hidden = count > 0;
    if (!linkedPaper && !query.value && !expanded) {
      papers.filter(paper => !paper.hidden).forEach((paper, i) => pageMotion.arrive(paper, i * 35, 8));
    }
  }

  function setFilter(value) {
    category = value;
    expanded = false;
    renderPapers();
  }
  filters.forEach(button => button.addEventListener('click', () => {
    setFilter(button.dataset.filter);
    if (category === 'spotlight') history.replaceState(null, '', '#spotlight');
    else if (location.hash === '#spotlight') history.replaceState(null, '', '#publications');
  }));
  query.addEventListener('input', () => {
    expanded = false;
    renderPapers();
  });
  document.querySelector('.reset').addEventListener('click', () => {
    query.value = '';
    setFilter('all');
    if (location.hash === '#spotlight') history.replaceState(null, '', '#publications');
    query.focus();
  });
  expand.addEventListener('click', () => {
    expanded = !expanded;
    renderPapers();
    if (expanded) {
      list.querySelectorAll('.paper:not([hidden]) summary')[limit].focus({preventScroll: true});
    } else {
      document.querySelector('#publications').scrollIntoView();
      query.focus({preventScroll: true});
    }
  });
  // Start selected demos once per opening. Scrolling back should respect a manual pause.
  const previews = new Set(list.querySelectorAll('video[data-preview]'));
  const pending = new Set();
  const visible = new Set();
  function maybePlayPreview(video) {
    if (!visible.has(video) || !pending.has(video) || !pageMotion.playing) return;
    if (!video.closest('details').open) return;
    pending.delete(video);
    video.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
  }
  function queuePreview(video) {
    if (!previews.has(video)) return;
    if (pageMotion.playing && video.closest('details').open) pending.add(video);
    else pending.delete(video);
    maybePlayPreview(video);
  }
  const videoVisibility = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting, intersectionRatio}) => {
      if (!isIntersecting) target.pause();
      if (previews.has(target)) {
        if (intersectionRatio >= .4) visible.add(target);
        else visible.delete(target);
        maybePlayPreview(target);
      }
    });
  }, {threshold: [0,.4]});
  document.addEventListener('motionchange', () => previews.forEach(queuePreview));
  list.querySelectorAll('video').forEach(video => videoVisibility.observe(video));
  document.querySelectorAll('details').forEach(paper => {
    paper.addEventListener('toggle', () => {
      const video = paper.querySelector('video');
      if (paper.open) {
        pageMotion.arrive(paper.querySelector('summary + *'), 0, -8);
        if (video && !video.poster) video.poster = video.dataset.poster;
      } else {
        if (video) video.pause();
      }
      queuePreview(video);
    });
  });

  // A shared paper URL must work even with a different active filter or a collapsed list.
  function openPaper(hash) {
    const paper = document.getElementById(hash.slice(1));
    if (!paper?.classList.contains('paper')) return;
    if (paper.hidden) {
      category = 'all';
      query.value = '';
      // Reveal just this extra row instead of unfolding the entire archive.
      expanded = false;
      renderPapers(paper);
    }
    paper.open = true;
    paper.querySelector('summary').focus({preventScroll: true});
    // Opening a row above News shifts the page. Let WebKit finish that layout
    // before scrolling, or it can leave the newly opened paper above the viewport.
    requestAnimationFrame(() => {
      if (location.hash === hash && paper.open && !paper.hidden) paper.scrollIntoView({block: 'start'});
    });
  }
  document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#paper-"]');
      if (!link) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      openPaper(link.hash);
  });
  function followProfileLink() {
    if (location.hash === '#spotlight') {
      query.value = '';
      setFilter('spotlight');
    } else if (location.hash === '#publications' && category === 'spotlight') {
      query.value = '';
      setFilter('all');
    } else if (location.hash === '#scholago') {
      const company = document.getElementById('scholago');
      company.open = true;
      company.querySelector('summary').focus({preventScroll: true});
      company.scrollIntoView({block: 'start'});
    } else {
      openPaper(location.hash);
    }
  }
  window.addEventListener('hashchange', followProfileLink);
  document.querySelector('.tools').hidden = false;
  if (location.hash !== '#spotlight') renderPapers();
  followProfileLink();

  // WebKit can restore the scroll position before a filtered list has settled.
  const initialHash = location.hash;
  const sectionHash = initialHash === '#product-evofx' ? '#product' : initialHash;
  if (['#spotlight', '#scholago', '#product', '#publications', '#news', '#about', '#experience'].includes(sectionHash)) {
    window.addEventListener('pageshow', event => {
      if (event.persisted) return;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (location.hash !== initialHash) return;
        document.querySelector(sectionHash).scrollIntoView({block: 'start', behavior: 'instant'});
        updateNavigation();
      }));
    }, {once: true});
  }
})();

// Arrivals use finished content as the default so anchors and fast scrolling never hide a section.
(() => {
  const arrivals = new IntersectionObserver(entries => {
    let order = 0;
    for (const {target, isIntersecting, boundingClientRect} of entries) {
      if (!isIntersecting) continue;
      arrivals.unobserve(target);
      if (boundingClientRect.top > 70) pageMotion.arrive(target, Math.min(4, order++) * 55);
    }
  }, {rootMargin: '0px 0px -4% 0px'});
  const targets = '.profile-notes section, .theme, .chapters, .cinema, .reel, .section-head, .tools, .split h2, .updates > li, .bio > p, .fold, .foot-top, .foot-links';
  document.querySelectorAll(targets).forEach(element => arrivals.observe(element));
  document.querySelectorAll('.intro > *').forEach((element, i) => pageMotion.arrive(element, i * 62, 12));
})();
