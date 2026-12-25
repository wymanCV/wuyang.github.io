// Concept illustrations, projected from a small scene in world coordinates.
// The host controls canvas resolution, visibility, time and animation preferences.
(() => {
  const {sin, cos, PI} = Math;
  const tau = 2 * PI;
  function randomSequence() {
    let seed = 527;
    return () => (seed = seed * 16807 % 2147483647) / 2147483647;
  }

  function camera(ctx, w, h, yaw, pitch, distance, scale, centerX, centerY) {
    const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
    // Project a packed set without allocating temporary screen coordinates for each return.
    function cloud(points, width, height, dx = 0, dz = 0) {
      for (let i = 0; i < points.length; i += 3) {
        const x = points[i]+dx, y = points[i+1], z = points[i+2]+dz;
        const d = cy*z - sy*x;
        const k = scale / (1 + (d*cp - y*sp) / distance);
        const px = centerX + k*(cy*x + sy*z), py = centerY - k*(y*cp + d*sp);
        if (px > -width && px < w && py > -height && py < h) ctx.fillRect(px,py,width,height);
      }
    }
    function p(x, y, z) {
      const d = cy * z - sy * x;
      const k = scale / (1 + (d * cp - y * sp) / distance);
      return [centerX + k * (cy * x + sy * z), centerY - k * (y * cp + d * sp)];
    }
    const u = Math.max(.66, Math.min(w / 680, h / 390));
    function shape(v, fill, stroke, weight = 1, close = true) {
      ctx.beginPath();
      for (let i = 0; i < v.length; i++) {
        const a = p(...v[i]);
        ctx.lineTo(a[0], a[1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = u * weight;
        ctx.stroke();
      }
    }
    function path(v, color, weight) { shape(v, null, color, weight, false); }
    function light(v, size, color, intensity = 1, stretch = 1) {
      const [x, y] = p(...v), radius = size * scale;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, stretch);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = intensity;
      const ink = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      ink.addColorStop(0, color);
      ink.addColorStop(.24, color + '7f');
      ink.addColorStop(1, color + '00');
      ctx.fillStyle = ink;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    }
    function dot(v, radius, color) {
      const [x, y] = p(...v);
      ctx.beginPath();
      ctx.arc(x, y, radius * u, 0, tau);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function gradient(from, to, start, end) {
      const ink = ctx.createLinearGradient(...p(...from), ...p(...to));
      ink.addColorStop(0, start);
      ink.addColorStop(1, end);
      return ink;
    }
    return {p, cloud, shape, path, light, dot, gradient, u};
  }

  // Each section describes the hood, windows and roof, front to back.
  const profile = [
    [-2.32,.66,.75,.63], [-2.18,.79,.91,.74], [-1.75,.86,.98,.84],
    [-.98,.94,.98,.93], [-.24,1.52,.72,1.0], [.13,1.57,.71,1.03],
    [.85,1.56,.72,1.02], [1.61,1.27,.85,1.0], [2.08,1.06,.93,.92], [2.21,.91,.88,.85]
  ];
  function panelsAt([z,y,x,s]) {
    return [[-.94,.24,z],[-.96,s,z],[-x,y,z],[-x*.69,y+.044,z],
            [x*.69,y+.044,z],[x,y,z],[.96,s,z],[.94,.24,z]];
  }
  const panels = profile.map(panelsAt);
  function carSurface() {
    const rnd = randomSequence(), buckets = [[],[],[],[]];
    // Sample the reflective bodywork more densely than the glass.
    for (let i = 1; i < panels.length; i++) {
      const a = panels[i - 1], b = panels[i];
      for (let j = 2; j < 7; j++) {
        const glass = (j === 1 || j === 5) && i >= 4 && i <= 7 || i === 4 && j > 1 && j < 5;
        const n = Math.ceil(Math.hypot(...b[j].map((v,k) => v - a[j][k])) * 18);
        const m = Math.ceil(Math.hypot(...a[j+1].map((v,k) => v - a[j][k])) * 18);
        for (let r = 0; r <= n; r++) {
          for (let q = 0; q <= m; q++) {
            if (rnd() < (glass ? .88 : .22)) continue;
            const v = a[j].map((value, k) => {
              const start = value + q/m * (a[j+1][k] - value);
              const end = b[j][k] + q/m * (b[j+1][k] - b[j][k]);
              return start + (end - start) * r/n + (rnd() - .5) * .04;
            });
            const shade = glass ? 0 : Math.min(3, Math.floor(rnd() * 3 + (j === 6 ? -.05 : .55)));
            buckets[Math.max(0, shade)].push(...v);
          }
        }
      }
    }
    return buckets.map(points => Float32Array.from(points));
  }

  // The camera moves, but the world-space returns and window patterns are fixed.
  // Build them only on first use of the driving illustration.
  let city;
  function sampleCity() {
    const rnd = randomSequence(), blocks = [], road = [], rain = [];
    for (const side of [-1,1]) {
      for (let i=10; i>=0; i--) {
        const z = i*3.45 - 7, x = side*(5.75 + rnd()*.6);
        const height = 2.4 + rnd()*6, ox = x + side*2.6;
        const samples = [[],[]], windows = [];
        for (let j=0; j<12; j++) {
          const bucket = samples[j%3 === 0 ? 0 : 1];
          for (let dy=.12; dy<height; dy+=.16) {
            if (rnd() >= .34) bucket.push(x,dy,z+j/4);
          }
        }
        for (let y=.45; y<height; y+=.7) {
          const color = rnd() < .13 ? '#faac5380' : '#4bace955';
          for (let j=1; j<=5; j++) {
            if (rnd() > .67) continue;
            const dx = x + side*j*.4;
            windows.push({line:[[dx,y,z],[dx+side*.19,y,z]],color});
          }
        }
        blocks.push({
          front: [[ox,0,z],[x,0,z],[x,height,z],[ox,height,z]],
          side: [[x,0,z],[x,height,z],[x,height,z+3.05],[x,0,z+3.05]],
          facade: Float32Array.from(samples[0]), shade: Float32Array.from(samples[1]), windows
        });
      }
    }
    for (let i=0; i<2900; i++) {
      const x=(rnd()-.5)*12, z=rnd()*17-6;
      road.push(x,rnd()*.025,z);
    }
    for (let i=0; i<455; i++) rain.push(rnd(),.56+rnd()*.85,rnd()+.2,3+rnd()*11);
    return {blocks,road:Float32Array.from(road),rain:Float32Array.from(rain),body:carSurface()};
  }

  function street(ctx, w, h, t, work) {
    if (!city) city = sampleCity();
    const motion = work === 'dego', rain = work === 'soma';
    const [yaw,pitch,distance,zoom] = motion ? [1.14,.64,35,1.1] : rain ? [.46,.28,16,1.06] :
      [.65,.36,15,1];
    const scale = Math.min(w / 13.4, h / 7.75)*zoom;
    const view = camera(ctx,w,h,yaw+.042*sin(t*.47),pitch+.016*cos(t*.53),distance,scale,w*.542,h*.586);
    const {p, cloud, shape, path, dot, light, gradient, u} = view;
    const scan = 9 * sin(.48*t) - 1.25;
    light([0,2,9], 10, '#1156b9', .5, .48);

    for (const block of city.blocks) {
      shape(block.front, '#091930', '#23528a99', .8);
      shape(block.side, '#0a203a', '#23528a99', .8);
      ctx.fillStyle = '#3278ae85';
      cloud(block.facade,1.1*u,1.3*u);
      ctx.fillStyle = '#28659a77';
      cloud(block.shade,1.1*u,1.3*u);
      for (const pane of block.windows) path(pane.line,pane.color,1.75);
    }
    // Road edges, reflected light and a receding grid.
    shape([[-5.4,0,-7],[5.4,0,-7],[5.4,0,33],[-5.4,0,33]],
      gradient([0,0,-6],[0,0,21],'#061327','#11355a'));
    for (let j = -10; j <= 10; j++) path([[j/2,0,-7],[j/2,0,26]],'#5da5e62e',.65);
    for (let z = -7; z < 26; z+=.5) path([[-5.3,0,z],[5.3,0,z]],'#5da5e637',.65);
    for (let side of [-1,1]) {
      path([[side*4.3,.02,-7],[side*4.3,.02,27]],'#458bc2a0',1.5);
      path([[side*5.3,.1,-7],[side*5.3,.1,27]],'#3fa1f6a0',1.3);
      for (let z = -5; z <= 15; z+=4) {
        const x = side*4.7;
        path([[x,0,z],[x,2.7,z],[x-side*.24,2.98,z],[x-side*.62,2.98,z]],'#548ec585',1);
        const bulb = [x-side*.62,2.98,z];
        light(bulb,rain ? 1.64 : .48,rain ? '#ff8235' : '#40a6ff',.62);
        dot(bulb,1.45,'#c2faff');
      }
    }
    for (let z = -6; z < 26; z+=2.65) {
      shape([[-.048,.01,z],[.048,.01,z],[.048,.01,z+1.2],[-.048,.01,z+1.2]],'#b3e3ff85');
    }
    ctx.fillStyle = '#4d9de7a8';
    cloud(city.road,u,u);
    const near = [-5,.03,scan], far = [5,.03,scan];
    shape([near,far,[5,.03,scan+2],[-5,.03,scan+2]],
      gradient([0,.03,scan],[0,.03,scan+2],'#26adff67','#2297ff00'));
    path([near,far],'#47d8ff95',1.1);

    function car(x, z, amber) {
      const at = ([a,b,c]) => [x+a,b,z+c];
      const stroke = (pts,color,weight) => path(pts.map(at),color,weight);
      const paint = (pts,fill,color,weight) => shape(pts.map(at),fill,color,weight);
      const edge = amber ? '#ffc678' : '#5ff9ed';
      const palette = amber ? ['#287fcbb0','#369aea','#5fd8fd','#aee7ff'] :
        ['#0a7daeac','#1aacd6','#1ee9e0','#8bffff'];
      const corner = (a,b,c) => [a*1.12,b*1.91,c*2.49];
      for (let y of [0,1]) {
        stroke([corner(-1,y,-1),corner(-1,y,1),corner(1,y,1)],edge+'93',1.2);
      }
      stroke([corner(-1,0,1),corner(-1,1,1)],edge+'93',1.2);
      paint([[-1.01,.04,-2.26],[1.01,.04,-2.26],[1.01,.04,2.31],[-1.01,.04,2.31]],'#020813cd');
      light([x,.12,z],2.7,amber?'#0d68e4':'#0a91cd',.26,.55);
      // Dark inner surfaces occlude the street through the projected samples.
      for (let i = panels.length - 1; i > 0; i--) {
        const a = panels[i], b = panels[i-1];
        for (let j = 1; j < 7; j++) {
          const glass = j === 5 || i === 4 && j < 5;
          paint([a[j],b[j],b[j+1],a[j+1]], glass ? '#07152d' : '#0d3754');
        }
      }
      paint([[-.92,.21,-2.25],[-.92,.66,-2.32],[.92,.66,-2.32],[.92,.21,-2.25]],'#071529');
      ctx.globalCompositeOperation = 'lighter';
      city.body.forEach((bucket, i) => {
        ctx.fillStyle = palette[i];
        const size = (i===3 ? 1.45 : 1.02)*u;
        cloud(bucket,size,size,x,z);
      });
      ctx.globalCompositeOperation = 'source-over';
      for (const j of [2,5,6]) stroke(panels.map(section => section[j]), palette[2],.95);
      for (const i of [1,3,4,6]) stroke(panels[i].slice(2,6),palette[3],.95);
      stroke([[.98,.38,-2.13],[.98,.38,2.13]],palette[1],1.5);
      stroke([[.71,1.58,.29],[.96,.97,.29],[.97,.4,.29]],palette[2],1.5);
      stroke([[.71,1.58,.39],[.96,.97,.39]],palette[2],1);
      for (let wheelZ of [-1.48,1.47]) {
        for (let r of [.39,.27,.19]) {
          const ring = Array.from({length:25}, (_,i)=>[1.005,.39+sin(i*tau/24)*r,wheelZ+cos(i*tau/24)*r]);
          paint(ring, r===.39 ? '#040b18' : '#0d2642', palette[1],1.2);
        }
        for (let j=0; j<8; j++){
          const a = j * PI / 4;
          stroke([[1.01,.39,wheelZ],[1.01,.39+.21*cos(a),wheelZ+.21*sin(a)]],palette[2],1.1);
        }
        dot(at([1.01,.39,wheelZ]),2.1,palette[3]);
      }
      for (let j=0; j<5; j++) {
        stroke([[-.61,.27+j*.052,-2.32],[.61,.27+j*.052,-2.32]],palette[1],.8);
      }
      for (let sign of [-1,1]) {
        const lamp = [sign*.78,.64,-2.33];
        stroke([[sign*.43,.61,-2.33],lamp,[sign*.92,.71,-2.06]],'#ceffff',2.4);
        light(at(lamp),.48,'#39d6ff',.82,.69);
        light(at([sign*.76,.04,-2.88]),.65,'#16a7f9',.42,.33);
      }
      stroke([[.96,.89,2.17],[.96,.82,1.95]],'#ff9f47',2.4);
      light(at([.96,.89,2.17]),.35,'#ff7139',.64);
      for (let y of [0,1]) stroke([corner(-1,y,-1),corner(1,y,-1),corner(1,y,1)],edge,1.18);
      for (let [a,c] of [[-1,-1],[1,-1],[1,1]]) {
        stroke([corner(a,0,c),corner(a,1,c)],edge,1.18);
        dot(at(corner(a,1,c)),1.9,edge);
      }
      const dz = scan - z;
      if (Math.abs(dz) < 2.46) {
        const bottom = [-1.1,.1,dz], top = [-1.1,1.9,dz];
        paint([bottom,top,[1.1,1.9,dz],[1.1,.1,dz]],gradient(at(top),at(bottom),'#52fbff02','#59eaff40'));
        stroke([[1.1,0,dz],[1.1,1.9,dz]],'#64ffff8a',1);
      }
    }
    if (motion) {
      // Previous poses, displaced along the car's trajectory.
      const z = -1.24-.52*sin(.65*t);
      for (let i=3;i>=1;i--) {
        const offset = z + i*1.34;
        const shift = ([x,y,d]) => [x,y,d+offset];
        const ink = ['','#b9adff','#9a7bffbb','#8e68f87f'][i];
        for (const j of [2,5,6,7]) path(panels.map(row=>shift(row[j])),ink,1.1);
        for (let j=2;j<panels.length;j++) path(panels[j].map(shift),ink,.66);
        ctx.fillStyle = ink;
        cloud(city.body[3],u,u,0,offset);
      }
      for (let x of [-.98,.98]) {
        const start=[x,.18,z+1],end=[x,.18,z+7.6];
        path([start,end],gradient(start,end,'#4effee','#8247f600'),2);
      }
      car(0,z,false);
      for (let i=0;i<5;i++) {
        const v = (i+5-t*1.5%5)%5, d = z-4.15+v*.77;
        const tip = [1.63,.08,d];
        ctx.globalAlpha = Math.min(1,v*2,(5-v)*2);
        path([[1.36,.08,d+.32],tip,[1.9,.08,d+.32]],'#86fff3',2.2);
        light(tip,.47,'#16d9fe',ctx.globalAlpha*.65);
      }
      ctx.globalAlpha = 1;
    } else if (rain) {
      // Dusk, wet pavement and an unfamiliar obstacle in the second lane.
      const dusk = ctx.createLinearGradient(0,0,0,h);
      dusk.addColorStop(0,'#a1487799');
      dusk.addColorStop(.59,'#57295b66');
      dusk.addColorStop(1,'#102e53a8');
      ctx.fillStyle = dusk;
      ctx.fillRect(0,0,w,h);
      for(let z of [-5,-1,3,7,11]) {
        light([-4,.02,z],.4,'#ff8547',.52,5.3);
        light([4,.02,z],.4,'#de595c',.46,4.1);
      }
      car(-1.58,-1.68+.23*sin(.56*t),false);
      const orange='#ffbc72';
      for (const dz of [.82,-.08]) {
        shape([[.56,0,dz],[3.48,0,dz],[3.48,1.44,dz],[.56,1.44,dz]],'#ff80420d',orange);
        for (let dx of [.56,3.48]) path([[dx,0,dz],[dx,0,.82],[dx,1.44,.82],[dx,1.44,dz]],orange);
      }
      for (const x of [1.08,2.96]) {
        light([x,0,.35],1.1,'#ef6833',.54,.43);
        path([[x,.09,.08],[x,1.09,.37],[x,.09,.67]],'#6b4444',6);
        dot([x,1.17,.37],4.3,'#ffe8b8');
        light([x,1.17,.37],.68,'#ff7b19',.7+.28*cos(t*5));
      }
      for (const y of [.31,.72]) {
        shape([[.77,y,.17],[3.27,y,.17],[3.27,y+.27,.17],[.77,y+.27,.17]],'#ed603b',orange);
        for(let i=0;i<6;i++) {
          const x=.83+.4*i;
          shape([[x,y,.17],[x+.19,y,.17],[x+.35,y+.27,.17],[x+.16,y+.27,.17]],'#ffe1bc');
        }
      }
      ctx.strokeStyle = '#bfeaff59';
      ctx.lineWidth = u*.75;
      ctx.beginPath();
      const drops = city.rain;
      for(let i=0;i<drops.length;i+=4) {
        const y = (drops[i]+t*drops[i+1])%1;
        const x = (drops[i+2]-.16*y)%1;
        const len = u*drops[i+3];
        ctx.moveTo(w*x,h*y);
        ctx.lineTo(w*x-len*.27,h*y+len);
      }
      ctx.stroke();
    } else {
      car(1.73,3.31+.42*sin(t*.57),true);
      car(-1.37,-2.1+.19*sin(.63*t),false);
    }
  }
  // SIGMA first completes missing categories, then aligns the two feature graphs.
  function graphMatching(ctx, w, h, t) {
    ctx.save();
    ctx.translate(w*.52, h*.47);
    const unit = Math.min(w/650,h/370);
    ctx.scale(unit, unit);
    const colors = ['#57e5ea','#ffbb67','#a794ff','#8af0a9'];
    const phase = (t+1.1)%8;
    const clamp = v => Math.max(0,Math.min(1,v));
    const fill = clamp((phase-1.5)*.72)*clamp((7.9-phase)*1.7);
    const centers = [
      [[-204,-43],[-130,-66],[-113,23],[-185,59]],
      [[127,-70],[196,-16],[165,66],[97,12]]
    ];
    function halo(x,y,r,color,power) {
      const light=ctx.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,color); light.addColorStop(1,color+'00');
      ctx.fillStyle=light;
      ctx.globalAlpha=power;
      ctx.fillRect(x-r,y-r,2*r,2*r);
      ctx.globalAlpha=1;
    }
    function dot(x,y,size,color) {
      ctx.beginPath(); ctx.arc(x,y,size,0,tau);
      ctx.fillStyle=color; ctx.fill();
    }
    for (let x=-306;x<=306;x+=15) for (let y=-180;y<=180;y+=15) dot(x,y,.85,'#6fb8e328');
    const graphs=centers.map((classes,side) => {
      const x0=side ? 150 : -157;
      halo(x0,0,196,side ? '#6142ef' : '#107be0',.24);
      ctx.fillStyle='#cce8ff';
      ctx.font='550 '+Math.max(16,11/unit)+'px "DM Sans", sans-serif';
      ctx.textAlign='center';
      ctx.fillText(side ? localize('Target','目标域') : localize('Source','源域'),x0,-132);
      const nodes=[];
      classes.forEach(([cx,cy],type) => {
        const missing=type===1-side;
        const strength=missing?fill:1;
        const ox=cx+5*cos(t*.56+type*2+side), oy=cy+5*sin(t*.65+type+side*4);
        const color=colors[type];
        halo(ox,oy,62,color,.17*strength);
        if(missing) {
          ctx.beginPath(); ctx.arc(ox,oy,35+1.5*sin(3*t),0,tau);
          ctx.setLineDash([3,5]); ctx.strokeStyle=color;
          ctx.lineWidth=1.5; ctx.globalAlpha=1-.86*fill; ctx.stroke();
          ctx.setLineDash([]); ctx.globalAlpha=1;
        }
        for(let i=0;i<7;i++){
          const angle=tau*i/6+type*1.7+side*.92+t*.095;
          const r=i===6?0:23+5*cos(i*4+type+side*.7+t*.49);
          nodes.push({x:ox+r*cos(angle),y:oy+r*sin(angle),type,strength,center:i===6});
        }
      });
      for (const [i,a] of nodes.entries()) for (const b of nodes.slice(i+1)) {
        const same=a.type===b.type;
        if(!same && !(a.center || b.center)) continue;
        ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
        ctx.strokeStyle=same ? colors[a.type] : '#a5daff';
        ctx.globalAlpha=Math.min(a.strength,b.strength)*(same ? .46 : .16);
        ctx.lineWidth=same ? 1.12 : .8; ctx.stroke();
      }
      ctx.globalAlpha=1;
      return nodes;
    });
    // Curves carry correspondences between nodes of the same category.
    for (const [i,a] of graphs[0].entries()) {
      if(i%7!==6 && i%7!==2 && i%7!==0) continue;
      const b=graphs[1][i], color=colors[a.type];
      const strength=Math.min(a.strength,b.strength);
      if(!strength) continue;
      const shift=7*(i%7-3);
      const x1=a.x+(b.x-a.x)*.43, y1=a.y+shift;
      const x2=b.x-(b.x-a.x)*.43, y2=b.y-shift;
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.bezierCurveTo(x1,y1,x2,y2,b.x,b.y);
      ctx.strokeStyle=color; ctx.lineWidth=a.center ? 1.7 : 1;
      ctx.globalAlpha=strength*(a.center ? .76 : .24); ctx.stroke();
      const u=(t*.34+i*.431)%1, v=1-u;
      const x=v**3*a.x+3*v*v*u*x1+3*v*u*u*x2+u**3*b.x;
      const y=v**3*a.y+3*v*v*u*y1+3*v*u*u*y2+u**3*b.y;
      halo(x,y,15,color,.65*strength);
      ctx.globalAlpha=strength; dot(x,y,a.center ? 3.1 : 1.7,'#ffffff');
    }
    for(const nodes of graphs) for(const n of nodes) {
      const color=colors[n.type], r=n.center ? 7.7 : 4.4;
      halo(n.x,n.y,r*3,color,n.strength*.43);
      ctx.globalAlpha=n.strength;
      dot(n.x,n.y,r+1.3,'#0c2347'); dot(n.x,n.y,r,color);
      dot(n.x-r*.19,n.y-r*.32,r*.41,'#ffffffbd');
    }
    ctx.restore();
  }

  function room(ctx, w, h, t, work) {
    const rnd = randomSequence();
    const reconstruct = work === 'ir3d-bench';
    const yaw = (reconstruct ? .39 : .73) + .071*sin(.37*t);
    const pitch = (reconstruct ? .62 : .475) + .015*cos(.39*t);
    const scale = Math.min(w/14.2,h/8.9);
    const view = camera(ctx,w,h,yaw,pitch,Infinity,scale,w*.55,h*.628);
    const {p, path, dot, light, gradient, u} = view;
    const mesh = [];
    const shape = reconstruct ? (vertices,...style) => {
      mesh.push(vertices);
      view.shape(vertices,...style);
    } : view.shape;
    const blue = '#64b4ff', ice = '#9cecff', gold = '#ffc47a';
    const plane = (x,z,y,a,b) => [[x,y,z],[a,y,z],[a,y,b],[x,y,b]];
    function box(x,y,z,dx,dy,dz,colors,edge='#77caff85',weight=.75) {
      const a = plane(x,z,y,x+dx,z+dz);
      const b = plane(x,z,y+dy,x+dx,z+dz);
      shape([a[0],a[1],b[1],b[0]],colors[0],edge,weight);
      shape([a[1],a[2],b[2],b[1]],colors[1],edge,weight);
      shape(b,colors[2],edge,weight);
    }
    function ellipse(x,y,z,r,fill,color,weight=1) {
      const [px,py] = p(x,y,z);
      ctx.beginPath();
      ctx.ellipse(px,py,scale*r,scale*r*sin(pitch),0,0,tau);
      ctx.fillStyle = fill;
      ctx.fill();
      if (color) {
        ctx.strokeStyle = color;
        ctx.lineWidth = weight*u;
        ctx.stroke();
      }
    }
    const wallX = (x,y,z,a,b) => [[x,y,z],[x,a,z],[x,a,b],[x,y,b]];
    const wallZ = (x,y,z,a,b) => [[x,y,z],[x,a,z],[b,a,z],[b,y,z]];
    const slate = ['#11284a','#19416b','#2a5882'];
    const violet = ['#202b56','#33497b','#485f91'];
    const warm = ['#835262','#c38070','#f4ba87'];
    const aqua = ['#0f5574','#128f9d','#75e5dc'];
    const cabinet = ['#0e1b38','#172e54','#315781'];

    // Faint measuring lattice beneath the cutaway.
    light([0,1,0],9,'#254dca',.46,.58);
    for (let i=-8;i<=8;i++) {
      path([[i,-.29,-9],[i,-.29,9]],'#4d99e520',.6);
      path([[-9,-.29,i],[9,-.29,i]],'#4d99e520',.6);
    }
    for (let i=0;i<940;i++) {
      const [x,y] = p((rnd()-.5)*17,-.29,(rnd()-.5)*16);
      ctx.fillStyle = '#518ef24a';
      ctx.fillRect(x,y,1.1*u,1.1*u);
    }
    // Plinth, floorboards, and two clipped walls.
    box(-3.8,-.26,-3.2,7.6,.26,6.4,['#0a1838','#152963','#132948'],blue,1.1);
    for (let i=1;i<22;i++) {
      const x=-3.8+i*7.6/22;
      path([[x,0,-3.2],[x,0,3.2]],'#7cd1fc42',.8);
      const z=rnd()*4-2;
      path([[x,0,z],[x+.35,0,z]],'#7cd1fc42',.8);
    }
    const wallA = gradient([-3.8,3.2,-.1],[-3.8,0,-.1],'#193660','#101f41');
    const wallB = gradient([0,3.2,3.2],[0,0,3.2],'#294273','#101c3e');
    shape(wallX(-3.8,0,-3.2,3.2,3.2),wallA,blue);
    shape(wallZ(-3.8,0,3.2,3.2,3.8),wallB,blue);
    for (let i=-3;i<=3;i++) {
      path([[-3.8,.02,i],[-3.8,3.2,i]],'#76adff29',.65);
      path([[i,.02,3.2],[i,3.2,3.2]],'#76adff29',.65);
    }
    path([[-3.8,3.2,-3.2],[-3.8,3.2,3.2],[3.8,3.2,3.2]],ice,1.5);
    path([[-3.8,.07,-3.2],[-3.8,.07,3.2],[3.8,.07,3.2]],blue,1.6);

    // Four panes open onto a miniature nighttime skyline.
    const windowPane = wallX(-3.78,1.26,-2.65,2.84,1.61);
    shape(windowPane,gradient(windowPane[1],windowPane[0],'#26339c','#31a2c9'),ice,1.2);
    for (let i=0;i<20;i++) {
      const z=-2.64+i*.21;
      const top=1.39+rnd()*.77;
      shape(wallX(-3.76,1.27,z,top,z+.21),'#0d3371');
      for(let j=1.36;j<top;j+=.11) {
        if (rnd()<.6) dot([-3.75,j,z+.09],.7,rnd()<.6?gold:ice);
      }
    }
    for (let i=1;i<4;i++) {
      const z=-2.65+i*1.065;
      path([[-3.73,1.26,z],[-3.73,2.84,z]],'#0b244c',2.2);
      path([[-3.73,1.26,z+.02],[-3.73,2.84,z+.02]],blue,.7);
    }
    path([[-3.73,2.47,-2.65],[-3.73,2.47,1.61]],'#93dcffad',1);
    box(-3.78,1.16,-2.73,.23,.09,4.44,slate,blue);
    light([-3.6,1.88,-.44],3.1,'#04b6ff',.25,.64);
    for(let i=0;i<4;i++) {
      const z=i*1.06-2.61;
      shape([[-3.6,.01,z],[-3.6,.01,z+.94],[.93,.01,z+.38],[.93,.01,z-.56]],
        gradient([-3.6,0,z],[1,0,z],'#53b8ff45','#52b8ff00'));
    }
    // Bookshelf against the rear wall.
    box(-3.42,.02,2.5,2.2,2.7,.55,cabinet);
    for (let row=0;row<4;row++) {
      const y=.12+row*.64;
      shape(wallZ(-3.35,y,2.49,y+.56,-1.28),'#081934','#5e90cd',.75);
      for (let i=0;i<14;i++) {
        if ((i+row*2)%6===0) continue;
        const palette = [slate,violet,aqua,warm][Math.floor(rnd()*4)];
        const x=-3.3+.14*i;
        box(x,y+.01,2.46,.102,.22+rnd()*.3,.05,palette,null);
      }
      path([[-3.38,y,2.46],[-1.26,y,2.46]],'#66caff',.88);
    }
    // Large framed landscape, sideboard and vase.
    shape(wallZ(-.55,1.08,3.16,2.65,1.82),'#0a1937',ice,1.15);
    shape(wallZ(-.46,1.17,3.15,2.56,1.73),gradient([0,2.55,3.15],[0,1.2,3.15],'#584aa5','#ff9e8c'));
    dot([1.21,2.12,3.13],8.5,gold);
    shape([[-.46,1.18,3.12],[-.46,1.68,3.12],[.2,2.1,3.12],[1.1,1.44,3.12],
      [1.73,1.74,3.12],[1.73,1.18,3.12]],'#343167');
    shape([[-.46,1.18,3.12],[-.46,1.54,3.12],[.1,1.37,3.12],[.84,1.87,3.12],
      [1.73,1.39,3.12],[1.73,1.18,3.12]],'#102449');
    box(-.83,.08,2.31,2.94,.69,.74,slate);
    for(let i=0;i<3;i++) {
      const x=-.79+.96*i;
      shape(wallZ(x,.14,2.29,.7,x+.91),'#152d50','#649ada',.6);
      path([[x+.3,.58,2.28],[x+.61,.58,2.28]],gold,1.3);
    }
    box(.91,.77,2.44,.57,.09,.38,warm);
    box(.95,.86,2.46,.55,.09,.36,aqua);

    // Rug, modular couch and contrasting throw cushions.
    shape(plane(-2.5,-2.71,.016,1.56,1.29),'#0c2040','#568ec9');
    shape(plane(-2.41,-2.62,.019,1.47,1.2),null,'#5499ea88',.85);
    for (let i=0;i<22;i++) {
      const z=-2.52+.17*i;
      path([[-2.33,.02,z],[1.4,.02,z]],'#669fda29',.8);
    }
    box(-3.46,.06,-2.57,1.67,.34,4.02,cabinet);
    box(-3.46,.4,-2.51,.33,.79,3.92,violet);
    for (let i=2;i>=0;i--) {
      const z=-2.24+1.12*i;
      box(-3.11,.42,z,1.31,.27,1.08,violet);
      box(-3.12,.68,z,.32,.61,1.08,violet);
      path([[-2.81,1.16,z+.07],[-2.81,1.16,z+1]],'#91a9f399',.8);
    }
    for (let z of [-2.55,1.12]) box(-3.46,.37,z,1.68,.55,.31,violet);
    box(-2.78,.7,.27,.27,.54,.63,aqua);
    box(-2.72,.7,-2.05,.28,.53,.59,warm);

    // Coffee table.
    for(let x of [-.87,.02]) for(let z of [-1.6,.25]) box(x,.03,z,.085,.48,.085,cabinet);
    box(-.99,.47,-1.73,1.19,.12,2.21,slate,ice);
    box(-.81,.6,-1.37,.63,.06,.48,warm);
    box(-.74,.66,-1.4,.45,.055,.54,violet);
    ellipse(-.31,.61,-.09,.22,'#091b2b',ice);
    ellipse(-.31,.72,-.09,.17,'#76e0ea',ice);
    // Lamp and a fan of leaves at the window.
    const stem = [-2.42,1.97,1.92];
    path([[-2.42,.05,1.92],stem],'#f9c583',1.5);
    ellipse(-2.42,.05,1.92,.32,'#132955',gold);
    const shade = Array.from({length:26},(_,i)=>[-2.42+.43*cos(i*tau/25),1.84,1.92+.43*sin(i*tau/25)]);
    shape([...shade.slice(0,13),[-2.69,2.32,1.92],[-2.15,2.32,1.92]],'#f59c67',gold);
    ellipse(-2.42,1.84,1.92,.43,'#fff0c1',gold);
    ellipse(-2.42,2.32,1.92,.27,'#ef9c6d',gold);
    light(stem,1.42,'#ff8b36',.65);
    light([-2.42,.07,1.92],1.66,'#ff9a55',.35,.48);
    const root=[2.91,.59,1.84];
    box(2.61,.02,1.54,.6,.57,.6,violet);
    for(let i=0;i<11;i++) {
      const phi=i*2.4, x=.74*cos(phi),z=.74*sin(phi), y=.6+rnd()*1.01;
      const tip=[root[0]+x,y+.58,root[2]+z];
      const neck=[root[0]+.28*x,y*.58+.58,root[2]+.28*z];
      path([root,neck],'#52daca',.9);
      const middle=[root[0]+.55*x,.78*y+.76,root[2]+.55*z];
      shape([neck,middle,tip,[middle[0],middle[1]-.26,middle[2]]],i%2?'#158a9f':'#185c79','#77e9d9',.7);
    }
    light(root,1.55,'#06c6db',.29);

    if (reconstruct) {
      // Reproject the same surfaces as a wireframe to inspect scene geometry.
      const edge = w*(.48 + .178*sin(t*.65));
      ctx.save();
      ctx.beginPath();
      ctx.rect(edge,0,w-edge,h);
      ctx.clip();
      ctx.fillStyle = '#051431d9';
      ctx.fillRect(0,0,w,h);
      for (const vertices of mesh) {
        const weight = vertices.length===4 ? .88 : .68;
        view.shape(vertices,'#2d7fd91b','#5adeffc8',weight);
        if (vertices.length===4) {
          path([vertices[0],vertices[2]],'#5fb6ff60',.65);
          for (const v of vertices) dot(v,1.25,'#aefff8');
        }
      }
      ctx.restore();
      const beam=ctx.createLinearGradient(0,0,0,h);
      beam.addColorStop(0,'#74ebff00');
      beam.addColorStop(.46,'#a0fff9');
      beam.addColorStop(1,'#74ebff00');
      ctx.shadowBlur=14*u;
      ctx.shadowColor='#20e1ff';
      ctx.fillStyle=beam;
      ctx.fillRect(edge,0,2*u,h);
      ctx.shadowBlur=0;
      return;
    }

    // A tracked camera sweeps between viewpoints. Its frustum points at the table.
    const angle = 1.26 * sin(.53*t + .37);
    const track = a => [6.15*sin(yaw+a),.88,-6.15*cos(yaw+a)];
    const arc = Array.from({length:85},(_,i)=>track((i-42)/30));
    path(arc,'#67abf3a6',1.35);
    for(let i=0;i<arc.length;i+=12) {
      light(arc[i],.25,'#278cff',.8);
      dot(arc[i],2.3,ice);
    }
    const eye=track(angle);
    const direction = angle+yaw;
    const frame = (r,width,height) => [-1,1].flatMap(s => [-s,s].map(v => [
      eye[0] - r*sin(direction) + s*width*cos(direction),
      eye[1] + v*height,
      eye[2] + r*cos(direction) + s*width*sin(direction)
    ]));
    const gate=frame(1.68,.86,.56);
    for(let i=0;i<4;i++) {
      shape([eye,gate[i],gate[(i+1)%4]],'#5fe8ff1e','#6afaffb9',.9);
    }
    shape(gate,'#48bdff20',ice,1.2);
    const rear=frame(-.46,.35,.23);
    shape(rear,'#153f69',ice,1.4);
    for (const tip of rear) path([tip,eye],ice,1.25);
    dot(eye,3.7,'#edffff');
    light(eye,.83,'#2dbdff',.86);
    ctx.setLineDash([3*u,4*u]);
    path([eye,[0,.91,0]],'#5ce8ff9a',1);
    ctx.setLineDash([]);
    dot([0,.91,0],2.3,'#faffff');
    light([0,.91,0],.54,'#35baff',.9);
  }

  window.drawSpatialScene = function(ctx, w, h, chapter, t, work) {
    if (!w || !h) return;
    ctx.save();
    ctx.fillStyle = '#081324';
    ctx.fillRect(0,0,w,h);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (work === 'sigma') graphMatching(ctx, w, h, t);
    else if (chapter === 'perception') street(ctx, w, h, t, work);
    else room(ctx, w, h, t, work);
    const veil = ctx.createLinearGradient(0,0,w,0);
    veil.addColorStop(0,'#080d17');
    veil.addColorStop(.24,'#080d1700');
    veil.addColorStop(.87,'#080d1700');
    veil.addColorStop(1,'#080d1799');
    ctx.fillStyle = veil;
    ctx.fillRect(0,0,w,h);
    ctx.restore();
  };
})();
