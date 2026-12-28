// Project filters on the Work page
document.querySelectorAll('.filters button').forEach(btn => btn.onclick = () => {
  let shown = 0;
  document.querySelectorAll('[data-c]').forEach(card => {
    card.hidden = btn.dataset.f !== 'all' && card.dataset.c !== btn.dataset.f;
    if (!card.hidden) shown++;
  });
  document.querySelectorAll('.filters button').forEach(b => b.setAttribute('aria-pressed', b === btn));
  document.getElementById('empty').hidden = shown > 0;
});

// 3D mechanical watch: opens on scroll down, closes on scroll up
const canvas = document.getElementById('watch');
if (canvas && window.THREE) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 1, 100);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const watch = new THREE.Group(), layers = [], spinning = [];
  scene.add(watch);
  const mat = color => new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.35 });
  const ring = (r, tube, color) => new THREE.Mesh(new THREE.TorusGeometry(r, tube, 16, 72), mat(color));
  function box(w, h, color, x, y) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.15), mat(color));
    m.position.set(x, y, 0);
    return m;
  }
  function gear(r, teeth, color, x, y) {
    const shape = new THREE.Shape();
    for (let i = 0; i <= teeth * 4; i++) {
      const a = i / (teeth * 4) * Math.PI * 2, d = i % 4 < 2 ? r : r * 0.82;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, r * 0.35, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false }), mat(color));
    m.position.set(x, y, 0);
    spinning.push(m);
    return m;
  }
  // Each layer has a closed depth and an open depth
  function layer(closed, open, ...parts) {
    const g = new THREE.Group();
    g.add(...parts);
    watch.add(g);
    layers.push({ g, closed, open });
  }
  const back = new THREE.Mesh(new THREE.CircleGeometry(4, 72), mat(0x151522));
  layer(-0.6, -6, back, ring(4, 0.35, 0x2f8cff), box(2.6, 2, 0x22222e, 0, 5.2), box(2.6, 2, 0x22222e, 0, -5.2));
  layer(-0.3, -3, gear(1.8, 18, 0xa970ff, -1.4, 0.8), gear(1.3, 12, 0xff8a2a, 1.4, -0.9));
  layer(0, -0.5, gear(1.1, 11, 0x2f8cff, 1.5, 1.5), gear(1, 10, 0xc9ced8, -1.3, -1.8));
  const marks = [ring(3.5, 0.06, 0xc9ced8)];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, m = box(0.12, 0.5, 0xffffff, Math.sin(a) * 3, Math.cos(a) * 3);
    m.rotation.z = -a;
    marks.push(m);
  }
  layer(0.3, 2.5, ...marks);
  layer(0.5, 4.5, box(0.18, 2.2, 0xffffff, 0, 1), box(0.12, 2.8, 0xff8a2a, 1, 0.8));
  layers[4].g.children[1].rotation.z = -0.9;
  layer(0.7, 6.5, ring(3.9, 0.22, 0xa970ff));
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(3, 5, 8);
  scene.add(light, new THREE.AmbientLight(0xffffff, 0.45));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let p = 0;
  function draw() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < h ? 30 : 20;
    camera.updateProjectionMatrix();
    const max = document.documentElement.scrollHeight - h;
    const target = still || max <= 0 ? 0 : Math.min(scrollY / max * 1.5, 1);
    p += (target - p) * 0.08;
    layers.forEach(l => l.g.position.z = l.closed + (l.open - l.closed) * p);
    watch.rotation.set(-0.25 * p, -1.1 * p, 0);
    if (!still) spinning.forEach((g, i) => g.rotation.z += (i % 2 ? -1 : 1) * 0.005);
    renderer.render(scene, camera);
    if (!still) requestAnimationFrame(draw);
  }
  draw();
}

// Projects come from content/projects.json (edit them on /admin)
const el = (tag, props) => Object.assign(document.createElement(tag), props);
document.querySelectorAll('[data-projects]').forEach(async grid => {
  let data = window.PROJECTS;
  try { data = await (await fetch('content/projects.json', { cache: 'no-cache' })).json(); } catch (e) { /* opened as a file */ }
  const items = data.items;
  items.filter(p => ['all', p.service].includes(grid.dataset.projects)).forEach(p => {
    const card = el('article', { className: 'card' });
    card.dataset.c = p.service;
    const id = (p.youtube || '').match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/);
    if (p.video) {
      card.append(el('video', { src: p.video, poster: p.image || '', controls: true, preload: 'none', playsInline: true }));
    } else if (id) {
      const play = el('button', { className: 'play' });
      play.append(el('img', { src: p.image || `https://i.ytimg.com/vi/${id[1]}/hqdefault.jpg`, alt: 'Play ' + p.title, loading: 'lazy' }));
      play.onclick = () => play.replaceWith(el('iframe', { src: `https://www.youtube-nocookie.com/embed/${id[1]}?autoplay=1`, title: p.title, allow: 'autoplay; fullscreen' }));
      if (location.protocol === 'file:') play.onclick = () => open(p.youtube, '_blank');
      card.append(play, el('a', { className: 'yt', href: p.youtube, target: '_blank', rel: 'noopener', textContent: '↗ Watch on YouTube' }));
    } else if (p.image) {
      card.append(el('img', { src: p.image, alt: p.title, loading: 'lazy' }));
    }
    card.append(el('h3', { textContent: p.title }), el('p', { textContent: p.description || '' }));
    grid.append(card);
  });
});

// Back button: previous page if it was on this site, otherwise home
document.querySelector('.back')?.addEventListener('click', e => {
  if (document.referrer && new URL(document.referrer).host === location.host && history.length > 1) {
    e.preventDefault();
    history.back();
  }
});
