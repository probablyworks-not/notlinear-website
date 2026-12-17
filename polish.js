/* notlinear — polish layer behaviour.
 * Scroll reveal, headline word reveal, nav state and read progress.
 * No dependencies: the page already loads GSAP for the Canvas storyboard and
 * does not need a second animation runtime for one-shot entrances.
 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- 1. What reveals, and in what order ------------------------------- */

  const groups = [
    ['.canvas-intro .ci-heading > *', '.canvas-intro .ci-demo'],
    ['.paths .section-head > *', '.paths .pc', '.paths .stage'],
    ['.benefits .section-head > *', '.benefits .ben'],
    ['.close .wrap > *']
  ];

  const marked = [];
  for (const selectors of groups) {
    const members = selectors.flatMap(s => [...document.querySelectorAll(s)]);
    members.forEach((el, i) => {
      el.setAttribute('data-reveal', '');
      el.style.setProperty('--reveal-delay', `${Math.min(i, 6) * 70}ms`);
      marked.push(el);
    });
  }

  if (reduce.matches) {
    marked.forEach(el => el.classList.add('is-in', 'is-done'));
  } else {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        el.classList.add('is-in');
        io.unobserve(el);
        el.addEventListener('transitionend', () => el.classList.add('is-done'), {once: true});
      }
    }, {rootMargin: '0px 0px -12% 0px', threshold: .08});
    marked.forEach(el => io.observe(el));
  }

  /* ---- 2. Headlines arrive a word at a time ----------------------------- */

  const splitHeading = heading => {
    if (heading.dataset.split) return;
    heading.dataset.split = '1';
    const lines = [];
    let line = document.createElement('span');
    line.className = 'rv-line';
    lines.push(line);

    for (const node of [...heading.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        for (const word of node.textContent.split(/(\s+)/)) {
          if (!word) continue;
          if (/^\s+$/.test(word)) { line.append(' '); continue; }
          const span = document.createElement('span');
          span.className = 'rv-word';
          span.textContent = word;
          line.append(span);
        }
      } else if (node.nodeName === 'BR') {
        line = document.createElement('span');
        line.className = 'rv-line';
        lines.push(line);
      } else {
        // Keep rich spans (the notlinear wordmark, inline SVG) whole.
        const span = document.createElement('span');
        span.className = 'rv-word';
        span.append(node);
        line.append(span);
      }
    }

    heading.textContent = '';
    lines.forEach(l => heading.append(l));
    heading.querySelectorAll('.rv-word').forEach((w, i) => {
      w.style.setProperty('--word-delay', `${i * 45}ms`);
    });
  };

  const headings = [...document.querySelectorAll('.hero h1, .paths-h, .benefits .section-head h2, .close h2')];

  if (reduce.matches) {
    headings.forEach(h => h.classList.add('rv-ready'));
  } else {
    headings.forEach(splitHeading);
    const headIO = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('rv-ready');
        headIO.unobserve(entry.target);
      }
    }, {threshold: .25});
    headings.forEach(h => headIO.observe(h));
  }

  /* ---- 3. Nav hairline + read progress ---------------------------------- */

  const nav = document.getElementById('nav');
  if (nav) {
    const bar = document.createElement('div');
    bar.className = 'nav-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);

    let queued = false;
    const update = () => {
      queued = false;
      const y = window.scrollY;
      const span = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = span > 0 ? Math.min(1, y / span) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };
    addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }, {passive: true});
    addEventListener('resize', update, {passive: true});
    update();
  }
  // Canvas owns connector and source-highlight timing in canvas-features.js.
  // Keep illustrative cost figures stable; they are examples, not live billing.

  /* ---- 4. The Canvas demo drifts as you scroll past the first fold ------- */
  /* A small, continuous read of depth — not a loop, not a trigger, just the
     demo settling slightly slower than the page around it while it's on
     screen. Capped tight so it never looks like lag. */

  const demoFigure = document.querySelector('.canvas-intro .ci-demo');
  if (demoFigure && !reduce.matches) {
    // Wait for the entrance (section 1's fade + rise) to finish, so this
    // never fights that transition for the same transform property.
    const start = () => {
      let ticking = false;
      const maxShift = 18;
      const applyParallax = () => {
        ticking = false;
        const r = demoFigure.getBoundingClientRect();
        const mid = r.top + r.height / 2 - innerHeight / 2;
        const shift = Math.max(-maxShift, Math.min(maxShift, mid * -0.04));
        demoFigure.style.transform = `translate3d(0, ${shift}px, 0)`;
      };
      addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(applyParallax);
      }, {passive: true});
      addEventListener('resize', applyParallax, {passive: true});
      applyParallax();
    };
    if (demoFigure.classList.contains('is-done')) start();
    else demoFigure.addEventListener('transitionend', start, {once: true});
  }
})();
