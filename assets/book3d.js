// Gentle parallax for the open book + flat-mode button.
// Does not change the site DOM/layout; only adjusts tilt CSS variables.
(() => {
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  // Default: flat (original design). A stored choice wins on later visits.
  let flat = true;
  try {
    const saved = localStorage.getItem('hfba-book3d');
    if (saved) flat = saved === 'flat';
  } catch {}

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'book-toggle';
  button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 17 6v8l-7 3.5L3 14V6l7-3.5Z"/><path d="M3 6l7 3.5L17 6M10 9.5v8"/></svg><span class="visually-hidden">3D book effect</span>';
  const sync = () => {
    document.body.classList.toggle('book-flat', flat);
    button.setAttribute('aria-pressed', String(!flat));
    button.setAttribute('aria-label', flat ? 'Turn on 3D book effect' : 'Turn off 3D book effect');
    button.title = flat ? '3D book: Off' : '3D book: On';
  };
  button.addEventListener('click', () => {
    flat = !flat;
    try { localStorage.setItem('hfba-book3d', flat ? 'flat' : '3d'); } catch {}
    sync();
  });
  document.body.append(button);
  sync();

  if (reducedMotion || !finePointer) return;
  let targetX = 0, targetY = 0, currentX = 0, currentY = 0, raf = 0;
  // Pause parallax while the original theme wave runs, so the View
  // Transition capture stays stable and the shoreline looks untouched.
  let suspended = false;
  const suspend = () => {
    suspended = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    setTimeout(() => { suspended = false; }, 1400);
  };
  const themeToggle = document.querySelector('.theme-toggle');
  themeToggle?.addEventListener('pointerdown', suspend, true);
  themeToggle?.addEventListener('click', suspend, true);
  new MutationObserver(() => { if (!root.dataset.themeWave) suspended = false; })
    .observe(root, { attributes: true, attributeFilter: ['data-theme-wave'] });
  const apply = () => {
    if (suspended || root.dataset.themeWave) { raf = 0; return; }
    currentX += (targetX - currentX) * 0.06;
    currentY += (targetY - currentY) * 0.06;
    root.style.setProperty('--book-ry', `${(currentX * 0.9).toFixed(3)}deg`);
    root.style.setProperty('--book-rx', `${(0.5 + currentY * 0.6).toFixed(3)}deg`);
    root.style.setProperty('--hinge', `${(1.4 + Math.abs(currentX) * 0.4).toFixed(3)}deg`);
    if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
      raf = requestAnimationFrame(apply);
    } else {
      raf = 0;
    }
  };
  addEventListener('pointermove', (event) => {
    if (flat || suspended || root.dataset.themeWave) return;
    targetX = (event.clientX / innerWidth - 0.5) * 2;
    targetY = (event.clientY / innerHeight - 0.5) * 2;
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
})();
