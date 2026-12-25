// Two lightweight layers keep the portrait and text independent of the animation.
(() => {
  const hero = document.querySelector('#home');
  const portrait = hero.querySelector('.visual');
  const mode = hero.querySelector('.mode');
  const sky = document.querySelector('#sky').getContext('2d');
  const orbit = portrait.querySelector('.orrery');
  let layer = document.querySelector('#waves'), waves = layer.getContext('2d'), gpu;
  let warming = false, ready = null;
  let steps, samples, shape, ink, pendingPointer = null;
  let time = 0;
  let width, height, ratio, compact;
  const pointer = {x: 0, y: 0, targetX: 0, targetY: 0, energy: 0, active: false};
  const {sin, cos, PI} = Math;
  const bell = x => Math.exp(-x * x);
  const mix = (a, b, t) => a + (b - a) * t;

  function glow(ctx, x, y, r, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, '#ecfaff');
    gradient.addColorStop(.1, '#aadbffcc');
    gradient.addColorStop(.3, color);
    gradient.addColorStop(1, '#073eff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function drawSky() {
    // Stable positions on resize and when motion is disabled.
    let seed = 123;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const ctx = sky;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < width * height / 860; i++) {
      const x = rand() * width, y = rand() * height;
      const size = .45 + rand() ** 5 * 1.45;
      const front = !compact && x < width * .46 && y < height * .78;
      ctx.globalAlpha = (front ? .2 : .75) * (.25 + rand() * .75);
      ctx.fillStyle = rand() > .6 ? '#d5efff' : '#5493ff';
      ctx.fillRect(x, y, size, size);
      if (rand() < .032 && !front) glow(ctx, x, y, 5 + rand() * 5, '#246dff88');
    }
    const stars = compact ? [[.1,.42], [.86,.34]] : [[.04,.53], [.448,.25], [.55,.56], [.61,.212], [.914,.298], [.967,.52]];
    for (const [u,v] of stars) {
      const x = width * u, y = height * v;
      ctx.globalAlpha = .8;
      glow(ctx, x, y, 13, '#287cff55');
      ctx.fillStyle = '#b2dcff';
      ctx.fillRect(x - .45, y - 6, .9, 12);
      ctx.fillRect(x - 5, y - .45, 10, .9);
    }
    // Distant strands passing behind the subject.
    const ink = ctx.createLinearGradient(0, 0, width, 0);
    ink.addColorStop(0, '#2476f7');
    ink.addColorStop(.28, '#1131a1');
    ink.addColorStop(.5, '#2345d6');
    ink.addColorStop(.7, '#247efc');
    ink.addColorStop(1, '#754aff');
    ctx.strokeStyle = ink;
    for (let i = 0; i < 74; i++) {
      const v = i / 74;
      ctx.beginPath();
      ctx.lineWidth = .6;
      ctx.globalAlpha = .08 + .28 * rand() ** 5;
      if (!compact) {
        ctx.moveTo(0, height * (.58 + .32 * v));
        ctx.bezierCurveTo(width * .23, height * (1.13 - v * .2), width * .31, height * (1.21 - .27 * v), width * .55, height * (.54 + .24 * v));
        ctx.bezierCurveTo(width * .75, height * (.08 + .84 * v), width * .79, height * (1.12 - .58 * v), width, height * (.27 + .38 * v));
      } else {
        ctx.moveTo(0, height * (.32 + .35 * v));
        ctx.bezierCurveTo(width * .29, height * (1.1 - .23 * v), width * .73, height * (.28 + .95 * v), width, height * (.47 + .26 * v));
      }
      ctx.stroke();
    }
  }

  // Each cross-section of the ribbon has a curved surface and a brighter folded edge.
  function prepareSurface() {
    steps = Math.ceil(width / (gpu ? 3.5 : 6));
    samples = new Float32Array((steps + 1) * 4);
    shape = new Float32Array((steps + 1) * 4);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, j = i * 4;
      shape[j] = compact ? .61 + .26 * sin(u*PI) + .045 * sin(u*8) :
        .93 - .14 * bell(u/.115) + .055 * sin(u*10) - .14 * bell((u-.51)/.11) - .385 * bell((u-1.04)/.135);
      shape[j+1] = compact ? .76 - .19 * u**4 :
        .945 - .22 * bell((u-.67)/.105) - .26 * bell((u-1.05)/.12);
      shape[j+2] = u * PI * 4;
      shape[j+3] = .14 + .77 / (1 + Math.exp(23 * (.43 - u)));
    }
    if (gpu) {
      gpu.resize(width,height,ratio,compact,steps);
      return;
    }
    ink = waves.createLinearGradient(0,0,width,0);
    ink.addColorStop(0, compact ? '#328bff' : '#16358d');
    ink.addColorStop(.28, compact ? '#136dff' : '#071748');
    ink.addColorStop(.48, '#1965ff');
    ink.addColorStop(.65, '#249aff');
    ink.addColorStop(.77, '#2042ed');
    ink.addColorStop(.88, '#7762fa');
    ink.addColorStop(1, '#2f84ff');
  }
  function render() {
    const t = time * .35;
    const center = (1+pointer.x)/2;
    const lift = Math.max(-.12,Math.min(.09,(pointer.y-.48)*.18));
    for (let j = 0; j < samples.length; j += 4) {
      const phase = shape[j+2];
      const sway = .025*sin(phase + t*1.8) + .016*sin(phase*2 - t);
      const signal = pointer.energy * bell((j/(steps*4) - center)*8) * shape[j+3];
      const drift = pointer.y*.04*cos(phase + pointer.x) + pointer.x*.02 + lift*signal;
      samples[j] = shape[j] + sway + drift;
      samples[j+1] = shape[j+1] + (compact ? .06*sin(phase-.5+t) : -.05*sin(phase*1.1+t)) + drift;
      samples[j+2] = compact ? .135*sin(phase*2/PI+t*.6) : .17*sin(phase*1.22-t+1.3) + .053*cos(phase*2+t);
      samples[j+3] = signal;
    }
    if (gpu) gpu.draw(samples,time);
    else paintFallback();
  }
  function paintFallback() {
    const ctx = waves;
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = ink;
    const lines = compact ? 38 : 58;
    function path(v, band) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const j = i*4, a = samples[j], b = samples[j+1], c = samples[j+2];
        const y = band ? mix(b, a, v) - c * v * (1 - v) * 1.9 : a + c * v;
        ctx.lineTo(i * width / steps, height * y);
      }
    }
    // Light scattered around each ridge.
    for (const band of [false, true]) {
      path(0, band);
      for (const [weight, alpha] of [[62,.027], [35,.04], [16,.065], [8,.11], [3,.18], [1,.52]]) {
        ctx.globalAlpha = alpha * (band ? .65 : 1);
        ctx.lineWidth = weight;
        ctx.stroke();
      }
    }
    for (let i = 0; i < lines; i++) {
      const v = i / lines;
      ctx.lineWidth = .55;
      ctx.globalAlpha = .07 + .16 * (1 - v);
      path(v * v, true);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.globalAlpha = .22 * (1 - v);
        path(-v * .4, false);
        ctx.stroke();
      }
    }
    // Moving dotted mesh and a lighter dusting of points above the surface.
    const gap = compact ? 4 : 5;
    const count = Math.ceil(width / gap);
    for (let i = -1; i < count; i++) {
      const x = (i + time * 1.7 % 1) * gap;
      const u = x / width;
      const p = Math.max(0,u*steps), k = Math.min(steps-1,Math.floor(p)), f = p-k, j = k*4;
      const a = mix(samples[j],samples[j+4],f);
      const b = mix(samples[j+1],samples[j+5],f);
      const c = mix(samples[j+2],samples[j+6],f);
      const strength = compact ? .75 : shape[j+3]+.24*samples[j+3];
      ctx.fillStyle = u > .77 ? '#a99aff' : '#66bfff';
      ctx.globalAlpha = strength * .62;
      for (let j = 0; j < lines; j++) {
        const v = j / lines;
        const y = a + c * v + .2 * v * v;
        const size = .72 + 1.15 * (1 - v);
        ctx.fillRect(x, height * y, size, size);
      }
      ctx.globalAlpha = strength * .48;
      for (let j = 1; j < lines / 2; j++) {
        const v = j / lines;
        ctx.fillRect(x, height * (b - c * v - .34 * v * v), 1.16, 1.16);
      }
    }
    let seed = 951;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < width * 2.5; i++) {
      const u = (rand() + time * .017) % 1;
      const v = rand() - .5;
      const j = Math.floor(u * steps)*4;
      const y = samples[i%2 ? j : j+1] + samples[j+2] * v + v ** 3 * .92;
      const size = rand() ** 4 * 1.7 + .55;
      ctx.fillStyle = i % 3 ? '#68acff' : '#b3daff';
      ctx.globalAlpha = (.52 + .38 * sin(i + time * 1.4)) * (compact || u > .43 ? 1 : .27);
      ctx.fillRect(u * width, height * y, size, size);
      if (i % 97 === 0) glow(ctx, u * width, height * y, 8, '#1366ffa0');
    }
  }

  function resize() {
    const w = hero.clientWidth;
    const small = getComputedStyle(hero).getPropertyValue('--stacked').trim() === '1';
    const h = small ? portrait.offsetTop + portrait.offsetHeight * .82 + portrait.parentElement.offsetTop : hero.clientHeight;
    const dpr = Math.min(2,devicePixelRatio || 1,Math.sqrt(5500000/(w*h)));
    if (!w || !h || (w===width && h===height && dpr===ratio && compact===small)) return;
    width = w;
    height = h;
    compact = small;
    ratio = dpr;
    for (const canvas of [sky.canvas, layer]) {
      canvas.width = Math.round(width*ratio);
      canvas.height = Math.round(height*ratio);
      canvas.style.height = height + 'px';
    }
    sky.setTransform(ratio,0,0,ratio,0,0);
    waves?.setTransform(ratio,0,0,ratio,0,0);
    prepareSurface();
    drawSky();
    render();
  }
  function replaceLayer(next) {
    if (next.width !== layer.width) next.width = layer.width;
    if (next.height !== layer.height) next.height = layer.height;
    next.style.height = layer.style.height;
    layer.replaceWith(next);
    layer = next;
  }
  function fallback() {
    gpu = null;
    replaceLayer(layer.cloneNode(false));
    waves = layer.getContext('2d');
    waves.setTransform(ratio,0,0,ratio,0,0);
    prepareSurface();
    render();
  }
  // Paint immediately in 2D, compile in parallel and swap on a frame boundary.
  async function warmUp() {
    warming = true;
    if (!window.createRibbon) return;
    const canvas = layer.cloneNode(false);
    try {
      const renderer = await createRibbon(canvas);
      if (!renderer) return;
      ready = {canvas,renderer};
      canvas.addEventListener('webglcontextlost', () => {
        ready = null;
        if (layer === canvas) fallback();
      }, {once:true});
    } catch { /* The 2D renderer remains active if WebGL is unavailable. */ }
  }

  function tick(dt) {
    // Let the browser present the first frames and finish its own GPU startup first.
    if (!warming && time >= .2) warmUp();
    if (ready) {
      replaceLayer(ready.canvas);
      gpu = ready.renderer;
      waves = ready = null;
      prepareSurface();
    }
    time += dt;
    pointer.energy = mix(pointer.energy,pointer.active ? 1 : 0,1-Math.exp(-10*dt));
    if (pendingPointer) {
      const {clientX,clientY} = pendingPointer;
      pointer.targetX = clientX / width * 2 - 1;
      pointer.targetY = Math.min(1,(clientY + scrollY) / height * 2 - 1);
      pendingPointer = null;
    }
    const dx = pointer.targetX - pointer.x, dy = pointer.targetY - pointer.y;
    if (Math.abs(dx)+Math.abs(dy) > .0005) {
      const follow = 1 - Math.exp(-9 * dt);
      pointer.x += dx * follow;
      pointer.y += dy * follow;
      sky.canvas.style.transform = 'translate3d(' + pointer.x*6 + 'px,' + pointer.y*5 + 'px,0)';
      orbit.style.transform = 'translate3d(' + pointer.x*8 + 'px,' + pointer.y*9 + 'px,0)';
    }
    render();
  }
  hero.addEventListener('pointermove', event => {
    if (!pageMotion.playing || event.pointerType === 'touch') return;
    pointer.active = true;
    pendingPointer = event;
  }, {passive:true});
  function release() {
    pointer.active = false;
    pendingPointer = null;
    pointer.targetX = pointer.targetY = 0;
  }
  hero.addEventListener('pointerleave',release);
  hero.addEventListener('pointercancel',release);
  document.addEventListener('motionchange',release);
  function portraitLabel() {
    const cloud = hero.classList.contains('cloud');
    mode.querySelector('span').textContent = cloud ? localize('Photo', '照片') : localize('Point cloud', '点云');
    mode.title = cloud ? localize('Show photo', '显示照片') : localize('Show point cloud', '显示点云');
    mode.setAttribute('aria-label', mode.title);
  }
  document.addEventListener('localechange', portraitLabel);
  mode.addEventListener('click', () => {
    const cloud = hero.classList.toggle('cloud');
    mode.querySelector('use').setAttribute('href', cloud ? '#photo-icon' : '#points');
    portraitLabel();
    if (pageMotion.playing) portrait.querySelector('.photo').animate(
      [{opacity:.36, scale:1.04}, {opacity:1, scale:1}], {duration:320, easing:'cubic-bezier(.2,.8,.24,1)'});
  });
  new ResizeObserver(resize).observe(hero);
  mode.hidden = false;
  resize();
  pageMotion.watch(hero, tick);
})();

