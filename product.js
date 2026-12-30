// The two products share a stage and a project viewer. Each recording keeps its own position.
(() => {
  const section = document.getElementById('product');
  const root = section.querySelector('.glimmer');
  const tabs = section.querySelector('.product-tabs');
  const buttons = [...tabs.querySelectorAll('button')];
  const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  const site = section.querySelector('.more');
  const dialog = document.getElementById('glimmer-viewer');
  const mount = dialog.querySelector('.glimmer-window');
  const time = seconds => Math.floor(seconds/60) + ':' + String(Math.floor(seconds%60)).padStart(2,'0');

  function createPlayer(panel) {
    const video = panel.querySelector('video');
    const figure = panel.querySelector('figure');
    const controls = panel.querySelector('.glimmer-controls');
    const play = controls.querySelector('.glimmer-play');
    const enlarge = controls.querySelector('.glimmer-enlarge');
    const scrub = controls.querySelector('input');
    const timestamp = controls.querySelector('.glimmer-time');
    const demo = () => video.id === 'mobile-demo'
      ? localize('mobile demo', '手机演示') : localize('EvoFX demo', 'EvoFX 演示');
    let visible = false, requested = pageMotion.playing, pendingSeek = null;
    // Avoid flashing a loading indicator on a cached frame or a quick seek.
    let buffering;
    function waiting() {
      buffering ??= setTimeout(() => controls.setAttribute('aria-busy', 'true'), 400);
    }
    function buffered() {
      clearTimeout(buffering);
      buffering = null;
      controls.removeAttribute('aria-busy');
    }
    video.addEventListener('waiting', waiting);
    video.addEventListener('seeking', waiting);
    for (const event of ['playing', 'canplay', 'pause', 'error', 'emptied']) video.addEventListener(event, buffered);
    video.addEventListener('seeked', () => { if (video.paused) buffered(); });
    let lastSecond = -1, lastDuration = -1;
    function updateTime() {
      const duration = video.duration || Number(scrub.max);
      const current = pendingSeek ?? video.currentTime;
      scrub.value = current;
      scrub.style.setProperty('--position', current / duration * 100 + '%');
      if (Math.floor(current) === lastSecond && duration === lastDuration) return;
      lastSecond = Math.floor(current);
      lastDuration = duration;
      timestamp.textContent = time(current) + ' / ' + time(duration);
      scrub.setAttribute('aria-valuetext', time(current) + localize(' of ', '，总时长 ') + time(duration));
    }
    function updatePlayButton() {
      play.setAttribute('aria-label', video.paused
        ? localize('Play ', '播放') + demo() : localize('Pause ', '暂停') + demo());
      play.querySelector('use').setAttribute('href', video.paused ? '#play' : '#pause');
    }
    function sync() {
      if (panel.inert || (!visible && document.fullscreenElement !== figure) || document.hidden || dialog.open || !requested) {
        buffered();
        video.pause();
      } else {
        video.play().catch(updatePlayButton);
      }
    }
    function toggleVideo() {
      requested = video.paused;
      sync();
    }
    video.controls = false;
    controls.hidden = false;
    play.addEventListener('click', toggleVideo);
    video.addEventListener('click', toggleVideo);
    video.addEventListener('play', updatePlayButton);
    video.addEventListener('pause', updatePlayButton);
    pageMotion.watchTime(video, updateTime);
    video.addEventListener('loadedmetadata', () => {
      scrub.max = video.duration;
      if (pendingSeek !== null) {
        video.currentTime = pendingSeek;
        pendingSeek = null;
      }
      updateTime();
    });
    scrub.addEventListener('input', () => {
      if (video.readyState) video.currentTime = scrub.valueAsNumber;
      else {
        pendingSeek = scrub.valueAsNumber;
        waiting();
        video.preload = 'auto';
      }
      updateTime();
    });
    updateTime();
    enlarge.addEventListener('click', async () => {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (figure.requestFullscreen) {
        try { await figure.requestFullscreen(); return; } catch { /* Native playback fallback. */ }
      }
      if (video.webkitEnterFullscreen && video.readyState) {
        try { video.webkitEnterFullscreen(); return; } catch { /* Offer the direct recording. */ }
      }
      window.open(video.src, '_blank', 'noopener');
    });
    function fullscreenLabel() {
      const expanded = document.fullscreenElement === figure;
      enlarge.setAttribute('aria-label', expanded
        ? localize('Exit full screen', '退出全屏') : localize('Enlarge ', '全屏查看') + demo());
      enlarge.querySelector('path').setAttribute('d', expanded
        ? 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5' : 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5');
    }
    document.addEventListener('fullscreenchange', fullscreenLabel);
    document.addEventListener('localechange', () => {
      lastSecond = -1;
      updateTime();
      updatePlayButton();
      fullscreenLabel();
    });
    pageMotion.watchMedia(video, .28, onScreen => {
      visible = onScreen;
      // Warm only the neighboring poster when a visitor reaches Products.
      if (visible && !panel.inert) preparePoster(1 - selected);
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('motionchange', () => {
      requested = pageMotion.playing;
      sync();
    });
    return sync;
  }

  const players = panels.map(createPlayer);
  const syncPlayers = () => players.forEach(sync => sync());
  let selected = 0;
  function labelSite() {
    const name = buttons[selected].textContent;
    site.setAttribute('aria-label', localize('Open ' + name + ' project site', '打开 ' + name + ' 项目主页'));
  }
  document.addEventListener('localechange', labelSite);

  // Keep ordinary link behavior for modifier keys, no scripts or no dialog API.
  if (dialog.showModal) {
    let timer, opener;
    for (const launch of root.querySelectorAll('.glimmer-open')) {
      launch.setAttribute('aria-haspopup', 'dialog');
      launch.setAttribute('aria-controls', dialog.id);
      launch.addEventListener('click', event => {
        if (event.metaKey || event.altKey || event.shiftKey || event.ctrlKey) return;
        event.preventDefault();
        opener = launch;
        const name = buttons[selected].textContent;
        const frame = document.createElement('iframe');
        frame.title = name + localize(' project website, Ant Group', ' 项目主页，蚂蚁集团');
        frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads');
        frame.allow = "fullscreen; microphone 'none'; camera 'none'";
        frame.referrerPolicy = 'no-referrer';
        const notice = document.createElement('p');
        notice.setAttribute('role', 'status');
        notice.textContent = localize('Opening ', '正在打开 ') + name + '…';
        frame.addEventListener('load', () => {
          clearTimeout(timer);
          notice.remove();
        }, {once: true});
        timer = setTimeout(() => {
          notice.textContent = localize('Still loading. Use “Open separately” to visit the site directly.',
            '仍在加载。也可以选择“在新窗口打开”，直接访问项目主页。');
        }, 9000);
        dialog.querySelector('h2 span').textContent = name;
        dialog.querySelector('h2 use').setAttribute('href', buttons[selected].querySelector('use').getAttribute('href'));
        dialog.querySelector('a').href = launch.href;
        dialog.showModal();
        syncPlayers();
        frame.src = launch.href;
        mount.replaceChildren(notice, frame);
        pageMotion.arrive(dialog, 0, 12);
      });
    }
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      clearTimeout(timer);
      mount.replaceChildren();
      opener.focus({preventScroll: true});
      syncPlayers();
    });
  }

  // With two products, dragging either way reveals the other one. Only move the panels,
  // leaving the backdrop and the section's dimensions in place.
  const translate = fraction => 'translate3d(' + (fraction * 100) + '%,0,0)';
  let pendingLink;
  function shareSelection() {
    // Coalesce changes within a frame and leave any intervening navigation alone.
    cancelAnimationFrame(pendingLink);
    const before = location.hash;
    pendingLink = requestAnimationFrame(() => {
      const hash = selected ? '#product-evofx' : '#product';
      if (before === location.hash && hash !== before) history.replaceState(history.state, '', hash);
    });
  }
  function preparePoster(index) {
    const video = panels[index].querySelector('video');
    if (video.style.backgroundImage) return;
    if (!video.poster) video.poster = video.dataset.poster;
    // WebKit can remove the native poster as soon as play() is requested.
    video.style.backgroundImage = 'url("' + video.poster + '")';
  }
  function move(panel, from, to, duration) {
    panel.style.transform = '';
    panel.getAnimations().forEach(animation => animation.cancel());
    if (!pageMotion.playing || !duration) return;
    panel.animate([
      {transform: translate(from), visibility: 'visible'},
      {transform: translate(to), visibility: 'visible'}
    ], {duration, easing: 'cubic-bezier(.2,.75,.22,1)'});
  }
  function select(index, direction = selected - index, offset = 0, share = true) {
    const previous = panels[selected];
    const incoming = panels[1 - selected];
    const changed = selected !== index;
    const duration = changed ? 430 - Math.abs(offset) * 220 : 250;
    if (direction) {
      move(previous, offset, changed ? direction : 0, duration);
      move(incoming, offset - direction, changed ? 0 : -direction, duration);
    }
    if (!changed && root.dataset.product) return;
    const transferFocus = previous.contains(document.activeElement) || tabs.contains(document.activeElement);
    selected = index;
    preparePoster(index);
    root.dataset.product = index ? 'evofx' : 'glimmer';
    panels.forEach((panel, i) => {
      panel.inert = i !== selected;
      buttons[i].setAttribute('aria-selected', String(i === selected));
      buttons[i].tabIndex = i === selected ? 0 : -1;
    });
    site.href = panels[index].querySelector('.glimmer-open').href;
    labelSite();
    if (transferFocus) buttons[index].focus({preventScroll: true});
    syncPlayers();
    if (share) shareSelection();
    root.dispatchEvent(new Event('productchange'));
  }
  tabs.hidden = false;
  function followLink() {
    select(location.hash === '#product-evofx' ? 1 : 0, 0, 0, false);
  }
  followLink();
  window.addEventListener('hashchange', () => {
    if (location.hash === '#product-evofx' || location.hash === '#product') {
      followLink();
      if (location.hash === '#product-evofx') section.scrollIntoView({block: 'start'});
    }
  });
  // Following the same fragment twice skips hashchange. Keep the tabs above the demo in view.
  document.querySelector('a[href="#product-evofx"]').addEventListener('click', event => {
    if (location.hash !== '#product-evofx' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    section.scrollIntoView({block: 'start'});
  });
  buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  tabs.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    select(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - selected);
  });

  let drag;
  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || document.fullscreenElement ||
        event.target.closest('.glimmer-controls, a, button')) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, start: event.timeStamp, offset: 0};
  });
  root.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.width) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) { drag = null; return; }
      drag.width = root.clientWidth;
      root.setPointerCapture(event.pointerId);
      if (!pageMotion.playing) return;
      preparePoster(1 - selected);
      root.classList.add('dragging');
      for (const panel of panels) panel.getAnimations().forEach(animation => animation.cancel());
    }
    drag.offset = Math.max(-1, Math.min(1, dx / drag.width));
    if (pageMotion.playing) {
      panels[selected].style.transform = translate(drag.offset);
      panels[1 - selected].style.transform = translate(drag.offset - (dx < 0 ? -1 : 1));
    }
  });
  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (event.type === 'lostpointercapture' && event.target !== root) return;
    const {width, start, x, offset} = drag;
    drag = null;
    if (!width) return;
    root.classList.remove('dragging');
    const dx = event.clientX - x;
    const distance = Math.abs(dx);
    const pass = event.type === 'pointerup' && (distance > Math.min(96, width * .16)
      || (distance > 25 && distance > .48 * (event.timeStamp - start)));
    select(pass ? 1 - selected : selected, Math.sign(offset || dx) || 1, offset);
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) root.addEventListener(name, finishDrag);

  // A trackpad flick can produce many decaying wheel events. Count a single change per gesture.
  let wheelEnd = 0, travel = 0, switched = false;
  root.addEventListener('wheel', event => {
    if (event.ctrlKey || document.fullscreenElement || event.target.closest('.glimmer-controls')) return;
    if (event.timeStamp - wheelEnd > 190) { travel = 0; switched = false; }
    // Keep the diagonal tail of a horizontal flick from nudging the page vertically.
    if (!event.deltaX || Math.abs(event.deltaY) > Math.abs(event.deltaX) * (switched ? 1.5 : .7)) return;
    event.preventDefault();
    wheelEnd = event.timeStamp;
    travel += event.deltaX * (event.deltaMode === 0 ? 1 : 16);
    if (!switched && Math.abs(travel) >= 42) {
      switched = true;
      select(1 - selected, -Math.sign(travel));
    }
  }, {passive: false});

  const sky = root.querySelector('canvas');
  const ctx = sky.getContext('2d');
  if (!ctx) return;
  const compact = matchMedia('(max-width: 760px)');
  let w, h, ink, t = 0, active = false, inputX = .4, inputY = .55, px = .4, py = .55, energy = 0;
  let pointer = null;
  const {sin, cos, exp, PI} = Math;
  const dots = Array.from({length: 370}, () => [Math.random(), Math.random(), Math.random()]);
  let colors;
  function palette() {
    colors = selected
      ? ['#ffdb9b', '#ff8953', '#ff716e', '#f39cdb']
      : ['#75ffd5', '#73dfff', '#a5aaff', '#efb6ff'];
    ink = ctx.createLinearGradient(0, 0, w, 0);
    colors.forEach((c, i) => ink.addColorStop(i / 3, c));
    draw(0);
  }
  root.addEventListener('productchange', () => { if (w) palette(); });
  const segments = 230;
  const bands = Array.from({length: 45}, (_, i) => {
    const spread = (i - 22) / 22;
    return {spread, offset: sin(spread * .52), scale: cos(spread * .52), y: new Float32Array(segments + 1)};
  });
  const center = bands[22].y;
  function trace(y) {
    ctx.beginPath();
    ctx.moveTo(0, y[0]);
    for (let i = 1; i <= segments; i++) ctx.lineTo(w * i / segments, y[i]);
    ctx.stroke();
  }
  function line(u, y = center) {
    const index = Math.max(0, Math.min(segments, u * segments));
    const i = Math.min(segments - 1, Math.floor(index));
    return y[i] + (index - i) * (y[i + 1] - y[i]);
  }
  function star(x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    const light = ctx.createRadialGradient(0,0,0,0,0,r*4.5);
    light.addColorStop(0,color+'b0'); light.addColorStop(.26,color+'35'); light.addColorStop(1,color+'00');
    ctx.fillStyle = light;
    ctx.fillRect(-5*r,-5*r,10*r,10*r);
    ctx.fillStyle = '#f4fffe';
    ctx.beginPath();
    ctx.moveTo(0,-r);
    for (let i=0;i<4;i++) {
      ctx.quadraticCurveTo(r*.05,-r*.04,r,0);
      ctx.rotate(PI/2);
    }
    ctx.fill();
    ctx.restore();
  }
  function draw(dt) {
    if (!w || !h || dialog.open || document.fullscreenElement) return;
    t += dt;
    // Coalesce high-frequency pointer events into one layout read per displayed frame.
    if (pointer) {
      const box = sky.getBoundingClientRect();
      inputX = (pointer.clientX - box.left) / box.width;
      inputY = (pointer.clientY - box.top) / box.height;
      pointer = null;
      if (energy < .01) { px = inputX; py = inputY; }
    }
    const follow = 1 - exp(-dt * 28);
    px += (inputX - px) * follow;
    py += (inputY - py) * follow;
    energy += ((active ? 1 : 0) - energy) * (1 - exp(-dt * 14));
    ctx.clearRect(0,0,w,h);
    const small = compact.matches;
    const maxAmp = small ? Math.min(54, w*.1) : Math.min(h*.23,w*.14);
    const base = small ? h*.46 : h*.74;
    // Share each column's wave and cursor displacement across all 45 paths and their particles.
    const lift = energy * (py * h - base) * .62;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const axis = base + maxAmp * .76 * sin(u*7.4 - .94 + t*.25) + lift * exp(-46 * (u-px)**2);
      const slope = maxAmp * (.63*cos(u*9 - t*.29) + .24*sin(u*20 + t*.82));
      const phase = u*13 + t*.33;
      const a = maxAmp * .31 * sin(phase), b = maxAmp * .31 * cos(phase);
      for (const band of bands) {
        band.y[i] = axis + slope * band.spread + a * band.scale + b * band.offset;
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const [x,y,z] of dots) {
      const u = (x+t*.004*(.5+z))%1;
      ctx.globalAlpha = (.22+.18*sin(t*1.5+x*153))*z;
      ctx.fillStyle = colors[Math.floor(x*4)];
      ctx.fillRect(w*u,h*y,1+z,1+z);
    }
    ctx.strokeStyle = ink;
    for (const band of bands) {
      ctx.globalAlpha = band.spread === 0 ? .73 : .2 - .12 * Math.abs(band.spread);
      ctx.lineWidth = band.spread === 0 ? 1.35 : .54;
      trace(band.y);
    }
    ctx.lineWidth = 10;
    ctx.globalAlpha = .034;
    trace(center);
    ctx.fillStyle = ink;
    for (const [x,y,z] of dots) {
      const u=(x+t*(.013+z*.012))%1;
      ctx.globalAlpha=.3+.26*sin(t*1.8+y*127);
      ctx.fillRect(w*u,line(u,bands[Math.round(y*44)].y)+sin(40*x+t)*maxAmp*.09,1+z,1+z);
    }
    ctx.globalAlpha = 1;
    for(const [i,origin] of [.012,.395,.5,.946].entries()) {
      const u=origin+.047*sin(t*.32+i*2);
      star(u*w,line(u), (small ? 5 : 8)*(1+.38*sin(i+t*1.4)),colors[i]);
    }
    if(energy>.03) star(px*w,line(px),12*energy,selected ? '#ffad7e' : '#abebff');
    ctx.globalCompositeOperation='source-over';
  }
  root.addEventListener('pointermove', e => {
    if (e.pointerType==='touch' || !pageMotion.playing) return;
    pointer = e;
    active = true;
  }, {passive: true});
  function release() {
    pointer = null;
    active = false;
  }
  root.addEventListener('pointerleave', release);
  root.addEventListener('pointercancel', release);
  new ResizeObserver(() => {
    const ratio=Math.min(2,devicePixelRatio || 1);
    w=sky.clientWidth; h=sky.clientHeight;
    sky.width=Math.round(w*ratio); sky.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    palette();
  }).observe(sky);
  pageMotion.watch(sky, draw);
})();
