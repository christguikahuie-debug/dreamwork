(() => {
  const cv = document.getElementById('traffic'), g = cv.getContext('2d');
  // Aéroports : nom, x, y (en proportion de l'écran)
  const HUB = [['Abidjan', .47, .56], ['Paris', .5, .27], ['Istanbul', .58, .33], ['Dubaï', .67, .43], ['Casablanca', .45, .39], ['Addis-Abeba', .6, .56],
    ['Doha', .64, .4], ['Lisbonne', .43, .33], ['Montréal', .22, .27], ['New York', .25, .34], ['São Paulo', .33, .76], ['Tokyo', .9, .34], ['Johannesburg', .56, .82], ['Dakar', .42, .5]];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W, H, D, planes = [];

  function size() {
    D = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * D; cv.height = H * D; g.setTransform(D, 0, 0, D, 0, 0);
  }
  const pt = i => [HUB[i][1] * W, HUB[i][2] * H];
  function route() {
    let a, b;
    do { a = Math.random() * HUB.length | 0; b = Math.random() * HUB.length | 0; }
    while (a === b || Math.hypot(HUB[a][1] - HUB[b][1], HUB[a][2] - HUB[b][2]) < .15);
    return { a, b, t: 0, v: .0016 + Math.random() * .0016, trail: [] };
  }
  function at(p, t) {
    const [x0, y0] = pt(p.a), [x2, y2] = pt(p.b);
    const cx = (x0 + x2) / 2, cy = (y0 + y2) / 2 - Math.hypot(x2 - x0, y2 - y0) * .28;
    const u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x2, u * u * y0 + 2 * u * t * cy + t * t * y2,
      2 * u * (cx - x0) + 2 * t * (x2 - cx), 2 * u * (cy - y0) + 2 * t * (y2 - cy), cx, cy];
  }
  function jet(x, y, ang) {
    g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(9, 0); g.lineTo(-5, -2); g.lineTo(-3, -9); g.lineTo(-6, -9); g.lineTo(-10, -2); g.lineTo(-10, 2); g.lineTo(-6, 9); g.lineTo(-3, 9); g.lineTo(-5, 2); g.closePath(); g.fill(); g.restore();
  }
  function grid() {
    g.strokeStyle = 'rgba(160,190,255,.12)'; g.lineWidth = 1; g.setLineDash([2, 7]);
    for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(0, H * i / 10); g.lineTo(W, H * i / 10); g.stroke(); }
    for (let i = 1; i < 16; i++) { g.beginPath(); g.moveTo(W * i / 16, 0); g.lineTo(W * i / 16, H); g.stroke(); }
    g.setLineDash([]);
  }
  function hubs(ts) {
    HUB.forEach((h, i) => {
      const [x, y] = pt(i), r = (ts / 1400 + i * .37) % 1;
      g.beginPath(); g.arc(x, y, 4 + r * 16, 0, 7); g.strokeStyle = `rgba(244,182,63,${.5 * (1 - r)})`; g.stroke();
      g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fillStyle = '#F4B63F'; g.fill();
      if (W > 760) { g.fillStyle = 'rgba(213,224,245,.7)'; g.font = '12px Figtree,sans-serif'; g.fillText(h[0], x + 9, y + 4); }
    });
  }
  function frame(ts) {
    if (cv.offsetParent) {   // ne dessine que si l'accueil est visible
      if (cv.clientWidth !== W || cv.clientHeight !== H) size();
      g.clearRect(0, 0, W, H); grid();
      planes.forEach(p => {
        if (!still) p.t += p.v;
        const [x, y, dx, dy, cx, cy] = at(p, Math.min(p.t, 1));
        // tracé de la route (arc léger)
        const [x0, y0] = pt(p.a), [x2, y2] = pt(p.b);
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x2, y2);
        g.strokeStyle = 'rgba(244,182,63,.13)'; g.stroke();
        p.trail.push([x, y]); if (p.trail.length > 38) p.trail.shift();
        p.trail.forEach(([tx, ty], k) => { g.fillStyle = `rgba(255,214,120,${k / p.trail.length * .55})`; g.fillRect(tx - 1, ty - 1, 2, 2); });
        jet(x, y, Math.atan2(dy, dx));
        if (p.t >= 1) Object.assign(p, route());
      });
      hubs(ts);
    }
    if (!still) requestAnimationFrame(frame);
  }
  size(); addEventListener('resize', size);
  planes = Array.from({ length: 16 }, () => { const p = route(); p.t = Math.random(); return p; });
  requestAnimationFrame(frame);
  if (still) addEventListener('hashchange', () => requestAnimationFrame(frame));
})();