// Two smaller point fields echo the video loop and the orbits in the portrait.
document.querySelectorAll('.motif').forEach((canvas, index) => {
  const ctx = canvas.getContext('2d');
  const {sin, cos, PI} = Math;
  let time = 0;
  // Rotate a fixed set of samples. Each point's angle is shared by all 22 strands.
  const turns = index === 0 ? new Float32Array(180*5) : null;
  const globe = index === 1 ? new Float32Array(1970*3) : null;
  if (globe) {
    for (let i=0;i<1970;i++) {
      const v = i/985-1, r = Math.sqrt(1-v*v), a = i*2.39996323;
      globe[i*3] = r*cos(a);
      globe[i*3+1] = v*71;
      globe[i*3+2] = r*sin(a);
    }
  }
  function draw(dt) {
    time += dt;
    ctx.clearRect(0,0,300,210);
    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    ctx.translate(140,102);
    ctx.rotate(-.22);
    if (index === 0) {
      // A ribbon of particles follows a figure-eight in 3D.
      for (let i=0;i<180;i++) {
        const t = (i/180-time*.046)*2*PI;
        const twist = 2*t+time*.4;
        const k = i*5;
        turns[k] = cos(t);
        turns[k+1] = 44*sin(2*t);
        turns[k+2] = (sin(t)+1)/2;
        turns[k+3] = cos(twist);
        turns[k+4] = sin(twist);
      }
      for (let line = 0; line < 22; line++) {
        const a = line / 22 * 2 * PI;
        const radius = 19 + 4 * sin(a + time * .6);
        const c = radius*cos(a), s = radius*sin(a);
        ctx.fillStyle = line < 15 ? '#579dff' : '#9469ff';
        for (let k=0;k<turns.length;k+=5) {
          const z = turns[k+2];
          const x = (103 + .8*(c*turns[k+3]-s*turns[k+4]))*turns[k];
          const y = turns[k+1]+s*turns[k+3]+c*turns[k+4];
          const size = .65 + .8 * z;
          ctx.globalAlpha = .12 + .65 * z;
          ctx.fillRect(x, y, size, size);
        }
      }
    } else {
      // Fibonacci sampling keeps the globe evenly populated at every angle.
      const c = cos(time*.24), s = sin(time*.24);
      ctx.fillStyle = '#4aa8ff';
      for (let i=0;i<globe.length;i+=3) {
        const x = globe[i]*c-globe[i+2]*s, z = globe[i]*s+globe[i+2]*c;
        const d = 1.1 + z * .67;
        if (i === 3*Math.ceil(985*1.45)) ctx.fillStyle = '#7e93ff';
        ctx.globalAlpha = .36 + z * .25;
        ctx.fillRect(x*71,globe[i+1],d,d);
      }
      for (let j = 0; j < 3; j++) {
        ctx.save();
        ctx.rotate(j * .78 - .5 + sin(time * .25) * .19);
        ctx.beginPath();
        ctx.ellipse(0,0,110,37,0,0,PI*2);
        ctx.globalAlpha = .45;
        ctx.lineWidth = .8;
        ctx.strokeStyle = j === 1 ? '#ebb782' : '#76b8ff';
        ctx.stroke();
        const t = time * (.5 + j * .13) + j * PI * .7;
        ctx.beginPath();
        ctx.arc(110 * cos(t),37 * sin(t),2.7,0,PI * 2);
        ctx.fillStyle = '#def8ff';
        ctx.globalAlpha = 1;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 7;
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  canvas.width = 600;
  canvas.height = 420;
  ctx.scale(2,2);
  draw(0);
  pageMotion.watch(canvas, draw);
});
