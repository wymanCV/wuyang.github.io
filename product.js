// The embedded product demo uses the original mobile recording. Load the project site on demand.
(() => {
  const root = document.querySelector('.glimmer');
  const video = document.getElementById('mobile-demo');
  const figure = root.querySelector('.glimmer-demo');
  const controls = root.querySelector('.glimmer-controls');
  const play = controls.querySelector('.glimmer-play');
  const enlarge = controls.querySelector('.glimmer-enlarge');
  const scrub = controls.querySelector('input');
  const timestamp = controls.querySelector('.glimmer-time');
  const launch = root.querySelector('.glimmer-open');
  const dialog = document.getElementById('glimmer-viewer');
  const mount = dialog.querySelector('.glimmer-window');
  let visible = false, requested = pageMotion.playing, pendingSeek = null;

  const time = seconds => Math.floor(seconds/60) + ':' + String(Math.floor(seconds%60)).padStart(2,'0');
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
      ? localize('Play mobile demo', '播放手机演示') : localize('Pause mobile demo', '暂停手机演示'));
    play.querySelector('use').setAttribute('href', video.paused ? '#play' : '#pause');
  }
  function sync() {
    if ((!visible && document.fullscreenElement !== figure) || document.hidden || dialog.open || !requested) {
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
      ? localize('Exit full screen', '退出全屏') : localize('Enlarge mobile demo', '全屏查看手机演示'));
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
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('motionchange', () => {
    requested = pageMotion.playing;
    sync();
  });

  // Keep ordinary link behavior for modifier keys, no scripts or no dialog API.
  if (dialog.showModal) {
    launch.setAttribute('aria-haspopup', 'dialog');
    launch.setAttribute('aria-controls', dialog.id);
    let timer;
    launch.addEventListener('click', event => {
      if (event.metaKey || event.altKey || event.shiftKey || event.ctrlKey) return;
      event.preventDefault();
      const frame = document.createElement('iframe');
      frame.title = localize('Glimmer project website, Ant Group', '蚂蚁集团 Glimmer 项目主页');
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads');
      frame.allow = "fullscreen; microphone 'none'; camera 'none'";
      frame.referrerPolicy = 'no-referrer';
      const notice = document.createElement('p');
      notice.setAttribute('role', 'status');
      notice.textContent = localize('Opening Glimmer…', '正在打开 Glimmer…');
      frame.addEventListener('load', () => {
        clearTimeout(timer);
        notice.remove();
      }, {once: true});
      timer = setTimeout(() => {
        notice.textContent = localize('Still loading. Use “Open separately” to visit Glimmer directly.',
          '仍在加载。也可以选择“在新窗口打开”，直接访问 Glimmer。');
      }, 9000);
      dialog.showModal();
      sync();
      frame.src = launch.href;
      // The cover paints before the embedded page finishes loading its media.
      mount.replaceChildren(notice, frame);
      pageMotion.arrive(dialog, 0, 12);
    });
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      clearTimeout(timer);
      mount.replaceChildren();
      launch.focus({preventScroll: true});
      sync();
    });
  }

  const sky = root.querySelector('canvas');
  const ctx = sky.getContext('2d');
  if (!ctx) return;
  const compact = matchMedia('(max-width: 760px)');
  let w, h, ink, t = 0, active = false, inputX = .4, inputY = .55, px = .4, py = .55, energy = 0;
  let pointer = null;
  const {sin, cos, exp, PI} = Math;
  const dots = Array.from({length: 370}, () => [Math.random(), Math.random(), Math.random()]);
  const colors = ['#75ffd5', '#73dfff', '#a5aaff', '#efb6ff'];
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
    if(energy>.03) star(px*w,line(px),12*energy,'#abebff');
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
    ink = ctx.createLinearGradient(0, 0, w, 0);
    colors.forEach((c, i) => ink.addColorStop(i / 3, c));
    draw(0);
  }).observe(sky);
  pageMotion.watch(sky, draw);
})();
