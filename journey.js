// Both maps use a 1000 × 500 projection. The paths end at the projected city centres.
(() => {
  const section = document.getElementById('experience');
  const atlas = section.querySelector('.atlas');
  const layer = section.querySelector('.map-layer');
  const views = [...section.querySelectorAll('.map-views button')];
  const play = section.querySelector('.play-route');
  const labels = section.querySelector('.city-labels');
  const stops = section.querySelector('.route-stops');
  const articles = [...section.querySelectorAll('.map-stories article')];
  const skyline = section.querySelector('.skyline');
  const status = section.querySelector('#route-status');
  const light = section.querySelector('.route-light');
  const arrow = light.querySelector('.route-arrow');
  const trail = light.querySelector('.route-trail');
  const points = section.querySelector('.map-points');
  const paths = [...section.querySelectorAll('.route-arcs path')];
  const world = paths.map(path => path.getAttribute('d'));
  // In the regional view the two long legs continue west to Lausanne.
  const asia = [
    'M493.82 81.77 Q566 129 549.95 238.2',
    'M549.95 238.2 Q444 278 444.38 403.81',
    'M444.38 403.81 Q186 384 2 162',
    'M2 93 Q318 15 542.57 258.26'
  ];
  const swiss = 3;
  const last = articles.length - 1;
  let regional = false, selected = last, running = false, frozen = false;
  let leg = 0, seconds = 0, route, arrowScale = 1;
  const projections = new Map();
  const steps = 80;
  const svg = (parent, tag, attrs) => {
    const child = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) child.setAttribute(key,value);
    parent.append(child);
    return child;
  };
  function control(parent, city, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls','city-details');
    button.textContent = city;
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', event => {
      const next = {ArrowRight:index+1, ArrowLeft:index-1, Home:0, End:last}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const destination = (next + articles.length) % articles.length;
      select(destination);
      parent.children[destination].focus({preventScroll:true});
    });
    parent.append(button);
    return button;
  }
  const cities = articles.map((article, i) => {
    const heading = article.querySelector('h4');
    const name = heading.textContent;
    const year = article.querySelector('span').textContent.match(/\d{4}/)[0];
    const label = control(labels, name, i);
    const flag = heading.querySelector('.place-flag')?.cloneNode(false);
    if (flag) {
      flag.alt = '';
      label.prepend(flag);
    }
    const stop = control(stops, name, i);
    const date = document.createElement('span');
    const title = document.createElement('b');
    date.textContent = year;
    title.textContent = name;
    stop.replaceChildren(date, ' ', title);
    const leader = svg(section.querySelector('.map-leaders'),'line',{});
    const point = svg(points,'g',{});
    svg(point,'circle',{r:15,fill:'url(#map-glow)'});
    svg(point,'circle',{r:16,class:'halo-ring'});
    svg(point,'circle',{r:4.3,class:'beacon'});
    return {article, name, label, stop, leader, point};
  });
  const west = document.createTextNode('');
  cities[swiss].label.prepend(west);
  const progress = document.createElement('div');
  progress.className = 'route-progress';
  stops.append(progress);
  function indicate(position) {
    progress.style.transform = 'scaleX(' + position / last + ')';
  }

  // Where hit areas overlap, use the nearest city even when another pin is on top.
  points.addEventListener('click', event => {
    const cursor = new DOMPoint(event.clientX,event.clientY).matrixTransform(points.getScreenCTM().inverse());
    let nearest = 0, distance = Infinity;
    cities.forEach(({pin}, i) => {
      if (regional && i === swiss) return;
      const d = Math.hypot(cursor.x - pin.x,cursor.y - pin.y);
      if (d < distance) { nearest = i; distance = d; }
    });
    select(nearest);
  });

  // Offset the labels, never the pins. Suzhou and Hangzhou are only a few pixels apart.
  function placeCities() {
    const small = layer.clientWidth < 510;
    arrowScale = Math.max(1,520 / Math.max(260,layer.clientWidth));
    const positions = regional
      ? small ? [[645,17],[770,164],[628,450],[172,127],[764,314]]
              : [[633,71],[720,162],[654,419],[135,127],[736,300]]
      : small ? [[618,-8],[880,36],[507,355],[312,80],[853,290]]
              : [[753,45],[911,99],[695,286],[410,83],[896,218]];
    cities.forEach(({label, leader, point}, i) => {
      const [x,y] = positions[i];
      const outside = regional && i === swiss;
      label.style.left = x/10+'%';
      label.style.top = y/5+'%';
      const pin = i === 0 ? route[0].samples[0] : route[i-1].samples[steps];
      cities[i].pin = pin;
      point.setAttribute('transform','translate('+pin.x+' '+pin.y+')');
      point.setAttribute('visibility',outside ? 'hidden' : 'visible');
      leader.setAttribute('visibility',outside ? 'hidden' : 'visible');
      leader.setAttribute('x1',pin.x);
      leader.setAttribute('y1',pin.y);
      leader.setAttribute('x2',x);
      leader.setAttribute('y2',y);
    });
  }
  function project(local) {
    const changed = regional !== local;
    regional = local;
    west.data = local ? '← ' : '';
    atlas.classList.toggle('regional',local);
    views.forEach((view,i)=>view.setAttribute('aria-pressed',String(Boolean(i) === local)));
    section.querySelector('.world').setAttribute('aria-hidden',String(local));
    section.querySelector('.asia').setAttribute('aria-hidden',String(!local));
    const arcs = local ? asia : world;
    paths.forEach((path,i) => path.setAttribute('d',arcs[i]));
    // SVG coordinates stay the same on resize. Sample each projection once to
    // avoid forcing a layout read between successive frames of the flight.
    if (!projections.has(arcs)) {
      projections.set(arcs,paths.map(path => {
        const length = path.getTotalLength();
        const samples = Array.from({length:steps+1}, (_,i)=>path.getPointAtLength(i*length/steps));
        return {length,samples};
      }));
    }
    route = projections.get(arcs);
    placeCities();
    light.setAttribute('visibility','hidden');
    if (changed) {
      pageMotion.arrive(section.querySelector('.map-ink'),200,0);
      pageMotion.arrive(labels,255,0);
    }
  }
  function mark(i,announce=true) {
    const changed = selected !== i;
    selected = i;
    indicate(i);
    cities.forEach(({article,label,stop,leader,point}, j) => {
      const current = i === j;
      article.setAttribute('aria-hidden',String(!current));
      label.setAttribute('aria-pressed',String(current));
      stop.setAttribute('aria-pressed',String(current));
      stop.classList.toggle('visited',j<i);
      leader.classList.toggle('here',current);
      point.classList.toggle('here',current);
    });
    points.append(cities[i].point);
    paths.forEach((path,j) => path.classList.toggle('upcoming',running && j>i));
    const city = cities[i].name.toLowerCase().replace(' ', '-');
    skyline.querySelector('use').setAttribute('href','images/journey-cities.svg#'+city);
    if (changed) {
      pageMotion.arrive(articles[i],0,9);
      pageMotion.arrive(skyline,60,5);
    }
    if (announce) announceCity();
  }
  function announceCity() {
    status.textContent = [...articles[selected].children].map(el=>el.innerText).join(localize(', ', '，'));
  }
  function action() {
    const step = !pageMotion.playing;
    atlas.classList.toggle('route-paused',frozen);
    stops.classList.toggle('following',running);
    play.querySelector('use').setAttribute('href',step ? '#right' : running && !frozen ? '#pause' : '#play');
    play.querySelector('span').textContent = step ? localize('Next stop', '下一站')
      : !running ? localize('Play route', '播放路线')
      : frozen ? localize('Resume', '继续') : localize('Pause', '暂停');
    if (step) light.setAttribute('visibility','hidden');
  }
  function select(i) {
    running = frozen = false;
    if (regional && i === swiss) project(false);
    leg = i % paths.length;
    seconds = 0;
    light.setAttribute('visibility','hidden');
    action();
    mark(i);
  }
  play.addEventListener('click', () => {
    if (!pageMotion.playing) return select((selected+1) % cities.length);
    if (running) frozen = !frozen;
    else {
      // Start close enough to distinguish the short legs before crossing to Europe.
      if (!regional) project(true);
      running = true;
      leg = seconds = 0;
      mark(0);
      light.setAttribute('visibility','hidden');
    }
    action();
  });
  views.forEach(view => view.addEventListener('click', () => {
    const local = view.dataset.view === 'asia';
    if (local === regional) return;
    select(selected);
    project(local);
  }));
  function advance(dt) {
    if (frozen) return;
    seconds += dt;
    const wait = running ? (leg === 2 ? 2.85 : 1.85) : (leg === 0 ? 1.2 : .12);
    if (seconds <= wait) return;
    const duration = running ? (leg < 2 ? .95 : 1.95) : (leg < 2 ? .86 : 2.65);
    const u = Math.min(1,(seconds - wait) / duration);
    const path = paths[leg];
    const {length,samples} = route[leg];
    const distance = u * length;
    const index = Math.min(steps-1, Math.floor(u*steps));
    const fraction = u*steps-index;
    const point = samples[index], ahead = samples[index+1];
    const dx = ahead.x-point.x, dy = ahead.y-point.y;
    const x = point.x + dx*fraction, y = point.y + dy*fraction;
    const angle = Math.atan2(dy,dx) * 180 / Math.PI;
    const tail = Math.min(52,length * .35);
    if (light.getAttribute('visibility') === 'hidden') {
      trail.setAttribute('d',path.getAttribute('d'));
      trail.setAttribute('stroke-dasharray',tail+' '+length);
      light.setAttribute('visibility','visible');
    }
    trail.setAttribute('stroke-dashoffset',tail-distance);
    arrow.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+') scale('+arrowScale+')');
    if (running) indicate(leg+u);
    if (u < 1) return;
    light.setAttribute('visibility','hidden');
    leg++;
    seconds = 0;
    if (running && leg === swiss - 1) project(false);
    if (running) mark(leg);
    if (leg === paths.length) {
      running = false;
      leg = 0;
      action();
    }
  }
  stops.hidden = false;
  section.querySelector('.journey-tools').hidden = false;
  project(false);
  mark(last,false);
  action();
  document.addEventListener('motionchange',action);
  document.addEventListener('localechange', () => {
    // Keep the original English key for the skyline, even while a route is playing.
    for (const {article, label, stop} of cities) {
      const text = article.querySelector('h4').textContent;
      label.lastChild.data = text;
      stop.querySelector('b').textContent = text;
    }
    if (status.textContent) announceCity();
    action();
  });
  new ResizeObserver(placeCities).observe(layer);
  pageMotion.watch(atlas,advance);
})();
