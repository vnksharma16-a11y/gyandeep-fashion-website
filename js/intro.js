/* Opening: a needle sews "Gyandeep Fashion" in cobalt thread, a rust running stitch
   follows, then the page lifts like a curtain. */
(() => {
  const intro = document.getElementById('intro');
  if (!intro) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sig = document.getElementById('sig');
  const group = sig.querySelector('g');
  const paths = [...group.querySelectorAll('.sigp')];
  const needle = document.getElementById('introNeedleG');
  document.body.classList.add('intro-on');

  // fit the viewBox to the lettering
  const bb = group.getBBox(), pad = 60;
  sig.setAttribute('viewBox', `${bb.x - pad} ${bb.y - pad} ${bb.width + pad * 2} ${bb.height + pad * 2}`);

  // soft shadow copies under the thread
  paths.forEach(p => { const s = p.cloneNode(); s.setAttribute('class', 'sigs'); s.setAttribute('transform', p.getAttribute('transform') + ' translate(14,-22)'); group.insertBefore(s, group.firstChild); p._s = s; });
  const lens = paths.map(p => p.getTotalLength());
  const total = lens.reduce((a, b) => a + b, 0);
  paths.forEach((p, i) => [p, p._s].forEach(el => { el.style.strokeDasharray = lens[i] + ' ' + lens[i]; el.style.strokeDashoffset = lens[i]; }));

  let done = false;
  function finish() {
    if (done) return; done = true;
    paths.forEach(p => [p, p._s].forEach(el => el.style.strokeDashoffset = 0));
    needle.setAttribute('opacity', 0);
    intro.classList.add('ruled');
    setTimeout(() => {
      intro.classList.add('lift');
      document.body.classList.remove('intro-on');
      window.GF && window.GF.startHero && window.GF.startHero();
      setTimeout(() => intro.remove(), 1100);
    }, reduce ? 300 : 1500);
  }
  document.getElementById('skip').addEventListener('click', () => { done ? 0 : (stop = true, finish()); });
  let stop = false;
  if (reduce) { finish(); return; }

  const screenPt = (p, L) => {
    const pt = p.getPointAtLength(L), m = p.getScreenCTM();
    return {x: pt.x * m.a + pt.y * m.c + m.e, y: pt.x * m.b + pt.y * m.d + m.f};
  };
  const DUR = 3600;  // whole name
  const t0 = performance.now() + 350;
  (function step(t) {
    if (stop) return;
    const k = Math.max(0, Math.min(1, (t - t0) / DUR));
    const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // ease in-out
    let rem = e * total, idx = 0;
    paths.forEach((p, i) => {
      const draw = Math.max(0, Math.min(lens[i], rem));
      if (rem > 0) idx = i;
      rem -= lens[i];
      p.style.strokeDashoffset = lens[i] - draw; p._s.style.strokeDashoffset = lens[i] - draw;
    });
    // needle at the tip of the letter being sewn
    let acc = 0; for (let i = 0; i < idx; i++) acc += lens[i];
    const L = Math.max(0.01, Math.min(lens[idx], e * total - acc));
    const a = screenPt(paths[idx], L), b = screenPt(paths[idx], Math.max(0, L - 4));
    let ang = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI;
    if (Math.hypot(a.x - b.x, a.y - b.y) < .2) ang = -30;
    // a tiny bob, like the needle going in and out of the cloth
    const bob = Math.sin(t / 55) * 1.6;
    needle.setAttribute('transform', `translate(${a.x},${a.y + bob}) rotate(${ang}) scale(${innerWidth < 700 ? 1 : 1.5}) translate(41,0)`);
    needle.setAttribute('opacity', k > 0 ? 1 : 0);
    if (k < 1) requestAnimationFrame(step); else finish();
  })(performance.now());
})();
