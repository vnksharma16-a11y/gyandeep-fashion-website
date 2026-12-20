/* Scroll thread: one cobalt thread with a needle at its tip sews down the page,
   running in the margins and crossing in the gaps between sections. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = document.getElementById('threadLayer');
  const thread = document.getElementById('thread');
  const shadow = document.getElementById('threadShadow');
  const needle = document.getElementById('needle');
  const knot = document.getElementById('knot');
  const nav = document.getElementById('nav');
  const sections = [...document.querySelectorAll('[data-sec]')];

  /* cover title: letters rise one by one */
  const title = document.getElementById('title');
  if (title) {
    let i = 0;
    const letter = c => `<span class="ch" style="transition-delay:${(i++) * 55}ms">${c}</span>`;
    title.innerHTML = title.innerHTML.split(/(<br>)/).map(part => part === '<br>' ? part :
      part.split(' ').map(w => `<span style="white-space:nowrap">${(w.match(/&[a-z]+;|./g) || []).map(letter).join('')}</span>`).join(' ')).join('');
  }
  const hs = document.getElementById('heroStitchPath');
  const hsLen = hs ? hs.getTotalLength() : 0;
  if (hs && !reduce) hs.style.clipPath = 'inset(0 100% 0 0)';

  let pathLen = 0, samples = [], lengthsAtSec = [], introDone = reduce, introLen = 0, built = false;
  const docY = el => el.getBoundingClientRect().top + scrollY;

  function anchorPoints() {
    const W = document.documentElement.clientWidth;
    const pts = [];
    const cue = document.querySelector('.scrollcue i').getBoundingClientRect();
    pts.push({x: cue.left + scrollX, y: cue.bottom + scrollY});
    sections.forEach((s, k) => {
      const wrap = s.querySelector('.wrap').getBoundingClientRect();
      const gutter = (W - wrap.width) / 2;
      const left = k % 2 === 0;
      const x = W < 900 ? (left ? 11 : W - 11) : (left ? gutter * 0.5 : W - gutter * 0.5);
      pts.push({x, y: docY(s) + (W < 900 ? 56 : 80)});
    });
    const end = document.querySelector('[data-thread-end]');
    const last = pts[pts.length - 1];
    pts.push({x: last.x, y: docY(end) + 16, end: true});
    return pts;
  }

  function lenForY(y) {
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (samples[m][1] < y) lo = m + 1; else hi = m; }
    return samples[lo][0];
  }

  function build() {
    const H = document.documentElement.scrollHeight;
    const W = document.documentElement.clientWidth;
    svg.setAttribute('height', H);
    svg.style.height = H + 'px';
    const pts = anchorPoints();
    const p0 = pts[0], p1 = pts[1];
    let d = `M${p0.x},${p0.y} C${p0.x},${p0.y + (p1.y - p0.y) * .6} ${p1.x},${p1.y - (p1.y - p0.y) * .5} ${p1.x},${p1.y}`;
    const cross = W < 900 ? 110 : 170;
    for (let k = 2; k < pts.length; k++) {
      const p = pts[k - 1], q = pts[k];
      if (q.end || Math.abs(q.x - p.x) < 2) { d += ` L${q.x},${q.y}`; continue; }
      const yTurn = q.y - cross;
      d += ` L${p.x},${yTurn} C${p.x},${yTurn + cross * .55} ${q.x},${q.y - cross * .55} ${q.x},${q.y}`;
    }
    const e = pts[pts.length - 1];
    knot.setAttribute('cx', e.x); knot.setAttribute('cy', e.y);
    [thread, shadow].forEach(el => el.setAttribute('d', d));
    pathLen = thread.getTotalLength();
    samples = [];
    const N = Math.max(400, Math.round(pathLen / 6));
    for (let s = 0; s <= N; s++) { const L = pathLen * s / N; samples.push([L, thread.getPointAtLength(L).y]); }
    lengthsAtSec = pts.slice(1, -1).map(p => lenForY(p.y));
    introLen = lenForY(p0.y + 40);
    [thread, shadow].forEach(el => { el.style.strokeDasharray = pathLen + ' ' + pathLen; });
    built = true;
    update(true);
  }

  let cur = 0, target = 0, raf = 0;
  function targetLen() {
    if (reduce) return pathLen;
    if (!introDone) return 0;
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) return pathLen;
    return Math.max(introLen, lenForY(scrollY + innerHeight * 0.62));
  }

  function draw(L) {
    const off = pathLen - L;
    thread.style.strokeDashoffset = off;
    shadow.style.strokeDashoffset = off;
    if (reduce) { needle.setAttribute('opacity', 0); knot.setAttribute('opacity', 1); return; }
    const p = thread.getPointAtLength(L);
    const p2 = thread.getPointAtLength(Math.max(0, L - 3));
    const ang = Math.atan2(p.y - p2.y, p.x - p2.x) * 180 / Math.PI;
    needle.setAttribute('transform', `translate(${p.x},${p.y}) rotate(${ang}) translate(41,0)`);
    needle.setAttribute('opacity', L > 1 && L < pathLen - 1 ? 1 : 0);
    knot.setAttribute('opacity', L >= pathLen - 1 ? 1 : 0);
    lengthsAtSec.forEach((ls, k) => { if (L >= ls - 4) sections[k].classList.add('sewn'); });
  }

  function update(force) {
    if (!built) return;
    target = targetLen();
    if (force && reduce) { cur = target; draw(cur); sections.forEach(s => s.classList.add('sewn')); return; }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    raf = 0;
    const diff = target - cur;
    cur += Math.abs(diff) < .5 ? diff : diff * 0.12;
    draw(cur);
    if (Math.abs(target - cur) > .5) raf = requestAnimationFrame(tick);
  }

  /* cover: title letters appear, needle sews the underline, then the thread drops from the cue */
  function heroIntro() {
    if (title) title.classList.add('go');
    if (reduce || !hs) { introDone = true; update(); return; }
    setTimeout(() => {
      const t0 = performance.now(), dur = 1300;
      (function step(t) {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        hs.style.clipPath = `inset(0 ${100 - e * 100}% 0 0)`;
        const pt = hs.getPointAtLength(hsLen * e);
        const r = hs.ownerSVGElement.getBoundingClientRect();
        const x = r.left + scrollX + pt.x * r.width / 420, y = r.top + scrollY + pt.y * r.height / 14;
        needle.setAttribute('transform', `translate(${x},${y}) rotate(-4) translate(41,0)`);
        needle.setAttribute('opacity', 1);
        if (k < 1) requestAnimationFrame(step);
        else { needle.setAttribute('opacity', 0); setTimeout(() => { introDone = true; update(); }, 450); }
      })(t0);
    }, title ? 1150 : 200);
  }

  addEventListener('scroll', () => { nav.classList.toggle('solid', scrollY > 30); update(); }, {passive: true});
  let rt;
  const rebuild = () => { clearTimeout(rt); rt = setTimeout(build, 120); };
  addEventListener('resize', rebuild);
  new ResizeObserver(rebuild).observe(document.body);

  const sewObserver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('sewn'); }), {rootMargin: '0px 0px -45% 0px'});
  sections.forEach(s => sewObserver.observe(s));

  /* the opening intro (if any) calls GF.startHero when it lifts */
  window.GF = window.GF || {};
  const ready = (document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
  window.GF.startHero = () => ready.then(heroIntro);
  if (!document.getElementById('intro')) window.GF.startHero();

  /* lightbox for gallery tiles */
  const box = document.getElementById('lightbox');
  if (box) {
    const img = box.querySelector('img'), cap = box.querySelector('p');
    document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
      const i = b.querySelector('img'); img.src = i.src; img.alt = i.alt; cap.textContent = b.dataset.zoom; box.showModal();
    }));
    box.querySelector('.lb-close').addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
  }
})();
