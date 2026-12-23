// The drawings and the chapter controls share one coordinate system.
// Switch lenses to see the same scene as observations, a model and a prediction.
(() => {
  const root = document.querySelector('.overview');
  const question = root.querySelector('.question');
  const lens = root.querySelector('.lens');
  const choices = [...lens.querySelectorAll('button')];
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const captions = tabs.map(tab => tab.querySelector('small'));
  const headings = [question, ...captions];
  const models = [
    'One world model connects all three abilities. New observations help it correct its predictions.',
    'Track objects across views.',
    'Infer the layout of a scene.',
    'Keep a world coherent over time.'
  ];
  // Both sets occupy one grid cell so a lens change never moves the controls.
  headings.forEach((el, i) => {
    const world = document.createElement('span');
    world.textContent = el.textContent;
    const model = document.createElement('span');
    model.textContent = models[i];
    model.setAttribute('aria-hidden', 'true');
    el.replaceChildren(world,model);
  });
  const canvas = root.querySelector('#cosmology');
  const ctx = canvas.getContext('2d');
  const {PI, sin, cos, hypot, sqrt, min, max, abs, floor} = Math;
  const tau = 2 * PI;
  const clamp = x => min(1, max(0, x));
  const mix = (x, y, t) => x + t * (y - x);
  let t = 0, view = 0, layer = 0, width, height, scale, gap, dpr;
  let hovered = -1;
  const energy = [0, 0, 0];

  function changeLens(index) {
    if (view === index) return;
    view = index;
    root.classList.toggle('model', !!view);
    choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === view)));
    root.querySelector('.eyebrow').textContent = view ? 'Toward Omni-Stability' : 'Research overview';
    headings.forEach((el, i) => {
      el.children[1-view].setAttribute('aria-hidden', 'true');
      el.children[view].removeAttribute('aria-hidden');
      pageMotion.arrive(el.children[view], i * 38, 4);
    });
    if (!pageMotion.playing && width) draw(0);
  }
  choices.forEach((button, i) => button.addEventListener('click', () => {
    changeLens(i);
    if (location.hash === '#research' || location.hash === '#omni-stability') {
      history.replaceState(null, '', i ? '#omni-stability' : '#research');
    }
    if (root.getBoundingClientRect().bottom > innerHeight) {
      root.scrollIntoView({block: 'start'});
    }
  }));
  lens.hidden = false;
  function fromLink() {
    if (location.hash === '#omni-stability') changeLens(1);
    if (location.hash === '#research') changeLens(0);
  }
  window.addEventListener('hashchange', fromLink);
  document.querySelectorAll('a[href="#omni-stability"],a[href="#research"]').forEach(a => {
    a.addEventListener('click', e => {
      if (!(e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)) changeLens(a.hash === '#research' ? 0 : 1);
    });
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hovered = i; });
    tab.addEventListener('pointerleave', () => { hovered = -1; });
    tab.addEventListener('focus', () => { if (tab.matches(':focus-visible')) hovered = i; });
    tab.addEventListener('blur', () => { hovered = -1; });
  });

  // Precompute the UV coordinates and normals of a 3D sphere once per size.
  // The Moon keeps the same near side while its illumination changes.
  function planet(earth) {
    const surface = document.createElement('canvas');
    const paint = surface.getContext('2d');
    const size = earth ? 1024 : 768;
    let rgb, frame, diameter, normals, uv, pixels, last = -1;
    const read = src => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const sheet = document.createElement('canvas');
          sheet.width = size;
          sheet.height = size / 2;
          const pen = sheet.getContext('2d');
          pen.drawImage(img, 0, 0, size, size / 2);
          resolve(pen.getImageData(0, 0, size, size / 2).data);
        } catch (error) { reject(error); }
      };
      img.onerror = reject;
      img.src = 'images/' + src + '.webp';
    });
    Promise.all(earth ? [read('earth'), read('clouds')] : [read('lunar')]).then(([map, clouds]) => {
      if (clouds) {
        for (let i = 0; i < map.length; i += 4) {
          const a = clouds[i] / 255;
          map[i] = mix(map[i] * .97, 226, a);
          map[i + 1] = mix(map[i + 1] * 1.31, 243, a);
          map[i + 2] = mix(map[i + 2] * 1.95, 255, a);
        }
      }
      rgb = map;
      last = -1;
      draw(0);
    }).catch(() => { /* Keep the procedural sphere when textures cannot be read. */ });

    function setup(n) {
      diameter = surface.width = surface.height = n;
      frame = paint.createImageData(n, n);
      normals = new Float32Array(n * n * 4);
      uv = new Int32Array(n * n * 2);
      pixels = 0;
      last = -1;
      for (let j = 0; j < n; j++) {
        const y = (n - 2 * j - 1) / n;
        for (let i = 0; i < n; i++) {
          const x = (2 * i + 1 - n) / n;
          const z2 = 1 - x * x - y * y;
          if (z2 < 0) continue;
          const z = sqrt(z2);
          const offset = (j * n + i) * 4;
          frame.data[offset + 3] = 255 * clamp(z2 * n / 3);
          const k = pixels++;
          normals[4 * k] = x;
          normals[4 * k + 1] = y;
          normals[4 * k + 2] = z;
          normals[4 * k + 3] = offset;
          const u = floor(size * (.5 + Math.atan2(x, z) / tau));
          const v = floor(size * (.25 - Math.asin(y) / tau));
          uv[2 * k] = u;
          uv[2 * k + 1] = v * size;
        }
      }
    }
    return function render(radius, phase) {
      const n = min(292, max(88, Math.ceil(radius * scale * dpr) * 2));
      if (diameter !== n) setup(n);
      const step = Math.round(t * 20);
      if (step !== last) {
        last = step;
        const turn = earth ? floor(size * (.264 + t * .010)) % size : 0;
        const sx = earth ? -.65 : .99 * sin(phase);
        const sy = earth ? .53 : .13;
        const sz = earth ? .55 : .99 * cos(phase);
        const out = frame.data;
        for (let k = 0; k < pixels; k++) {
          const x = normals[k*4], y = normals[k*4+1], z = normals[k*4+2], offset = normals[k*4+3];
          const light = max(0, x*sx + y*sy + z*sz);
          const edge = 1 - z;
          const index = 4 * (uv[2*k+1] + (uv[2*k] + turn) % size);
          const g = rgb ? rgb[index+1] : 108 + 25*cos(17*x)*sin(24*y);
          if (earth) {
            const sun = .15 + 1.15 * sqrt(light);
            const air = edge * edge * (.65 + light);
            out[offset] = (rgb ? rgb[index] : 43) * sun + 63 * air;
            out[offset+1] = g * sun + 131 * air + 5;
            out[offset+2] = (rgb ? rgb[index+2] : 192) * sun + 235 * air + 17;
          } else {
            const shade = max(20, g * 1.16 - 25) * (.165 + .95 * sqrt(light));
            const rim = 115 * edge * edge * edge;
            out[offset] = shade * .98 + rim * .62;
            out[offset + 1] = shade + 4 + rim * .8;
            out[offset + 2] = shade * 1.04 + 14 + rim;
          }
        }
        paint.putImageData(frame, 0, 0);
      }
      return surface;
    };
  }

  const moon = planet(false), earth = planet(true);
  const cyan = '#7cd9ff', gold = '#ffcf90';
  let seed = 9389;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const dust = Array.from({length: 790}, () => [random(), random(), random(), random()]);
  function mist(x, y, r, color, a) {
    const grad = ctx.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);
    grad.addColorStop(1,color + '00');
    ctx.globalAlpha = a;
    ctx.fillStyle = grad;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function orb(x, y, r, color, a=1) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fillStyle = color;
    ctx.globalAlpha = a;
    ctx.fill();
  }
  function star(x,y,r,color,a=1) {
    mist(x, y, r*6, color, a*.56);
    orb(x,y,r*1.25,color,a);
    orb(x,y,r*.65,'#ffffff',a);
  }
  function curve(color, opacity, weight, points) {
    ctx.globalAlpha = opacity;
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.beginPath();
    points.forEach(([x,y]) => ctx.lineTo(x,y));
    ctx.stroke();
  }
  function arc(x,y,rx,ry,tilt,color,a,start=0,end=tau,weight=.85) {
    ctx.globalAlpha = a;
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,tilt,start,end);
    ctx.stroke();
  }

  function field() {
    const left = -width / (2 * scale);
    const right = gap * 1.23;
    const limit = gap * .98;
    const fade = .93 - .35 * layer;
    ctx.globalCompositeOperation = 'lighter';
    for (const [u,v,q,p] of dust) {
      const x = (u * 2 - 1) * -left, y = (2*v-1) * 110;
      const size = .32 + p*p*1.32;
      const alpha = (.07 + .22 * q + .12 * sin(2*t + u*211)) * clamp((106 - abs(y))/25);
      ctx.fillStyle = p > .6 ? '#6da5ff' : '#bdd6ff';
      ctx.globalAlpha = max(0,alpha);
      ctx.fillRect(x, y, size, size);
    }
    // Chaotic input narrows into ordered tracks and branches into possible futures.
    function locus(x, v) {
      const chaos = clamp((-x - gap * .76) / (gap * .64));
      const spread = x > 0 ? 1.22 : 1;
      const a = x/gap * PI, s = 2*PI*v;
      return (8 * sin(2*a+v*3+t*.3) + 13*cos(a + v - t*.21)
          + 24 * (v-.5) * (1+.72 * sin(a*2+v-1))) * spread
        + chaos * (35 * sin(a*3 + s + .59*t) + 16 * cos(a*7 + 2*s - t*.45));
    }
    const color = ctx.createLinearGradient(left,0,right,0);
    color.addColorStop(0, '#4399ff');
    color.addColorStop(.38,'#7cf0ff');
    color.addColorStop(.67,'#8885ff');
    color.addColorStop(1,'#588aff');
    for (let i = 0; i < 32; i++) {
      const v = i/31;
      ctx.strokeStyle = color;
      ctx.lineWidth = i%9 === 0 ? 1 : .55;
      ctx.globalAlpha = fade*(.09 + .18 * v**4);
      ctx.beginPath();
      for (let j = 0; j <= 132; j++) {
        const x = mix(left, limit, j/132);
        ctx.lineTo(x, locus(x, v));
      }
      ctx.stroke();
    }
    for (const [u,v,q,p] of dust) {
      const x = mix(left, limit,(u + t * (.019+.035*q))%1);
      const y = locus(x,v)+(p-.5)*(4+q*q*34);
      const size = .46 + p*p*1.4;
      ctx.globalAlpha = (.18+q*q*.69)*fade;
      ctx.fillStyle = p > .8 ? '#b8deff' : '#3e97ff';
      ctx.fillRect(x,y,size,size);
    }
    // A signal returns from prediction to observation in the model view.
    if (layer > .01) {
      const path = u => [gap * (.96 - 1.99 * u), -28 - 59 * sin(u*PI)];
      ctx.setLineDash([3,5]);
      curve(gold, layer*.52,1.1,Array.from({length:71}, (_,i)=>path(i/70)));
      ctx.setLineDash([]);
      const u = (t * .14) % 1;
      star(...path(u),2.6,gold,layer);
      const [x,y] = path(.76);
      curve(gold,layer*.85,1.4, [[x+5,y-6],[x,y],[x+7,y+2]]);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function globe(surface,r,accent) {
    ctx.globalAlpha = 1 - .76 * layer;
    ctx.drawImage(surface,-r,-r,2*r,2*r);
    if (layer > .002) {
      // Open the original surface into a point lattice without changing its geometry.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = layer*.95;
      const s = 2*r/surface.width;
      const step = Math.ceil(4.3/s);
      const size = .55 * step;
      for (let j = 0; j < surface.height; j+=step) {
        for (let i = 0; i < surface.width; i+=step) {
          ctx.drawImage(surface,i,j,2,2,i*s-r,j*s-r,size*s,size*s);
        }
      }
      for (let i = -4; i <= 4; i++) {
        const at = i/5;
        const f = r * sqrt(1-at*at);
        arc(0,at*r,f,f*.085,0,accent,layer*.42,0,PI,.95);
        const meridian = cos(PI*.1*i + t*.12);
        arc(0,0,r*abs(meridian),r,0,accent,layer*.39,PI*.5,PI*1.5,.85);
        arc(0,0,r*abs(meridian),r,0,accent,layer*.39,-PI*.5,PI*.5,.85);
      }
      ctx.restore();
    }
    arc(0,0,r,r,0,accent,.52,0,tau,.95);
  }
  function observe() {
    const r = 61, color = '#aacbff';
    const boost = energy[0];
    const phase = .95 + t*.34;
    mist(0,0,112,'#4869cd',.36+.28*boost);
    mist(30,-24,65,'#c9ddff',.23);
    ctx.setLineDash([1.4, 5.3]);
    arc(0,0,75,75,0,color,.47);
    ctx.setLineDash([]);
    const sweep = -t*.14;
    arc(0,0,70,70,0,color,.75,sweep,sweep+1.56,1.1);
    arc(0,0,70,70,0,cyan,.43,sweep+3.1,sweep+4.45);
    globe(moon(r,phase),r,color);
    // Four moving marks keep the changing object in the same reference frame.
    for (let i=0;i<4;i++) {
      const x = 71 + 2*sin(.73*t) + 7*layer;
      curve(cyan,.46+layer*.51,1.6, [[x-12,-x],[x,-x],[x,-x+12]]);
      ctx.rotate(PI/2);
    }
    if (layer > 0) {
      const y = sin(t*1.2)*r;
      const x = sqrt(r*r-y*y);
      curve('#89f8ff',layer,1.6,[[-x,y],[x,y]]);
      star(-x,y,2.3,'#89efff',layer);
    }
    star(r*cos(-.78),r*sin(-.78),2.8,'#fff0ca',.85);
  }
  function understand() {
    const r=58, a = -.3, major = min(129,gap*.426), minor = 44;
    const ang = t*.34 + .66;
    const point = u => [major*cos(u),minor*sin(u)];
    const [x,y] = point(ang);
    mist(0,0,111,'#2959ff',.53+energy[1]*.26);
    mist(-31,-25,66,'#69adff',.64);
    ctx.save();
    ctx.rotate(a);
    function satellite() {
      ctx.save();
      ctx.translate(x,y);
      mist(0,0,26,'#ffbd67',.45);
      globe(moon(61,.95+t*.34),10.3,gold);
      ctx.restore();
    }
    function orbit(start) {
      arc(0,0,major,minor,0,gold,.77,start,start+PI,1.15);
      ctx.setLineDash([2,5]);
      arc(0,0,major+7,minor+5,0,'#92c8ff',.5,start,start+PI);
      ctx.setLineDash([]);
      if (layer > .01) {
        curve('#bbdbff',.74*layer,1.15,[[0,0],[x,y]]);
        for (let i=0;i<15;i++) orb(...point(start+PI*i/15),1.6,cyan,layer*.84);
      }
      if ((y>=0) === (start===0)) satellite();
    }
    orbit(PI);
    globe(earth(r),r,'#7dccff');
    arc(0,0,r+1,r+1,0,'#d4fdff',.8,-2.96,-1.18,1.25);
    star(-45,-39,3.7,cyan);
    orbit(0);
    for (let j=0; j<21; j++) {
      const phi = ang - j*.021;
      const [px,py] = point(phi);
      if (py<0 && hypot(px,py)<r) continue;
      orb(px,py,.95,gold,.9-j*.04);
    }
    ctx.restore();
  }

  // A small, original spaceplane. Hull sections, swept wings and tail surfaces
  // are projected from 3D so the bank changes their overlap and lighting.
  const faces = [];
  function face(points, material, base, body=false) { faces.push({points, material, base, body}); }
  const hull = [
    [-91,0,10,15],[-74,1,15,20],[-36,0,16,21],[4,0,14,19],[32,-1,12,17],
    [50,-.6,13,15],[70,-1,11,12],[83,-2,7,9],[92,-3,4,6],[99,-4,.8,1.6]
  ];
  for (let j=1;j<hull.length;j++) {
    const ring = (row,i) => {
      const [x,h,ry,rz] = hull[row];
      return [x,h+ry*cos(i*PI/8),rz*sin(i*PI/8)];
    };
    for (let i=0;i<16;i++) {
      const z = min(i,15-i);
      let material = z>=5 || j===9 ? 'graphite' : z===4 ? 'blue' : 'pearl';
      if (j===6 && z<3) material='glass';
      if (j===7 && z<2) material='glass';
      if (j===1) material='steel';
      if (j===6 && z===2) material='graphite';
      if (j===7 && z===1) material='glass';
      face([ring(j-1,i),ring(j,i),ring(j,i+1),ring(j-1,i+1)],material,cos((i+.5)*PI/8),true);
    }
  }
  for (let side of [-1,1]) {
    const wing = (x,y,z)=>[x,y,side*z];
    const sections = [[14,50,-83,0],[30,9,-84,0],[69,-50,-89,2],[78,-62,-90,3],[83,-72,-90,12]];
    const pt = (i,u) => {
      const [z,front,rear,h] = sections[i];
      return wing(mix(front,rear,u), h-3+2*sin(u*PI),z);
    };
    for (let i=1;i<sections.length;i++) {
      const cuts = [0,.06,.19,.63,.75,.94,1];
      for (let j=1;j<cuts.length;j++) {
        const a=cuts[j-1],b=cuts[j];
        const material = ['steel','bright','pearl','blue','steel','graphite'][j-1];
        face([pt(i-1,a),pt(i,a),pt(i,b),pt(i-1,b)],i===4?'amber':material,.66);
      }
    }
    face([wing(-48,11,11),wing(-87,49,21),wing(-97,50,22),wing(-90,9,16)],'pearl',.52);
    face([wing(-77,39,19),wing(-87,49,21),wing(-97,50,22),wing(-95,40,20)],'blue',.2);
    face([wing(-91,10,2),wing(-65,12,14),wing(-73,4,19),wing(-95,3,17)],'steel',.58);
    face([wing(-94,3,4),wing(-94,3,18),wing(-95,-10,15),wing(-95,-10,4)],'glow',1);
  }
  function flight() {
    const a = .29 + .08*sin(t*.57), b = .69 + .23*sin(.81*t);
    const yaw = cos(a), yawZ = sin(a), pitch = cos(b), pitchZ = sin(b);
    const tilt = -.49 + .05*sin(.58*t);
    function project([x,y,z]) {
      const deep = x*yawZ + z*yaw;
      const depth = deep*pitch + y*pitchZ;
      const f = 570/(570-depth);
      return [(x*yaw-z*yawZ)*f, (deep*pitchZ-y*pitch)*f, depth];
    }
    const palette = {
      pearl: [178,207,237], bright: [231,244,255], blue: [39,105,211], graphite: [25,48,79],
      glass: [27,69,114], amber: [247,172,77], steel: [83,115,154], glow: [166,228,255]
    };
    const facets = faces.map(({points,material,base,body}) => {
      const p = points.map(project);
      return {p, material, base, body, depth:(p[0][2]+p[1][2]+p[2][2]+p[3][2])*.25};
    });
    facets.sort((p,q)=>p.depth-q.depth);
    const lift = 6.5*sin(t*.64);
    mist(-17,5,104,'#2e64e6',.37+.25*energy[2]);
    ctx.save();
    ctx.translate(12,lift-3);
    ctx.rotate(tilt);
    const path = (u,offset=0) => [u, (u+85)*(u+85)*.0015 + u*.28 + offset];
    for (let j=0;j<3;j++) {
      const v = (j-1)*37;
      const pathColor = j===1 ? gold : '#76b8ff';
      ctx.setLineDash([3,6]);
      curve(pathColor,(j === 1 ? .46 : .21)*(.62+.95*layer),1.2,
        Array.from({length:81},(_,i)=>path(-204+i*4.3,v)));
      ctx.setLineDash([]);
      const u = (t*.16+j/3)%1;
      star(...path(-204+u*327,v),1.5,pathColor,.75);
    }
    for (let side of [-1,1]) {
      const [x,y]=project([-92,-2,side*11]);
      for (let j=-4; j<=4; j++) {
        const stroke = ctx.createLinearGradient(x-183,y,x,y);
        stroke.addColorStop(0,'#4a96ff00');
        stroke.addColorStop(.63,'#6173ff');
        stroke.addColorStop(.91,'#7addff');
        stroke.addColorStop(1,'#ffedbc');
        ctx.strokeStyle=stroke;
        ctx.globalAlpha = j === 0 ? .88 : .4;
        ctx.lineWidth=j===0?2.8:1;
        ctx.beginPath();
        ctx.moveTo(x,y+j);
        ctx.bezierCurveTo(x-64,y-13+j*1.8,x-98,y-54+j*4,x-195,y-85+j*6+10*sin(t*.8+j));
        ctx.stroke();
      }
      mist(x,y,39,'#528aff',.95);
      star(x,y,4+sin(t*3)*.8,cyan);
    }
    ctx.lineJoin = 'round';
    // A curved highlight runs along the hull. Indexed gradients give the
    // cockpit, insulating panels and shaded wing roots different finishes.
    function finish(radius, stops) {
      const [x1,y1] = project([0,radius,-radius*.58]);
      const [x2,y2] = project([0,-radius,radius*.58]);
      const g = ctx.createLinearGradient(x1,y1,x2,y2);
      stops.forEach(([at,color])=>g.addColorStop(at,color));
      return g;
    }
    const metal = finish(16,[[0,'#5174a1'],[.18,'#e0efff'],[.28,'#fcf9ec'],[.35,'#dbe9fc'],
      [.55,'#a7badb'],[.72,'#5d7caa'],[.78,'#264166'],[1,'#0c223e']]);
    const glass = finish(15,[[0,'#040f27'],[.22,'#215181'],[.32,'#67b6e8'],[.38,'#073065'],
      [.51,'#051529'],[.62,'#1a3c65'],[1,'#071a33']]);
    const foil = finish(65,[[0,'#7794ba'],[.25,'#bed8f7'],[.46,'#3f608c'],[.58,'#243d6d'],
      [.69,'#5583b0'],[.77,'#abc3e4'],[1,'#f1f8ff']]);
    for (const {p,base,material,depth,body} of facets) {
      const bright = .58+.42*base + .07*sin(t*.7) - depth*.0014;
      ctx.beginPath();
      for (const [x,y] of p) ctx.lineTo(x,y);
      ctx.closePath();
      const c=palette[material];
      const color = material==='pearl' ? (body?metal:foil) : material==='glass' ? glass :
        'rgb('+floor(c[0]*bright)+' '+floor(c[1]*bright)+' '+floor(c[2]*bright)+')';
      ctx.globalAlpha = 1 - .87*layer;
      ctx.fillStyle=color;
      ctx.fill();
      ctx.lineWidth=.82;
      ctx.strokeStyle=color;
      ctx.stroke();
      ctx.strokeStyle=layer>.5 ? '#88ddff' : '#0a2145';
      ctx.lineWidth=layer>.5 ? .91 : .45;
      ctx.globalAlpha = (body ? .16 : .37)*(1-layer) + layer*.71;
      ctx.stroke();
    }
    // The cockpit framing, radiator strips, wing panels and exhaust lights
    // rotate with the fuselage and are projected into the same camera.
    function line(color,alpha,weight,...coords) {
      curve(color,alpha*(1-.84*layer),weight,coords.map(project));
    }
    line('#fffefa',.82,1.1, [-59,16,-2],[-36,16,-2],[4,14,-2],[34,11,-1],[50,12,-1]);
    line('#064184',.88,1.3, [-56,12,13],[-35,12,15],[4,10,14],[43,9,10]);
    line('#ffc380',.92,.77, [-56,13,12],[-35,13,14],[4,11,12],[43,10,9]);
    line('#cdddf3',.91,.92, [63,12,0],[63,9,8],[62,5,12],[61,1,13]);
    line('#f6f1eb',.88,.95, [50,12,0],[70,10,0],[82,5,0]);
    line('#1e3864',.76,1.2, [46,8,14],[68,5,13],[79,3,9]);
    for (let i=0;i<8;i++) {
      const x= -32 + i*2.8;
      line('#0d274b',.75,1.3,[x,15,2],[x+1,14,8]);
    }
    for (let i=0;i<5;i++) {
      const x=9+i*5;
      line('#0b2348',.78,2.4,[x,11,10],[x+.5,10,11]);
    }
    for (let side of [-1,1]) {
      line('#ffffff',.79,1.15, [24,-3,side*24],[9,-3,side*30],[-50,-1,side*69],[-63,0,side*78]);
      line('#d4f1ff',.76,1.25, [-50,12,side*11],[-86,48,side*21]);
      line('#09294c',.6,1.6, [-60,14,side*12],[-84,37,side*19]);
      for (let j=0;j<3;j++) {
        const z=41+j*8;
        line('#203e68',.56,.55, [-85,-2,side*z],[-24-j*10,-1,side*z]);
      }
      const [ex,ey] = project([-94,-2,side*11]);
      ctx.save();
      ctx.translate(ex,ey);
      ctx.rotate(a*.61);
      ctx.scale(3.6,1);
      ctx.globalCompositeOperation='lighter';
      mist(-5,0,9,'#5f9aff',.78);
      mist(-3,0,4,'#c7eeff',.76);
      ctx.restore();
    }
    for (let side of [-1,1]) {
      const [x,y]=project([-89,13,side*83]);
      star(x,y,1.65,side>0?gold:cyan);
    }
    const [nx,ny]=project([74,8,-3]);
    star(nx,ny,1.7,'#fff0c3',.86);
    ctx.restore();
  }

  function draw(dt) {
    if (!width || !height || !scale) return;
    t += dt;
    layer = pageMotion.playing ? mix(layer,view,1-Math.exp(-8.2*dt)) : view;
    if (abs(layer-view)<.001) layer = view;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.translate(width*.5,height*.5);
    ctx.scale(scale,scale);
    field();
    [observe, understand, flight].forEach((drawBody,i) => {
      const target = i === hovered ? 1 : tabs[i].getAttribute('aria-selected')==='true' ? .45 : 0;
      energy[i] = pageMotion.playing ? mix(energy[i],target,1-Math.exp(-7*dt)) : target;
      ctx.save();
      ctx.translate((i-1)*gap,0);
      const size = 1 + .062 * energy[i];
      ctx.scale(size,size);
      drawBody();
      ctx.restore();
    });
  }
  new ResizeObserver(([entry]) => {
    width=entry.contentRect.width;
    height=entry.contentRect.height;
    dpr=min(devicePixelRatio||1,2);
    canvas.width=Math.round(dpr*width);
    canvas.height=Math.round(dpr*height);
    // The panorama extends 3% past each edge of the three equal-width tabs.
    const cell=width/(3*1.06);
    scale=min(height/208,cell/288);
    gap=cell/scale;
    draw(0);
  }).observe(canvas);
  document.addEventListener('motionchange',()=>draw(0));
  fromLink();
  pageMotion.watch(canvas,draw);
})();
