// Project IDs are shared with the publication archive, which owns the external links.
(() => {
  const chapters = {
    perception: [
      {
        id: 'voxdet', title: 'VoxDet',
        caption: ['Object boundaries', '物体边界'],
        story: [
          'VoxDet groups 3D points around object centers to distinguish neighboring objects, even two cars parked side by side.',
          'VoxDet 围绕物体中心聚合三维点，即使两辆车并排停放，也能分清彼此的边界。'
        ]
      },
      {
        id: 'dego', title: 'DeGO',
        caption: ['Motion', '动态占用'],
        story: [
          'DeGO models rigid and nonrigid motion separately to predict the space occupied by moving objects such as cars and pedestrians.',
          'DeGO 分别建模刚性与非刚性运动，预测车辆、行人等移动物体会占据哪些空间。'
        ]
      },
      {
        id: 'soma', title: 'SOMA',
        caption: ['Unseen objects', '未知类别'],
        story: [
          'SOMA adapts to unfamiliar road scenes while distinguishing objects it knows from those it has never seen.',
          'SOMA 在适应陌生道路场景的同时，区分已知目标和从未见过的目标。'
        ]
      },
      {
        id: 'sigma', title: 'SIGMA',
        caption: ['Best Paper Finalist', '最佳论文入围'],
        story: [
          'SIGMA fills in missing categories and matches feature graphs to adapt an object detector from one domain to another.',
          'SIGMA 补全缺失的类别表征，并匹配不同域中的特征图，让检测器适应新的环境。'
        ]
      }
    ],
    understanding: [
      {
        id: 'seetrek', title: 'See&Trek',
        caption: ['Viewpoint changes', '视角变化'],
        story: [
          'See&Trek pairs key views with camera motion to help models reason about where objects are as the viewpoint changes.',
          'See&Trek 将关键视角与相机运动结合，让模型在视角变化时仍能推断物体的位置。'
        ]
      },
      {
        id: 'ir3d-bench', title: 'IR3D-Bench',
        caption: ['Scene reconstruction', '场景重建'],
        story: [
          'IR3D-Bench tests spatial understanding by asking models to reconstruct the size, position, and arrangement of objects in a scene.',
          'IR3D-Bench 要求模型重建场景中物体的大小、位置和排列方式，以此检验模型的空间理解能力。'
        ]
      }
    ],
    generation: [
      {
        id: 'svi', title: 'Stable Video Infinity', short: 'SVI',
        caption: ['Long videos', '长视频生成'],
        story: [
          'SVI learns from its own errors to reduce drift and keep characters recognizable in long videos.',
          'SVI 从自身的生成误差中学习，减少长视频中的画面漂移，让同一角色始终清晰可辨。'
        ]
      },
      {
        id: 'ttt2reel', title: 'TTT2Reel',
        caption: ['Video memory', '视频记忆'],
        story: [
          'TTT2Reel updates its visual memory as it generates each segment. Follow a clownfish through a coral reef for two minutes.',
          'TTT2Reel 每生成一段视频，就更新一次视觉记忆。跟随这条小丑鱼，在珊瑚礁间畅游两分钟。'
        ],
        alt: ['A clownfish swimming through a coral reef for two minutes', '一条小丑鱼在珊瑚礁中游动，视频时长两分钟。']
      },
      {
        id: 'rdm', title: 'RDM',
        caption: ['One-step images', '单步图像生成'],
        story: [
          'Representation Distribution Matching trains a one-step image generator. Compare it with its four-step teacher on the same prompt.',
          'RDM 通过匹配表征分布，一步就能生成图像。用同一句提示词，对比它与四步教师模型的生成结果。'
        ]
      },
      {
        id: 'everanimate', title: 'EverAnimate',
        caption: ['Identity', '身份一致性'],
        story: [
          'EverAnimate preserves a character’s identity and restores visual detail over minutes of continuous animation.',
          'EverAnimate 在持续数分钟的人物动画中保持角色身份一致，并还原画面细节。'
        ],
        alt: ['An animated dancer in a bright room', '一位舞者在明亮的房间里起舞。']
      },
      {
        id: 'dr-nwm', title: 'DR-NWM',
        caption: ['Geometry', '几何一致性'],
        story: [
          'DR-NWM uses reference views to preserve the geometry of a scene as the camera moves along a simulated route.',
          '在模拟的导航路线中，DR-NWM 利用参考视图，让相机移动时场景的几何结构保持一致。'
        ],
        alt: ['Side-by-side views of a simulated route', '模拟导航路线的并排画面对比。']
      },
      {
        id: 'surgvista', title: 'SurgVista',
        caption: ['Tool interaction', '器械与组织交互'],
        story: [
          'SurgVista tracks where instruments contact tissue to simulate how the tissue moves in response.',
          'SurgVista 追踪手术器械与组织的接触位置，模拟组织如何随器械操作发生形变。'
        ],
        alt: ['Simulation of a surgical tool manipulating tissue', '模拟手术器械操作组织的过程。']
      },
      {
        id: 'avg', title: 'Anchored Video Generation', short: 'AVG',
        caption: ['Scene layout', '场景布局'],
        story: [
          'AVG arranges objects from a text prompt, then uses that layout to guide how the scene unfolds.',
          'AVG 先根据文字提示安排物体的位置，再以这一布局为依据，生成场景中的动态变化。'
        ],
        alt: ['A cat and a dog at a skate park', '一只猫和一只狗在滑板公园里。']
      }
    ]
  };
  const icons = {
    sigma: 'M16 3 19.8 11 29 12.2 22.4 18.5 24 28 16 23.5 8 28 9.6 18.5 3 12.2 12.2 11Z',
    ttt2reel: 'M6 8h18v16H6zM11 4h17v16M20 28H2V12m11 1 6 3-6 3Z',
    rdm: 'M21 3c.8 8 2 9.2 10 10-8 .8-9.2 2-10 10-.8-8-2-9.2-10-10 8-.8 9.2-2 10-10ZM8 16c.5 5.2 1 5.8 6.5 6.5C9 23 8.5 23.6 8 29c-.6-5.4-1.1-6-6.5-6.5C6.9 21.8 7.4 21.2 8 16Z',
    svi: 'M16 16C13 12 11 8 7.5 8c-8 0-8 16 0 16 7 0 10-16 17-16 8 0 8 16 0 16-3.5 0-5.5-4-8.5-8Z',
    everanimate: 'M16 3a4 4 0 1 0 .1 0M7 28v-5a9 9 0 0 1 18 0v5M1 25v-4q0-7 7-9m23 13v-4q0-7-7-9',
    'dr-nwm': 'M15 3 29 29 15 22 3 29 15 3Zm0 0v19',
    surgvista: 'M4 16h7l3-10 5 20 3-10h6M3 9V4h5M24 4h5v5M3 23v5h5m16 0h5v-5',
    avg: 'M4 5h18v15H4zM10 20v6h18V11h-6M4 16l6-5 8 9',
    perception: 'M4 9V4h6M22 4h6v5M4 22v6h6m12 0h6v-6M9 16a7 7 0 1 0 14 0 7 7 0 1 0-14 0',
    understanding: 'm16 2 12 7v14l-12 7-12-7V9Zm0 28V16L4 9m12 7 12-7'
  };
  const samples = [
    ['svi-ironman', ['Iron Man', '钢铁侠'], ['Iron Man flying above the clouds, generated by Stable Video Infinity', 'Stable Video Infinity 生成的钢铁侠在云层上方飞行的画面。']],
    ['svi', ['Elephants', '大象'], ['Two elephants moving through grassland at sunset', '两头大象在落日下穿过草原。']],
    ['svi-river', ['River', '河流'], ['A river flowing through a pine forest', '一条河流穿过松林。']],
    ['svi-turtle', ['Sea turtle', '海龟'], ['A sea turtle swimming over a coral reef', '一只海龟游过珊瑚礁。']]
  ];
  const comparisons = [
    ['25', ['Phoenix', '凤凰'], ['a phoenix rising from embers', '从余烬中飞起的凤凰']],
    ['16', ['Manta ray', '蝠鲼'], ['a manta ray under shafts of light', '光束下的蝠鲼']],
    ['35', ['Steam train', '蒸汽火车'], ['a steam train on a misty viaduct', '雾中高架桥上的蒸汽火车']]
  ];
  // Keep only the main links for the showcase, independent of their display language.
  const resources = new Set([...document.querySelectorAll('.paper-links a')].filter(
    a => ['Paper', 'Code', 'Project'].includes(a.textContent)
  ));
  const section = document.querySelector('#research');
  const chaptersBar = section.querySelector('.chapters');
  const $ = selector => section.querySelector(selector);
  const tabs = Array.from(section.querySelectorAll('[role="tab"]'));
  const panel = $('#showcase');
  const screen = $('.screen');
  const reel = $('.reel');
  const video = $('.demo');
  const pair = $('.rdm-pair');
  const canvas = $('#spatial');
  const ctx = canvas.getContext('2d');
  const scrub = $('.scrub');
  const playback = $('.demo-control');
  const gate = $('.surgery-gate');
  const enlarge = $('.expand-video');
  let sample = 0;
  let activeProject, current, topic, clock = 0, onScreen = false, requested = false;
  const videoKey = () => current === 'svi' ? samples[sample][0] : current;
  const illustrative = () => topic !== 'generation';

  function setPlayback(playing) {
    playback.setAttribute('aria-label', playing ? localize('Pause demo', '暂停演示') : localize('Play demo', '播放演示'));
    playback.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
  }
  function formatTime(value) {
    const seconds = Math.floor(value);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  const timestamp = $('.timestamp');
  let activeButton, lastSecond = -1, lastDuration = -1;
  function showTime() {
    const fraction = video.duration ? video.currentTime / video.duration : 0;
    scrub.value = 1000 * fraction;
    scrub.style.setProperty('--played', (fraction * 100) + '%');
    activeButton?.style.setProperty('--fraction', fraction);
    const second = Math.floor(video.currentTime);
    const duration = Math.floor(video.duration || 0);
    if (second === lastSecond && duration === lastDuration) return;
    lastSecond = second;
    lastDuration = duration;
    scrub.setAttribute('aria-valuetext', second + localize(' seconds', ' 秒'));
    timestamp.textContent = formatTime(video.currentTime) +
      (video.duration ? ' / ' + formatTime(video.duration) : '');
  }

  let canvasWidth = 0, canvasHeight = 0;
  function draw() {
    if (!illustrative() || !current || !canvasWidth || !canvasHeight || !window.drawSpatialScene) return;
    window.drawSpatialScene(ctx, canvasWidth, canvasHeight, topic, clock, current);
  }
  const resize = new ResizeObserver(([entry]) => {
    if (canvas.hidden) return;
    canvasWidth = entry.contentRect.width;
    canvasHeight = entry.contentRect.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);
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
    if (current === 'rdm') return;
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
  pageMotion.watchMedia(screen, .35, visible => {
    onScreen = visible;
    syncPreview();
  });
  document.addEventListener('visibilitychange', syncPreview);
  document.addEventListener('motionchange', () => {
    requested = pageMotion.playing;
    syncPreview();
  });
  video.addEventListener('playing', () => setPlayback(true));
  video.addEventListener('pause', () => { if (!illustrative()) setPlayback(false); });
  pageMotion.watchTime(video, () => { if (!illustrative() && current !== 'rdm') showTime(); });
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
    enlarge.setAttribute('aria-label', active ? localize('Exit enlarged video', '退出放大') : localize('Enlarge video', '放大视频'));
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
    chapters[topic].forEach(({id, title, short}) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.work = id;
      button.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + (icons[id] || icons[topic]) + '"/></svg><span></span>';
      const name = button.querySelector('span');
      name.textContent = short || title;
      name.append(document.createElement('small'));
      button.addEventListener('click', () => choose(topic, id));
      reel.append(button);
    });
    reelLabels();
  }
  function reelLabels() {
    chapters[topic].forEach(({title, caption}, i) => {
      const button = reel.children[i];
      button.querySelector('small').textContent = localize(...caption);
      button.title = title + ' · ' + localize(...caption);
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

  function sampleLabels() {
    const stills = current === 'rdm';
    const collection = stills ? comparisons : samples;
    const [, name, alt] = collection[sample];
    $('.samples span').textContent = localize(...name) + '  ' + (sample + 1) + ' / ' + collection.length;
    if (stills) {
      pair.querySelectorAll('img').forEach((image,i) => {
        image.alt = localize((i ? 'One-step iRDM' : 'Four-step teacher') + ' image of ' + alt[0],
          (i ? 'iRDM 一步生成的' : '教师模型用四步生成的') + alt[1]);
      });
    } else {
      video.setAttribute('aria-label', localize(...alt));
    }
  }
  function changeSample(direction) {
    const stills = current === 'rdm';
    const collection = stills ? comparisons : samples;
    sample = (sample + direction + collection.length) % collection.length;
    const [key] = collection[sample];
    sampleLabels();
    if (stills) {
      pair.querySelectorAll('img').forEach((image,i) => {
        image.src = 'images/rdm/' + (i ? 'student' : 'teacher') + '-' + key + '.jpg';
      });
      if (direction) pageMotion.arrive(pair, 0, 4);
      return;
    }
    resetVideo(key);
    showTime();
    if (direction) pageMotion.arrive($('.screen-content'), 0, 5);
    syncPreview();
  }
  $('.previous').addEventListener('click', () => changeSample(-1));
  $('.next').addEventListener('click', () => changeSample(1));

  const destinations = $('.destinations');
  let projectLinks;
  function setLinks(paper) {
    projectLinks = [...paper.querySelectorAll('.paper-links a')].filter(link => resources.has(link));
    const copies = projectLinks.map(link => {
      const copy = link.cloneNode(false);
      copy.removeAttribute('data-zh');
      return copy;
    });
    const details = document.createElement('a');
    details.href = '#' + paper.id;
    destinations.replaceChildren(...copies, details);
  }

  // Translate the selected project in place. Don't call select() or changeSample()
  // on a language change: both functions also load media and reset playback.
  function projectLabels() {
    const {title, short, story, alt} = activeProject;
    const paper = document.getElementById('paper-' + current);
    $('.story').textContent = localize(...story);
    const distinction = paper.querySelector('.honor')?.textContent;
    $('.byline em').textContent = distinction || '';
    $('.byline em').hidden = !distinction;
    projectLinks.forEach((link, i) => { destinations.children[i].textContent = link.textContent; });
    destinations.lastElementChild.textContent = localize('Details', '详情');
    $('#now-showing').textContent = localize('Showing ', '正在展示 ') + title;
    const stills = current === 'rdm';
    $('.samples').setAttribute('aria-label', stills
      ? localize('RDM comparisons', 'RDM 对比图') : localize('Stable Video Infinity samples', 'Stable Video Infinity 视频样例'));
    $('.previous').setAttribute('aria-label', stills
      ? localize('Previous RDM comparison', '上一组 RDM 对比图') : localize('Previous SVI video', '上一个 SVI 视频'));
    $('.next').setAttribute('aria-label', stills
      ? localize('Next RDM comparison', '下一组 RDM 对比图') : localize('Next SVI video', '下一个 SVI 视频'));
    if (illustrative()) {
      const desc = current === 'sigma'
        ? localize('Illustration of corresponding object categories being matched across two feature graphs', '在两张特征图中匹配对应的物体类别')
        : topic === 'perception'
          ? localize('Illustration of a 3D scan of a street', '街道三维扫描示意图')
          : localize('Illustration of camera viewpoints around a room', '房间周围的相机视点示意图');
      canvas.setAttribute('aria-label', desc);
      $('.media-label').textContent = title + localize(' · Concept illustration', ' · 原理示意');
    } else if (current === 'svi') {
      $('.media-label').textContent = localize('SVI · Excerpt', 'SVI · 片段');
    } else if (!stills) {
      video.setAttribute('aria-label', localize(...alt));
      $('.media-label').textContent = (short || title) + localize(' · Demo', ' · 演示');
    }
  }
  document.addEventListener('localechange', () => {
    projectLabels();
    reelLabels();
    if (current === 'svi' || current === 'rdm') sampleLabels();
    setPlayback(illustrative() ? requested && onScreen && pageMotion.playing : !video.paused);
    enlarged(document.fullscreenElement === screen || screen.classList.contains('full-window'));
    if (illustrative()) draw();
    else if (current !== 'rdm') {
      lastSecond = -1;
      showTime();
    }
  });

  function select(chapter, id) {
    const project = chapters[chapter].find(row => row.id === id) || chapters[chapter][0];
    const {id: key, title} = project;
    if (current === key) return;
    if (key === 'svi' || key === 'rdm') sample = 0;
    const oldTopic = topic;
    topic = chapter;
    current = key;
    activeProject = project;
    const paper = document.getElementById('paper-' + current);
    tabs.forEach((tab, i) => {
      const active = tab.id === topic;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active) chaptersBar.style.setProperty('--active', i);
    });
    panel.dataset.topic = topic;
    panel.setAttribute('aria-labelledby', topic);
    if (oldTopic !== topic) projectButtons();
    for (const button of reel.children) button.setAttribute('aria-pressed', String(button.dataset.work === key));
    activeButton = reel.querySelector('[aria-pressed="true"]');
    $('.project').textContent = title;
    $('.project').href = '#' + paper.id;
    $('.byline span').textContent = paper.querySelector('.paper-venue').textContent;
    setLinks(paper);
    projectLabels();
    if (oldTopic) {
      pageMotion.arrive($('.stage-copy'), 0, 8);
      pageMotion.arrive($('.screen-content'), 0, 5);
    }
    requested = pageMotion.playing;
    clock = 0;
    activeButton.style.removeProperty('--fraction');
    screen.dataset.scene = key;
    const stills = current === 'rdm';
    pair.hidden = !stills;
    $('.samples').hidden = current !== 'svi' && !stills;
    gate.hidden = current !== 'surgvista';
    $('.media-bar').hidden = !gate.hidden || stills;
    video.hidden = illustrative() || stills;
    canvas.hidden = !illustrative();
    scrub.hidden = enlarge.hidden = $('.timestamp').hidden = illustrative();
    if (stills) {
      resetVideo();
      changeSample(0);
      return;
    }
    if (illustrative()) {
      resetVideo();
      draw();
    } else {
      if (current === 'svi') {
        changeSample(0);
        return;
      }
      resetVideo(gate.hidden ? key : null);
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
  function revealChapter(always, behavior = 'auto') {
    const bar = chaptersBar.getBoundingClientRect();
    const top = document.querySelector('header').offsetHeight + 14;
    const bottom = panel.getBoundingClientRect().bottom;
    const active = $('#' + topic);
    if (!always && bottom <= innerHeight && active.getBoundingClientRect().top >= top - 16) return;
    // Keep the entire scene when it fits. On shorter screens lead with the
    // chapter names, leaving room to use the player and project selector.
    const anchor = bottom - bar.top + top + 12 <= innerHeight ? chaptersBar : active;
    anchor.scrollIntoView({block: 'start', behavior});
  }
  function followHash(behavior = 'auto') {
    const key = location.hash.slice(1);
    if (Object.hasOwn(chapters, key)) {
      select(key);
      revealChapter(true, behavior);
    } else if (key.startsWith('demo-')) {
      // Preserve the old fourth slot if an open page reloads after the update.
      const work = key === 'demo-cliff' ? 'sigma' : key.slice(5);
      if (key === 'demo-cliff') history.replaceState(null, '', '#demo-sigma');
      const found = Object.keys(chapters).find(name => chapters[name].some(row => row.id === work));
      if (found) {
        select(found, work);
        revealChapter(true, behavior);
      }
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      choose(tab.id);
      revealChapter(false);
    });
    tab.addEventListener('keydown', event => {
      const target = {ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      tabs[target].focus({preventScroll: true});
      choose(tabs[target].id);
      revealChapter(false);
    });
  });
  document.querySelector('.explore').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== '#research') history.pushState(null, '', '#research');
    select('generation');
    $('#generation').focus({preventScroll: true});
    section.scrollIntoView();
  });
  window.addEventListener('hashchange', () => followHash());
  select('generation');
  followHash('instant');

  // A reload during smooth scrolling can restore a position from the previous
  // page. Resolve explicit research links after native scroll restoration.
  const start = location.hash;
  window.addEventListener('pageshow', event => {
    if (!start || event.persisted) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (location.hash !== start) return;
      if (start === '#research' || start === '#omni-stability') {
        section.scrollIntoView({behavior: 'instant'});
      } else {
        followHash('instant');
      }
    }));
  }, {once: true});
})();
