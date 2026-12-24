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
  function updateTime() {
    const duration = video.duration || Number(scrub.max);
    const current = pendingSeek ?? video.currentTime;
    scrub.value = current;
    scrub.style.setProperty('--position', current / duration * 100 + '%');
    timestamp.textContent = time(current) + ' / ' + time(duration);
    scrub.setAttribute('aria-valuetext', time(current) + ' of ' + time(duration));
  }
  function updatePlayButton() {
    play.setAttribute('aria-label', video.paused ? 'Play mobile demo' : 'Pause mobile demo');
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
  video.addEventListener('timeupdate', updateTime);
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
  document.addEventListener('fullscreenchange', () => {
    const expanded = document.fullscreenElement === figure;
    enlarge.setAttribute('aria-label', expanded ? 'Exit full screen' : 'Enlarge mobile demo');
    enlarge.querySelector('path').setAttribute('d', expanded
      ? 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5' : 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5');
  });
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].intersectionRatio >= .28;
    sync();
  }, {threshold: [0,.28]}).observe(video);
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
      frame.title = 'Glimmer project website, Ant Group';
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads');
      frame.allow = "fullscreen; microphone 'none'; camera 'none'";
      frame.referrerPolicy = 'no-referrer';
      const notice = document.createElement('p');
      notice.setAttribute('role', 'status');
      notice.textContent = 'Opening Glimmer…';
      frame.addEventListener('load', () => {
        clearTimeout(timer);
        notice.remove();
      }, {once: true});
      timer = setTimeout(() => {
        notice.textContent = 'Still loading. Use “Open separately” to visit Glimmer directly.';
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
  let w, h, t = 0, active = false, inputX = .4, inputY = .55, px = .4, py = .55, energy = 0;
  const {sin, cos, exp, PI} = Math;
  const dots = Array.from({length: 370}, () => [Math.random(), Math.random(), Math.random()]);
  const colors = ['#75ffd5', '#73dfff', '#a5aaff', '#efb6ff'];
  const grad = () => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    colors.forEach((c, i) => g.addColorStop(i / 3, c));
    return g;
  };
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
    if (!w || !h || dialog.open) return;
    t += dt;
    px += (inputX-px)*.15; py += (inputY-py)*.15;
    energy += ((active ? 1 : 0)-energy)*.13;
    ctx.clearRect(0,0,w,h);
    const small = compact.matches;
    const maxAmp = small ? Math.min(54, w*.1) : Math.min(h*.23,w*.14);
    const base = small ? h*.46 : h*.74;
    const line = (u, j=0) => base + maxAmp * (
      .76*sin(u*7.4-.94+t*.25) + .31*sin(u*13+t*.33+j*.52)
      + .63*j*cos(u*9-t*.29) + .24*j*sin(u*20+t*.82)
    ) + energy*(py*h-base)*.62*exp(-((u-px)**2)*46);
    ctx.globalCompositeOperation = 'lighter';
    for (const [x,y,z] of dots) {
      const u = (x+t*.004*(.5+z))%1;
      ctx.globalAlpha = (.22+.18*sin(t*1.5+x*153))*z;
      ctx.fillStyle = colors[Math.floor(x*4)];
      ctx.fillRect(w*u,h*y,1+z,1+z);
    }
    ctx.strokeStyle = grad();
    const step = Math.max(3,w/230);
    for (let i=-22;i<=22;i++) {
      const spread = i/22;
      ctx.globalAlpha = i===0 ? .73 : .2-.12*Math.abs(spread);
      ctx.lineWidth = i===0 ? 1.35 : .54;
      ctx.beginPath();
      for (let x=0;x<w+step;x+=step) ctx.lineTo(x,line(x/w,spread));
      ctx.stroke();
    }
    ctx.lineWidth = 10;
    ctx.globalAlpha = .034;
    ctx.strokeStyle = grad();
    ctx.beginPath();
    for (let x=0;x<w+step;x+=step) ctx.lineTo(x,line(x/w));
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    for (const [x,y,z] of dots) {
      const u=(x+t*(.013+z*.012))%1;
      ctx.globalAlpha=.3+.26*sin(t*1.8+y*127);
      ctx.fillRect(w*u,line(u,(y-.5)*1.95)+sin(40*x+t)*maxAmp*.09,1+z,1+z);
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
    const box=sky.getBoundingClientRect();
    inputX=(e.clientX-box.left)/box.width;
    inputY=(e.clientY-box.top)/box.height;
    active=true;
  });
  root.addEventListener('pointerleave', () => { active=false; });
  new ResizeObserver(() => {
    const ratio=Math.min(2,devicePixelRatio || 1);
    w=sky.clientWidth; h=sky.clientHeight;
    sky.width=Math.round(w*ratio); sky.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw(0);
  }).observe(sky);
  pageMotion.watch(sky, draw);
})();
