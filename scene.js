// Two lightweight layers keep the portrait and text independent of the animation.
(() => {
  const hero = document.querySelector('#home');
  const portrait = hero.querySelector('.visual');
  const mode = hero.querySelector('.mode');
  const sky = document.querySelector('#sky').getContext('2d');
  const waves = document.querySelector('#waves').getContext('2d');
  let time = 0;
  let width, height, ratio, compact;
  const pointer = {x: 0, y: 0, targetX: 0, targetY: 0};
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
  function surface(u) {
    const t = time * .35;
    const phase = u * PI * 4;
    const sway = .025 * sin(phase + t * 1.8) + .016 * sin(phase * 2 - t);
    const drift = pointer.y * .04 * cos(phase + pointer.x) + pointer.x * .02;
    if (compact) {
      return [
        .61 + .26 * sin(u * PI) + .045 * sin(u * 8) + sway + drift,
        .76 + .06 * sin(phase - .5 + t) - .19 * u ** 4 + drift,
        .135 * sin(u * 8 + t * .6)
      ];
    }
    return [
      .93 - .14 * bell(u / .115) + .055 * sin(u * 10) - .14 * bell((u - .51) / .11)
        - .385 * bell((u - 1.04) / .135) + sway + drift,
      .945 - .05 * sin(phase * 1.1 + t) - .22 * bell((u - .67) / .105)
        - .26 * bell((u - 1.05) / .12) + drift,
      .17 * sin(phase * 1.22 - t + 1.3) + .053 * cos(phase * 2 + t)
    ];
  }

  function render() {
    const ctx = waves;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    const ink = ctx.createLinearGradient(0, 0, width, 0);
    ink.addColorStop(0, compact ? '#328bff' : '#16358d');
    ink.addColorStop(.28, compact ? '#136dff' : '#071748');
    ink.addColorStop(.48, '#1965ff');
    ink.addColorStop(.65, '#249aff');
    ink.addColorStop(.77, '#2042ed');
    ink.addColorStop(.88, '#7762fa');
    ink.addColorStop(1, '#2f84ff');
    ctx.strokeStyle = ink;
    const steps = Math.ceil(width / 6);
    const lines = compact ? 38 : 58;
    const samples = Array.from({length: steps + 1}, (_, i) => surface(i / steps));
    function path(v, band) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const [a,b,c] = samples[i];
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
      const [a,b,c] = surface(u);
      const strength = compact ? .75 : .14 + .77 / (1 + Math.exp(23 * (.43 - u)));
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
      const [a,b,c] = samples[Math.floor(u * steps)];
      const y = (i % 2 ? a : b) + c * v + v ** 3 * .92;
      const size = rand() ** 4 * 1.7 + .55;
      ctx.fillStyle = i % 3 ? '#68acff' : '#b3daff';
      ctx.globalAlpha = (.52 + .38 * sin(i + time * 1.4)) * (compact || u > .43 ? 1 : .27);
      ctx.fillRect(u * width, height * y, size, size);
      if (i % 97 === 0) glow(ctx, u * width, height * y, 8, '#1366ffa0');
    }
  }

  function resize() {
    width = hero.clientWidth;
    compact = getComputedStyle(hero).getPropertyValue('--stacked').trim() === '1';
    height = compact ? portrait.offsetTop + portrait.offsetHeight * .82 + portrait.parentElement.offsetTop : hero.clientHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    for (const ctx of [sky, waves]) {
      ctx.canvas.width = Math.round(width * ratio);
      ctx.canvas.height = Math.round(height * ratio);
      ctx.canvas.style.height = height + 'px';
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    drawSky();
    render();
  }
  function tick(dt) {
    time += dt;
    pointer.x = mix(pointer.x, pointer.targetX, .08);
    pointer.y = mix(pointer.y, pointer.targetY, .08);
    sky.canvas.style.transform = 'translate(' + pointer.x * 6 + 'px, ' + pointer.y * 5 + 'px)';
    portrait.style.setProperty('--drift-x', pointer.x * 8 + 'px');
    portrait.style.setProperty('--drift-y', pointer.y * 9 + 'px');
    render();
  }
  hero.addEventListener('pointermove', event => {
    if (!pageMotion.playing || event.pointerType === 'touch') return;
    pointer.targetX = event.clientX / width * 2 - 1;
    pointer.targetY = (event.clientY - hero.getBoundingClientRect().top) / height * 2 - 1;
  });
  hero.addEventListener('pointerleave', () => { pointer.targetX = pointer.targetY = 0; });
  mode.addEventListener('click', () => {
    const cloud = hero.classList.toggle('cloud');
    mode.querySelector('use').setAttribute('href', cloud ? '#photo-icon' : '#points');
    mode.querySelector('span').textContent = cloud ? 'Photo' : 'Point cloud';
    mode.setAttribute('aria-label', cloud ? 'Show photo' : 'Show point cloud');
    mode.title = mode.getAttribute('aria-label');
    if (pageMotion.playing) portrait.querySelector(".photo").animate([{opacity: .3, filter: 'blur(4px)'}, {opacity: 1, filter: 'blur(0)'}], {duration: 390});
  });
  new ResizeObserver(resize).observe(hero);
  mode.hidden = false;
  resize();
  pageMotion.watch(hero, tick);
  new IntersectionObserver(([entry]) => {
    hero.classList.toggle('paused', !entry.isIntersecting);
  }).observe(hero);
})();

// Two smaller point fields echo the video loop and the orbits in the portrait.
document.querySelectorAll('.motif').forEach((canvas, index) => {
  const ctx = canvas.getContext('2d');
  const {sin, cos, PI} = Math;
  let time = 0;
  function draw(dt) {
    if (!canvas.clientWidth) return;
    time += dt;
    ctx.clearRect(0,0,300,210);
    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    ctx.translate(140,102);
    ctx.rotate(-.22);
    if (index === 0) {
      // A ribbon of particles follows a figure-eight in 3D.
      for (let line = 0; line < 22; line++) {
        const a = line / 22 * 2 * PI;
        const radius = 19 + 4 * sin(a + time * .6);
        ctx.fillStyle = line < 15 ? '#579dff' : '#9469ff';
        for (let i = 0; i < 180; i++) {
          const t = (i / 180 - time * .046) * 2 * PI;
          const twist = a + 2 * t + time * .4;
          const z = (sin(t) + 1) / 2;
          const x = (103 + .8 * radius * cos(twist)) * cos(t);
          const y = 44 * sin(2 * t) + radius * sin(twist);
          const size = .65 + .8 * z;
          ctx.globalAlpha = .12 + .65 * z;
          ctx.fillRect(x, y, size, size);
        }
      }
    } else {
      // Fibonacci sampling keeps the globe evenly populated at every angle.
      for (let i = 0; i < 1970; i++) {
        const v = i / 985 - 1;
        const a = i * 2.39996323 + time * .24;
        const r = Math.sqrt(1 - v * v);
        const x = r * cos(a), z = r * sin(a);
        const d = 1.1 + z * .67;
        ctx.fillStyle = v > .45 ? '#7e93ff' : '#4aa8ff';
        ctx.globalAlpha = .36 + z * .25;
        ctx.fillRect(x * 71, v * 71, d, d);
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
