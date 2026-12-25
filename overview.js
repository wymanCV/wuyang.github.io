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
    ['A stable world model uses new observations to correct its predictions.', '稳定的世界模型会依据新的观察，不断修正自己的预测。'],
    ['Track objects across views.', '从不同视角追踪同一物体。'],
    ['Infer the laws of motion.', '推断物体的运动规律。'],
    ['Simulate what happens next.', '模拟接下来会发生什么。']
  ];
  // Both sets occupy one grid cell so a lens change never moves the controls.
  headings.forEach((el, i) => {
    const world = document.createElement('span');
    world.textContent = el.textContent;
    world.dataset.zh = el.dataset.zh;
    el.removeAttribute('data-zh');
    const model = document.createElement('span');
    model.textContent = models[i][0];
    model.dataset.zh = models[i][1];
    model.setAttribute('aria-hidden', 'true');
    el.replaceChildren(world,model);
  });
  const canvas = root.querySelector('#phenomena');
  const ctx = canvas.getContext('2d');
  const {PI, sin, cos, sqrt, min, max, abs, floor} = Math;
  const tau = 2 * PI;
  const clamp = x => min(1, max(0, x));
  const mix = (x, y, t) => x + t * (y - x);
  let t = 0, view = 0, layer = 0, width, height, scale, gap, dpr;
  let hovered = -1, separation = .5, distance = 0, cursor = null;
  const energy = [0, 0, 0];

  function lensTitle() {
    root.querySelector('.eyebrow').textContent = view
      ? localize('Toward Omni-Stability', '迈向全域稳定性')
      : localize('Research overview', '研究概览');
  }
  document.addEventListener('localechange', lensTitle);
  function changeLens(index) {
    if (view === index) return;
    view = index;
    root.classList.toggle('model', !!view);
    choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === view)));
    lensTitle();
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

  // The middle third lets a pointer set the distance. Touch and keyboard
  // activation always select the chapter, independently of the animation.
  tabs[1].addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !pageMotion.playing) return;
    cursor = e.clientX;
  }, {passive:true});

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
    ctx.globalCompositeOperation = 'destination-over';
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
      const spread = 1 + .24*clamp(x/gap);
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
    ctx.globalCompositeOperation = 'source-over';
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
  }

  function gradient(x1,y1,x2,y2,colors) {
    const g = ctx.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  // The fruit, the ball and the shoreline all move at different rates.
  // Their traces continue into the flow field behind the equation.
  const leafOutline = new Path2D('M0 0 Q13 -17 39 -4 Q23 11 0 0');
  const peel = new Path2D('M0 -17 C-27 -30 -29 0 -18 15 C-14 21 -9 24 -3 22 Q0 21 4 22 C13 26 24 9 24 -4 C24 -18 14 -25 0 -17Z');
  const coast = new Path2D('M64 63 L86 33 94 30 100 19 108 21 118 5 122 4 132 -11 141 -12 146 -4 154 1 156 7 166 13 176 32 182 48 195 56 198 74Z');
  const twig = new Path2D('M-194 -29 Q-155 -66 -112 -64 Q-94 -63 -83 -53 L-81 -54 Q-112 -94 -197 -38Z');
  function leaf(x,y,angle,size,alpha=1) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(size,size);
    ctx.fillStyle = gradient(23,-10,19,6,['#dcff98','#8fc951','#3c9146','#134948']);
    ctx.globalAlpha = alpha;
    ctx.fill(leafOutline);
    curve('#e5ffa1',.82*alpha,.9,[[0,0],[16,-3],[24,-4],[37,-4]]);
    for (let k=1;k<6;k++) {
      const u=5*k;
      curve('#d4ff9c',.54*alpha,.54,[[u,-u*.14],[u+6,-8]]);
      curve('#88ed9b',.52*alpha,.6,[[u,-u*.14],[u+6,2]]);
    }
    ctx.restore();
  }

  function apple(phase,stretch) {
    ctx.fillStyle=gradient(-116,-69,-118,-57,['#ffa356','#ae5b2e','#4c293c']);
    ctx.globalAlpha=1;
    ctx.fill(twig);
    leaf(-125,-64,2.94+.08*sin(2*t),1.19);
    leaf(-123,-64,2.51+.09*sin(1.6*t),.98);
    leaf(-114,-65,-.55+.05*cos(2*t),1);
    leaf(-98,-61,-.12+.08*sin(1.3*t),.72);
    const fall=clamp((phase-.36)/.52);
    const x=-82+1.3*sin(2*t), y=-27+fall*fall*104;
    // Crossfade to the next observation while the falling fruit enters the water.
    if(phase>.68) fruit(x,-27,0,stretch,clamp((phase-.68)/.32));
    if(phase<.9) fruit(x+fall*4,y,fall,stretch,clamp((.9-phase)*8));
  }
  function fruit(x,y,fall,stretch,opacity) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1/stretch,1);
    ctx.rotate(-.1+.06*sin(t*2)+.39*fall);
    mist(0,1,48,'#ff481e',.36*opacity);
    const skin=ctx.createRadialGradient(-10,-11,0,2,1,27);
    ['#ffe0ad','#ff8050','#fe402b','#df1416','#950c25','#3c1525','#ee594d'].forEach((c,i) => skin.addColorStop(i/6,c));
    ctx.globalAlpha=opacity*(1-.8*layer);
    ctx.fillStyle = skin;
    ctx.fill(peel);
    ctx.save();
    ctx.clip(peel);
    const halo = ctx.createRadialGradient(1,-19,0,0,-20,14);
    halo.addColorStop(0,'#590c16');
    halo.addColorStop(1,'#590c1600');
    ctx.fillStyle=halo;
    ctx.fill(peel);
    for(let i=0; i<126; i++){
      const [a,b,p]=dust[i];
      orb(49*a-24,46*b-21,.25+p*.39,'#ffc897',.63*p*opacity);
    }
    if (layer>.01) {
      const scan = 21*sin(2.6*t);
      for(let k=-3;k<=3;k++) {
        const a=k*6.4, l=23*sqrt(1-(a/24)**2);
        arc(0,a,l,3.4,0,cyan,opacity*layer*.72,0,PI,1.15);
        if(k>=0) arc(0,0,a,24,0,cyan,opacity*layer*.7);
      }
      curve('#ccfcff',layer*opacity,2,[[-24,scan],[24,scan]]);
    }
    ctx.restore();
    ctx.strokeStyle=layer>.5?cyan:'#ffbb7f';
    ctx.lineWidth=.75;
    ctx.globalAlpha=.8*opacity;
    ctx.stroke(peel);
    arc(-9,-5,9,11,.17,'#fffad1',opacity*.85,-3.04,-1.84,1.55);
    curve('#fff596',opacity*.8,1,[[5,21],[11,19],[15,15]]);
    curve('#351f13',opacity,3.2,[[0,-15],[0,-20],[-3,-27]]);
    curve('#ffce80',opacity,1.2,[[0,-15],[-1,-20],[-4,-28]]);
    leaf(-1,-21,-.46,.66,opacity);
    ctx.restore();
    if(layer>.01) {
      track(x,y,29,29,cyan,opacity);
      ctx.setLineDash([3,4]);
      curve(cyan,layer*.9,1.3,[[x,-52],[x,58]]);
      ctx.setLineDash([]);
    }
  }
  function track(x,y,w,h,c,a) {
    for(const i of [-1,1]) for(const j of [-1,1]) {
      curve(c,layer*a,1.7,[[x+i*(w-9),y+j*h],[x+i*w,y+j*h],[x+i*w,y+j*(h-9)]]);
    }
  }
  function parabola(stretch) {
    const at = u => [-40+134*u, 26-354*u*(1-u)];
    const u = (.49+t*.28)%1;
    const g = gradient(-40,0,94,0,['#ffbc61','#ffffce','#ffbc61']);
    ctx.setLineDash([2,4]);
    curve(g,.86,1.38,Array.from({length:81},(_,i)=>at(i/80)));
    ctx.setLineDash([]);
    const points=Array.from({length:51},(_,i)=>at(u*i/50));
    curve(g,.9,1.35,points);
    curve(g,.12,4.1,points);
    for(let i=0;i<=8;i++){
      const [x,y]=at(i/8);
      orb(x,y,i%2===0?3.5:1.9,'#fff6cc',i/8 > u ? .47 : .79);
    }
    for(let i=4;i>0;i--){
      const q=u-.052*i;
      if(q>0)orb(...at(q),10-i,gold,.4-i*.08);
    }
    const [x,y]=at(u);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1/stretch,1);
    ctx.translate(-x,-y);
    const fade=clamp(min(u,1-u)*18);
    mist(x,y,29,'#ffbf4c',.57*fade);
    const shell=ctx.createRadialGradient(x-4,y-6,0,x-1,y-1,12);
    ['#ffffff','#ffefbf','#ffc65b','#da791c','#723b14','#ffde75'].forEach((color,i)=>shell.addColorStop(i/5,color));
    orb(x,y,10.4,shell,fade);
    arc(x,y,10.5,10.5,0,'#ffe4a1',.93*fade);
    star(x-3.8,y-5.6,1.9,'#fff9dc',fade);
    ctx.restore();
    if(layer>.01) {
      track(x,y,16,16,gold,1);
      curve(gold,.58*layer,1.2,[[x,y+12],[x,33]]);
      curve(gold,.5*layer,1,[[x-5,33],[x+5,33]]);
    }
  }

  // The waterline travels up the rocks. The faster crests ride on top.
  function shore(phase) {
    const time=t*.89, water=37+9*sin(time);
    ctx.save();
    ctx.beginPath();
    ctx.rect(60,-14,140,water+23);
    ctx.clip();
    ctx.clip(coast);
    ctx.globalAlpha=.9;
    ctx.fillStyle=gradient(145,-14,135,61,['#adcbe2','#4e6b91','#354665','#112046']);
    ctx.fill(coast);
    for(let i=0;i<69;i++){
      const [a,b,d]=dust[i];
      const x=94+100*a, y=70*b-27;
      curve(i%3===0?'#faf1ce':'#0b2347',.28+.45*d,1+8*d,[[x,y],[x-3,y+7],[x-1,y+17],[x-11,y+34]]);
    }
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-195,water-6,395,72);
    ctx.clip();
    ctx.fillStyle=gradient(-186,0,186,0,['#15317000','#3986b9','#7bcff8','#428dd6','#2657a700']);
    ctx.globalAlpha=.69;
    ctx.fillRect(-195,water-1,395,60);
    for(let i=0;i<145;i++){
      const [a,b,p,v]=dust[i+29];
      const x=373*a-186+4*sin(v*62+time*2), y=water+b*b*23;
      curve(i%4?'#c6fcff':'#123677',.24+v*.61,.5+p,[[x,y],[x+6+8*p,y+p-.5]]);
    }
    ctx.restore();
    const peak = 2+7*cos(time*1.13), crest = 15+7*sin(time*1.6)+.5*(water-37);
    const surf = gradient(-192,0,185,0,['#0b388400','#144987','#277dbe','#1f599a','#133b6c00']);
    const edge = gradient(-192,0,185,0,['#569bff00','#75c4ff','#d7ffff','#4db4ff','#87ceff00']);
    const depth=28;
    for(let i=0;i<=depth;i++) {
      const f=i/depth, swell=sin(f*PI);
      const c=peak+26*f+sin(6*f+time*1.9)*7;
      const h=crest+f*67-19*swell;
      const y=water+15+f*27;
      ctx.beginPath();
      ctx.moveTo(-193,y-4);
      ctx.bezierCurveTo(-135,y-21+sin(time*1.23+f*9)*17,-117,y+4,-79,y-9*swell);
      ctx.bezierCurveTo(-45,y-15,c-31,h-18,c+16,h+1);
      ctx.bezierCurveTo(c+34,h+17,c-10,h-6,c+7,h+19-13*f);
      ctx.bezierCurveTo(c+18,h+35-25*f,c+42,y+12*swell,95,y+5*cos(time*3+f*7));
      ctx.quadraticCurveTo(138,y-19+14*sin(time*1.1+f*5),184,y);
      ctx.lineWidth=(i===0?2.1:.8);
      ctx.strokeStyle=edge;
      ctx.globalAlpha=(i === 0 ? .97 : .50+.27*sin(i+time))*(1-f*f)*(i%2===1?1-layer:1);
      ctx.stroke();
      ctx.lineTo(184,110);ctx.lineTo(-193,110);ctx.closePath();
      ctx.fillStyle=surf;
      ctx.globalAlpha=(i === 0 ? .9 : .14)*(1-f)*(.98-.8*layer);
      ctx.fill();
    }
    const splash = clamp((phase-.68)/.32);
    if (splash>0) {
      for (let i=0;i<44;i++) {
        const [a,b,c]=dust[i];
        const x=-80 + (a-.5)*(27+splash*63);
        const y=water-4*splash*(1-splash)*(8+b*26)+3*c;
        orb(x,y,.45+c*1.2,'#b2efff',(1-splash)*.91);
      }
      arc(-80,water+3,14+27*splash,4+6*splash,0,'#bfefff',1-splash,0,tau,1.2);
    }
    // Break the crest into airborne droplets following short ballistic paths.
    for(let i=0;i<182;i++){
      const [a,b,d,e]=dust[i+135];
      const f=(a+time*(.28+.82*b))%1;
      const x=peak-28+48*e+f*(8+27*d);
      const y=crest+4+23*(e-.46)**2-(1-f)*f*(12+105*b*b)+15*f*f;
      orb(x,y,.45+d*d*1.37,'#c9faff',(1-f)*(.22+.69*b));
    }
  }
  function observe() {
    mist(-43,-6,102,'#2361c4',.31+.19*energy[0]);
    mist(65,-12,103,'#427bbd',.19+.13*energy[0]);
    // Taper the two banks and the foreground so the illustration has
    // no rectangular edges, even where the chapter columns get narrow.
    const phase=(.19+t*.33)%1, stretch=min(1, gap/350);
    ctx.scale(stretch,1);
    apple(phase,stretch);
    parabola(stretch);
    shore(phase);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='destination-out';
    const fade=ctx.createLinearGradient(0,44,0,94);
    fade.addColorStop(0,'#0000');
    fade.addColorStop(.42,'#0004');
    fade.addColorStop(1,'#000');
    ctx.fillStyle=fade;
    ctx.fillRect(-205,44,416,75);
    for(const side of [-1,1]){
      ctx.fillStyle=gradient(side*123,0,side*198,0,['#0000','#0007','#000']);
      ctx.fillRect(side*123,-98,side*78,219);
    }
  }

  // The equal, opposite arrows encode the same inverse-square law as the
  // typeset formula. Only the distance changes, never the two masses.
  function understand(dt) {
    const auto=164+34*sin(t*1.04-.41);
    const target = hovered === 1 ? 130 + 68*separation : auto;
    distance = distance ? mix(distance,target,1-Math.exp(-13*dt)) : auto;
    const r = distance;
    const force=33*(152/r)**2;
    const y=49;
    ctx.save();
    ctx.scale(1.76,1);
    mist(0,-17,119,'#060d1e',1);
    ctx.restore();
    mist(0,-18,112,'#225cca',.4+energy[1]*.25);
    ctx.lineJoin='round';
    ctx.lineCap='round';
    ctx.setLineDash([2,4]);
    curve('#a7cfff',.68,1.1,[[-r/2,y],[r/2,y]]);
    ctx.setLineDash([]);
    for (const s of [-1,1]) {
      const x=s*r*.5, color=s<0?cyan:gold;
      const end=x-s*(force+8);
      star(x,y,s<0?5:6.3,color,1);
      curve(color,1,1.85,[[x-s*8,y],[end,y]]);
      curve(color,1,1.85,[[end+s*6,y-4],[end,y],[end+s*6,y+4]]);
      curve(color,.59,1.05,[[x,y+11],[x,y+26]]);
      curve(color,.72,1,[[x,y+21],[s*10,y+21]]);
    }
    ctx.font='italic 24px "Times New Roman",serif';
    ctx.textAlign='center';
    ctx.fillStyle='#cbf6ff';ctx.globalAlpha=.99;
    ctx.fillText('r',0,y+28);
  }

  // An original aircraft. Hull sections, swept wings and tail surfaces
  // are projected from 3D so the bank changes their overlap and lighting.
  const facets = [];
  const palette = {
    pearl: [178,207,237], bright: [231,244,255], blue: [39,105,211], graphite: [25,48,79],
    glass: [27,69,114], amber: [247,172,77], steel: [83,115,154], glow: [166,228,255]
  };
  const flightPath = (u,offset) => [u,(u+85)*(u+85)*.0015 + u*.28 + offset];
  const tracks = [-37,0,37].map(offset => Array.from({length:81},(_,i)=>flightPath(-204+i*4.3,offset)));
  function face(points, material, base, body=false) {
    facets.push({points, material, base, body, p:points.map(()=>[0,0,0]), depth:0});
  }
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
    function project([x,y,z], out = [0,0,0]) {
      const deep = x*yawZ + z*yaw;
      const depth = deep*pitch + y*pitchZ;
      const f = 570/(570-depth);
      out[0] = (x*yaw-z*yawZ)*f;
      out[1] = (deep*pitchZ-y*pitch)*f;
      out[2] = depth;
      return out;
    }
    // The topology stays fixed as the plane banks. Reuse the projected vertices.
    for (const facet of facets) {
      const {points,p} = facet;
      for (let i=0;i<4;i++) project(points[i],p[i]);
      facet.depth = (p[0][2]+p[1][2]+p[2][2]+p[3][2])*.25;
    }
    facets.sort((p,q)=>p.depth-q.depth);
    const lift = 6.5*sin(t*.64);
    mist(-17,5,104,'#2e64e6',.37+.25*energy[2]);
    ctx.save();
    ctx.translate(12,lift-3);
    ctx.rotate(tilt);
    for (let j=0;j<3;j++) {
      const v = (j-1)*37;
      const pathColor = j===1 ? gold : '#76b8ff';
      ctx.setLineDash([3,6]);
      curve(pathColor,(j === 1 ? .46 : .21)*(.62+.95*layer),1.2,tracks[j]);
      ctx.setLineDash([]);
      const u = (t*.16+j/3)%1;
      star(...flightPath(-204+u*327,v),1.5,pathColor,.75);
    }
    for (let side of [-1,1]) {
      const [x,y]=project([-92,-2,side*11]);
      ctx.save();
      ctx.translate(x,y);
      const falloff=min(1,(gap-169)/180);
      ctx.scale(falloff,falloff);
      ctx.translate(-x,-y);
      const stroke = ctx.createLinearGradient(x-183,y,x,y);
      stroke.addColorStop(0,'#4a96ff00');
      stroke.addColorStop(.63,'#6173ff');
      stroke.addColorStop(.91,'#7addff');
      stroke.addColorStop(1,'#ffedbc');
      ctx.strokeStyle = stroke;
      for (let j=-4; j<=4; j++) {
        ctx.globalAlpha = j === 0 ? .88 : .4;
        ctx.lineWidth=j===0?2.8:1;
        ctx.beginPath();
        ctx.moveTo(x,y+j);
        ctx.bezierCurveTo(x-64,y-13+j*1.8,x-98,y-54+j*4,x-195,y-85+j*6+10*sin(t*.8+j));
        ctx.stroke();
      }
      ctx.restore();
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
      curve(color,alpha*(1-.84*layer),weight,coords.map(point=>project(point)));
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
    if (cursor !== null) {
      const bounds = tabs[1].getBoundingClientRect();
      separation = clamp(abs((cursor-bounds.left) / bounds.width - .5) * 2);
      cursor = null;
    }
    t += dt;
    layer = pageMotion.playing ? mix(layer,view,1-Math.exp(-8.2*dt)) : view;
    if (abs(layer-view)<.001) layer = view;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.translate(width*.5,height*.5);
    ctx.scale(scale,scale);
    [observe, understand, flight].forEach((drawBody,i) => {
      const target = i === hovered ? 1 : tabs[i].getAttribute('aria-selected')==='true' ? .45 : 0;
      energy[i] = pageMotion.playing ? mix(energy[i],target,1-Math.exp(-7*dt)) : target;
      ctx.save();
      ctx.translate((i-1)*gap,0);
      const size = 1 + .062 * energy[i];
      ctx.scale(size,size);
      drawBody(dt);
      ctx.restore();
    });
    // Place the shared streams behind the tapered edges of the artwork.
    field();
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
