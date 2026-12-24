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
  let lastScroll = -Infinity;
  window.addEventListener('scroll', () => { lastScroll = performance.now(); }, {passive: true});
  let playing = !preference.matches, frame;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    schedule();
  });
  function schedule() {
    cancelAnimationFrame(frame);
    if (playing && !document.hidden && visible.size) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    for (const element of visible) {
      const scene = scenes.get(element);
      const elapsed = now - scene.last;
      // Follow the display while interacting. Ambient scenes keep their lower cadence.
      if (elapsed < 32 && !scene.interactive?.(now)) continue;
      scene.last = now;
      scene.draw(Math.min(.066, elapsed / 1000));
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    document.documentElement.classList.toggle('still', !playing);
    toggle.title = playing ? 'Pause animation' : 'Play animation';
    toggle.setAttribute('aria-label', toggle.title);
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
    watch(element, draw, interactive) {
      scenes.set(element, {draw, interactive, last: 0});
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
    arrive(element, delay = 0, dy = 16) {
      if (!playing || preference.matches || !element) return;
      element.animate([
        {opacity: .18, transform: 'translateY(' + dy + 'px)'},
        {opacity: 1, transform: 'translateY(0)'}
      ], {duration: 565, delay, easing: 'cubic-bezier(.19,1,.22,1)', fill: 'backwards'});
    }
  };
})();

(() => {
  const header = document.querySelector('header');
  const menu = document.querySelector('.menu');
  const nav = Array.from(header.querySelectorAll('#nav a'));
  const sections = nav.map(link => document.querySelector(link.hash));
  function updateNavigation() {
    header.classList.toggle('pinned', scrollY > 12);
    let active = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= innerHeight * .32) active = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = sections.length - 1;
    nav.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function toggleMenu(open) {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => toggleMenu(!header.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  window.addEventListener('scroll', updateNavigation, {passive: true});
  window.addEventListener('resize', updateNavigation);
  updateNavigation();

  const limit = 6;
  const papers = Array.from(document.querySelectorAll('.paper'));
  // Keep the Spotlight collection tied to the conferences' presentation labels.
  const spotlight = new Set(papers.filter(paper =>
    /^(Oral|Spotlight|Highlight)\b/.test(paper.querySelector('.honor')?.textContent)
  ));
  document.querySelector('.profile-notes a[href="#spotlight"] span').textContent = spotlight.size + ' featured papers';
  const filters = document.querySelectorAll('.filters button');
  const query = document.querySelector('#query');
  const expand = document.querySelector('.expand');
  const status = document.querySelector('#result-count');
  const empty = document.querySelector('.empty');
  const list = document.querySelector('#paper-list');
  let category = 'all';
  let expanded = false;
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const searchText = papers.map(paper => normalize(
    paper.textContent + ' ' + paper.id.replace('paper-', '')
  ));

  function renderPapers(linkedPaper) {
    const terms = normalize(query.value).split(' ').filter(Boolean);
    const selected = category === 'spotlight';
    let count = 0;
    let visible = 0;
    papers.forEach((paper, i) => {
      const inCategory = selected ? spotlight.has(paper) : category === 'all' || paper.dataset.category.split(' ').includes(category);
      const match = inCategory && terms.every(term => searchText[i].includes(term));
      if (match) count++;
      paper.hidden = !match || (!selected && !expanded && count > limit && paper !== linkedPaper);
      if (!paper.hidden) visible++;
      if (paper.hidden) paper.open = false;
    });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    const more = visible < count;
    status.textContent = more ? 'Showing ' + visible + ' of ' + count + ' papers' : count + (count === 1 ? ' paper' : ' papers');
    expand.hidden = selected || count <= limit;
    expand.textContent = expanded ? 'Show fewer papers' : 'Show all ' + count + ' papers';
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
  const previews = new Set(list.querySelectorAll('#paper-svi video, #paper-ttt2reel video'));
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
    paper.scrollIntoView({block: 'start'});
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
  if (['#spotlight', '#scholago', '#product', '#publications', '#news', '#about', '#experience'].includes(initialHash)) {
    window.addEventListener('pageshow', event => {
      if (event.persisted) return;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (location.hash !== initialHash) return;
        document.querySelector(initialHash).scrollIntoView({block: 'start', behavior: 'instant'});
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
  const progress = document.querySelector('.reading');
  function read() {
    const range = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--read', Math.min(1, Math.max(0, scrollY / range)));
  }
  window.addEventListener('scroll', read, {passive: true});
  new ResizeObserver(read).observe(document.body);
})();
