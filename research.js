// Project IDs are shared with the publication archive, which owns the external links.
(() => {
  const chapters = {
    perception: [
      ['voxdet', 'VoxDet', 'Object boundaries', 'Two cars can belong to the same class and still be separate objects. VoxDet groups 3D points around object centers to keep their boundaries distinct.'],
      ['dego', 'DeGO', 'Motion', 'A turning car and a moving pedestrian change shape in different ways. DeGO models rigid and nonrigid motion separately to predict which parts of a scene are occupied.'],
      ['soma', 'SOMA', 'Unseen objects', 'On a new road, a detector can meet both unfamiliar scenery and unfamiliar objects. SOMA adapts to the scene while separating known classes from unknown ones.'],
      ['cliff', 'CLIFF', 'New categories', 'What happens when the list of objects changes? CLIFF adapts a detector to new categories while retaining what it learned about earlier ones.']
    ],
    understanding: [
      ['seetrek', 'See&Trek', 'Viewpoint changes', 'How does a room fit together as the camera moves? See&Trek pairs key views with camera motion so a model can reason about positions across frames.'],
      ['ir3d-bench', 'IR3D-Bench', 'Scene reconstruction', 'Recognizing a chair and a table is only part of understanding a room. IR3D-Bench asks models to reconstruct where objects are, how big they are and how they fit together.']
    ],
    generation: [
      ['svi', 'Stable Video Infinity', 'Long videos', 'Long videos drift as small errors build up. SVI trains on its own mistakes so the subject stays recognizable as the scene evolves.', 'SVI', 'Two elephants moving through grassland at sunset'],
      ['everanimate', 'EverAnimate', 'Identity', 'As a person moves, their appearance and surroundings can drift. EverAnimate remembers the character and restores visual detail over minutes of animation.', '', 'An animated dancer in a bright room'],
      ['dr-nwm', 'DR-NWM', 'Geometry', 'A camera can move through a street without changing the street itself. DR-NWM uses reference views to keep the predicted route geometrically consistent.', '', 'Side-by-side views of a simulated route'],
      ['surgvista', 'SurgVista', 'Tool interaction', 'What should move when a surgical instrument touches tissue? SurgVista tracks the correspondence between tools and tissue through a simulated procedure.', '', 'Simulation of a surgical tool manipulating tissue'],
      ['avg', 'Anchored Video Generation', 'Scene layout', 'AVG first arranges the objects described in a prompt. It then animates the scene while keeping that layout as a reference.', 'AVG', 'A cat and a dog at a skate park']
    ]
  };
  const icons = {
    svi: 'M16 16C13 12 11 8 7.5 8c-8 0-8 16 0 16 7 0 10-16 17-16 8 0 8 16 0 16-3.5 0-5.5-4-8.5-8Z',
    everanimate: 'M16 3a4 4 0 1 0 .1 0M7 28v-5a9 9 0 0 1 18 0v5M1 25v-4q0-7 7-9m23 13v-4q0-7-7-9',
    'dr-nwm': 'M15 3 29 29 15 22 3 29 15 3Zm0 0v19',
    surgvista: 'M4 16h7l3-10 5 20 3-10h6M3 9V4h5M24 4h5v5M3 23v5h5m16 0h5v-5',
    avg: 'M4 5h18v15H4zM10 20v6h18V11h-6M4 16l6-5 8 9',
    perception: 'M4 9V4h6M22 4h6v5M4 22v6h6m12 0h6v-6M9 16a7 7 0 1 0 14 0 7 7 0 1 0-14 0',
    understanding: 'm16 2 12 7v14l-12 7-12-7V9Zm0 28V16L4 9m12 7 12-7'
  };
  const samples = [
    ['svi', 'Elephants', 'Two elephants moving through grassland at sunset'],
    ['svi-river', 'River', 'A river flowing through a pine forest'],
    ['svi-turtle', 'Sea turtle', 'A sea turtle swimming over a coral reef']
  ];
  const section = document.querySelector('#research');
  const $ = selector => section.querySelector(selector);
  const tabs = Array.from(section.querySelectorAll('[role="tab"]'));
  const panel = $('#showcase');
  const screen = $('.screen');
  const reel = $('.reel');
  const video = $('.demo');
  const canvas = $('#spatial');
  const ctx = canvas.getContext('2d');
  const scrub = $('.scrub');
  const playback = $('.demo-control');
  const gate = $('.surgery-gate');
  const enlarge = $('.expand-video');
  let sample = 0;
  let current, topic, clock = 0, onScreen = false, requested = false;
  const videoKey = () => current === 'svi' ? samples[sample][0] : current;
  const illustrative = () => topic !== 'generation';

  function setPlayback(playing) {
    playback.setAttribute('aria-label', playing ? 'Pause demo' : 'Play demo');
    playback.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
  }
  function formatTime(value) {
    const seconds = Math.floor(value);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  function showTime() {
    const fraction = video.duration ? video.currentTime / video.duration : 0;
    scrub.value = 1000 * fraction;
    scrub.setAttribute('aria-valuetext', Math.floor(video.currentTime) + ' seconds');
    panel.style.setProperty('--played', (fraction * 100) + '%');
    $('.timestamp').textContent = formatTime(video.currentTime) +
      (video.duration ? ' / ' + formatTime(video.duration) : '');
  }

  function draw() {
    if (!illustrative() || !current || !canvas.width || !window.drawSpatialScene) return;
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    window.drawSpatialScene(ctx, canvas.clientWidth, canvas.clientHeight, topic, clock, current);
  }
  const resize = new ResizeObserver(() => {
    if (canvas.hidden) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  });
  resize.observe(canvas);
  pageMotion.watch(canvas, dt => {
    if (requested && onScreen && illustrative()) {
      clock += dt;
      draw();
    }
  });

  function syncPreview() {
    playback.hidden = illustrative() && !pageMotion.playing;
    const run = onScreen && !document.hidden && requested && gate.hidden;
    if (illustrative()) {
      setPlayback(run && pageMotion.playing);
      return;
    }
    if (!run) {
      video.pause();
      setPlayback(false);
      return;
    }
    if (!video.hasAttribute('src')) video.src = 'video/' + videoKey() + '.mp4';
    video.play().catch(error => {
      if (error.name !== 'AbortError') setPlayback(false);
    });
  }
  new IntersectionObserver(([entry]) => {
    onScreen = entry.intersectionRatio >= .35;
    syncPreview();
  }, {threshold: [0, .35]}).observe(screen);
  document.addEventListener('visibilitychange', syncPreview);
  document.addEventListener('motionchange', () => {
    requested = pageMotion.playing;
    syncPreview();
  });
  video.addEventListener('playing', () => setPlayback(true));
  video.addEventListener('pause', () => { if (!illustrative()) setPlayback(false); });
  video.addEventListener('timeupdate', () => { if (!illustrative()) showTime(); });
  let pendingSeek = null;
  video.addEventListener('loadedmetadata', () => {
    if (pendingSeek !== null) {
      video.currentTime = pendingSeek * video.duration;
      pendingSeek = null;
    }
    showTime();
  });
  scrub.addEventListener('input', () => {
    if (video.duration) video.currentTime = (scrub.value / 1000) * video.duration;
    else {
      pendingSeek = scrub.value / 1000;
      if (!video.hasAttribute('src')) video.src = 'video/' + videoKey() + '.mp4';
      video.preload = 'auto';
    }
  });
  playback.addEventListener('click', () => {
    requested = illustrative() ? !requested : video.paused;
    syncPreview();
  });
  gate.addEventListener('click', () => {
    gate.hidden = true;
    $('.media-bar').hidden = false;
    playback.focus({preventScroll: true});
    requested = true;
    syncPreview();
  });

  function enlarged(active) {
    enlarge.setAttribute('aria-label', active ? 'Exit enlarged video' : 'Enlarge video');
  }
  function toggleWindow() {
    enlarged(screen.classList.toggle('full-window'));
    enlarge.focus({preventScroll: true});
  }
  enlarge.addEventListener('click', async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (screen.classList.contains('full-window')) toggleWindow();
    else if (screen.requestFullscreen) {
      try { await screen.requestFullscreen(); } catch { toggleWindow(); }
    } else if (video.webkitEnterFullscreen && video.readyState) video.webkitEnterFullscreen();
    else toggleWindow();
  });
  document.addEventListener('fullscreenchange', () => enlarged(Boolean(document.fullscreenElement)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && screen.classList.contains('full-window')) toggleWindow();
  });

  function projectButtons() {
    reel.replaceChildren();
    chapters[topic].forEach(([id, title, caption, , short]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.work = id;
      button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + (icons[id] || icons[topic]) + '"/></svg><span></span>';
      const name = button.querySelector('span');
      name.textContent = short || title;
      const subtitle = document.createElement('small');
      subtitle.textContent = caption;
      name.append(subtitle);
      button.title = title + ' · ' + caption;
      button.addEventListener('click', () => choose(topic, id));
      reel.append(button);
    });
  }

  function resetVideo(poster) {
    pendingSeek = null;
    video.pause();
    video.removeAttribute('src');
    video.preload = 'none';
    if (poster) video.poster = 'images/' + poster + '.webp';
    else video.removeAttribute('poster');
    video.load();
  }

  function changeSample(direction) {
    sample = (sample + direction + samples.length) % samples.length;
    const [key, name, alt] = samples[sample];
    resetVideo(key);
    video.setAttribute('aria-label', alt);
    $('.samples span').textContent = name + '  ' + (sample + 1) + ' / ' + samples.length;
    showTime();
    if (direction) pageMotion.arrive($('.screen-content'), 0, 5);
    syncPreview();
  }
  $('.previous').addEventListener('click', () => changeSample(-1));
  $('.next').addEventListener('click', () => changeSample(1));

  function select(chapter, id) {
    const [key, title, , story, short, alt] = chapters[chapter].find(row => row[0] === id) || chapters[chapter][0];
    if (current === key) return;
    const oldTopic = topic;
    topic = chapter;
    current = key;
    const paper = document.getElementById('paper-' + current);
    tabs.forEach((tab, i) => {
      const active = tab.id === topic;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active) $('.chapters').style.setProperty('--active', i);
    });
    panel.dataset.topic = topic;
    panel.setAttribute('aria-labelledby', topic);
    if (oldTopic !== topic) projectButtons();
    for (const button of reel.children) button.setAttribute('aria-pressed', String(button.dataset.work === key));
    $('.project').textContent = title;
    $('.project').href = '#' + paper.id;
    $('.story').textContent = story;
    $('.byline span').textContent = paper.querySelector('.paper-venue').textContent;
    const distinction = paper.querySelector('.honor')?.textContent;
    $('.byline em').textContent = distinction || '';
    $('.byline em').hidden = !distinction;
    const links = Array.from(paper.querySelectorAll('.paper-links a')).filter(a => ['Paper', 'Code', 'Project'].includes(a.textContent));
    $('.destinations').replaceChildren(...links.map(link => link.cloneNode(true)));
    const details = document.createElement('a');
    details.href = '#' + paper.id;
    details.textContent = 'Details';
    $('.destinations').append(details);
    $('#now-showing').textContent = 'Showing ' + title;
    if (oldTopic) {
      pageMotion.arrive($('.stage-copy'), 0, 8);
      pageMotion.arrive($('.screen-content'), 0, 5);
    }
    requested = pageMotion.playing;
    clock = 0;
    panel.style.setProperty('--played', '0%');
    screen.dataset.scene = key;
    $('.samples').hidden = current !== 'svi';
    gate.hidden = current !== 'surgvista';
    $('.media-bar').hidden = !gate.hidden;
    video.hidden = illustrative();
    canvas.hidden = !illustrative();
    scrub.hidden = enlarge.hidden = $('.timestamp').hidden = illustrative();
    if (illustrative()) {
      resetVideo();
      canvas.setAttribute('aria-label', topic === 'perception' ? 'Illustration of a 3D scan separating two cars' : 'Illustration of camera viewpoints around a room');
      $('.media-label').textContent = title + ' · Concept illustration';
      draw();
    } else {
      if (current === 'svi') {
        $('.media-label').textContent = 'SVI · Excerpt';
        changeSample(0);
        return;
      }
      resetVideo(gate.hidden ? key : null);
      video.setAttribute('aria-label', alt);
      $('.media-label').textContent = (short || title) + ' · Demo';
      showTime();
    }
    syncPreview();
  }
  // A chapter and each project have durable URLs. Swapping demos does not scroll the page.
  function choose(chapter, id) {
    const hash = id ? '#demo-' + id : '#' + chapter;
    if (location.hash !== hash) history.pushState(null, '', hash);
    select(chapter, id);
  }
  function followHash() {
    const key = location.hash.slice(1);
    if (Object.hasOwn(chapters, key)) {
      select(key);
      section.scrollIntoView();
    } else if (key.startsWith('demo-')) {
      const work = key.slice(5);
      const found = Object.keys(chapters).find(name => chapters[name].some(row => row[0] === work));
      if (found) {
        select(found, work);
        section.scrollIntoView();
      }
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => choose(tab.id));
    tab.addEventListener('keydown', event => {
      const target = {ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      tabs[target].focus({preventScroll: true});
      choose(tabs[target].id);
    });
  });
  document.querySelector('.explore').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    choose('generation');
    $('#generation').focus({preventScroll: true});
    section.scrollIntoView();
  });
  window.addEventListener('hashchange', followHash);
  select('generation');
  followHash();
})();
