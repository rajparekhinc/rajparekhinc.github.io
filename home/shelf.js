// Everything on the shelf is loose. Nudge something and it rocks from corner to corner until it settles.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const things = [...document.querySelectorAll('.thing')].map(el => ({ el, angle: 0, speed: 0 }));
  let last = 0, running = false;

  const frame = now => {
    const dt = Math.min(Math.max(now - last, 0) / 1000, 1 / 30);   // the first frame can be stamped before the nudge
    last = now;
    let moving = false;
    for (const t of things) {
      if (!t.angle && !t.speed) continue;
      const wide = t.el.offsetWidth, tall = t.el.offsetHeight;
      const side = Math.sign(t.angle || t.speed);
      // gravity pulls it back onto its flat side; wide things fall back faster
      t.speed -= side * 9 * (wide / Math.hypot(wide, tall)) * dt;
      const next = t.angle + t.speed * dt;
      if (t.angle && Math.sign(next) !== Math.sign(t.angle)) {
        t.angle = 0;
        t.speed *= .62;                                   // it lands, loses some energy, tips the other way
        if (Math.abs(t.speed) < .06) t.speed = 0;
      } else t.angle = next;
      const a = t.angle || t.speed;
      t.el.style.transformOrigin = a > 0 ? '100% 100%' : '0 100%';
      t.el.style.transform = t.angle ? `rotate(${t.angle}rad)` : '';
      moving = moving || t.angle !== 0 || t.speed !== 0;
    }
    running = moving;
    if (moving) requestAnimationFrame(frame);
  };

  const nudge = (t, way) => {
    if (still.matches || t.angle || t.speed) return;
    const lean = t.el.offsetHeight / t.el.offsetWidth;      // tall things tip further
    t.speed = way * (.5 + .17 * lean);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  };

  for (const t of things) {
    t.el.addEventListener('pointerenter', e => {
      const r = t.el.getBoundingClientRect();
      nudge(t, e.clientX < r.left + r.width / 2 ? 1 : -1);  // pushed from the side you came from
    });
  }
  things.forEach((t, i) => setTimeout(nudge, 350 + i * 170, t, i % 2 ? -1 : 1));
}
