const root = document.documentElement;
const themeToggle = document.querySelector('.theme-toggle');
const isDark = () => root.dataset.theme === 'dark';
const showTheme = () => themeToggle.setAttribute('aria-pressed', String(isDark()));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let themeTransition;

function setTheme(theme) {
  root.dataset.theme = theme;
  showTheme();
  try { localStorage.setItem('hfba-theme', theme); } catch {}
}

themeToggle.addEventListener('click', async () => {
  if (themeTransition) {
    themeTransition.skipTransition();
    await themeTransition.updateCallbackDone;
    setTheme(isDark() ? 'light' : 'dark');
    return;
  }

  const theme = isDark() ? 'light' : 'dark';
  if (!document.startViewTransition || reducedMotion.matches || !CSS.supports('mask-position', '0% 0%')) {
    setTheme(theme);
    return;
  }

  themeTransition = document.startViewTransition(() => {
    root.dataset.themeWave = theme;
    setTheme(theme);
  });
  themeTransition.ready.catch(() => {});
  themeTransition.finished.then(() => {
    delete root.dataset.themeWave;
    themeTransition = undefined;
  });
});
showTheme();
themeToggle.hidden = false;

for (const image of document.querySelectorAll('.article-cover')) {
  const fallback = () => { image.hidden = true; };
  image.addEventListener('error', fallback, { once: true });
  if (image.complete && !image.naturalWidth) fallback();
}

for (const archive of document.querySelectorAll('[data-archive]')) {
  const list = archive.querySelector('[data-rows]');
  const rows = Array.from(list.children);
  const limit = Number(archive.dataset.archive);
  const tools = archive.querySelector('[data-search-tools]');
  const query = tools?.querySelector('input');
  const count = tools?.querySelector('[data-count]');
  const pagination = archive.querySelector('[data-pagination]');
  const empty = archive.querySelector('[data-no-match]');
  if (tools) tools.hidden = false;

  function show(page = 1, focus = false) {
    const words = (query?.value || '').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches = rows.filter(row => words.every(word => (row.dataset.search || '').toLocaleLowerCase().includes(word)));
    const pages = Math.ceil(matches.length / limit);
    const start = (page - 1) * limit;
    const end = Math.min(start + limit, matches.length);
    const visible = new Set(matches.slice(start, end));
    for (const row of rows) row.hidden = !visible.has(row);
    empty.hidden = matches.length > 0;
    list.hidden = !empty.hidden;
    if (count) count.textContent = words.length ? `${matches.length} ${matches.length === 1 ? 'result' : 'results'}` : '';
    pagination.hidden = pages <= 1;
    pagination.replaceChildren();
    if (pages > 1) {
      const add = (n, label, text) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-controls', list.id);
        button.disabled = n < 1 || n > pages;
        if (n === page && text === String(n)) button.setAttribute('aria-current', 'page');
        button.addEventListener('click', () => show(n, true));
        pagination.append(button);
      };
      add(page - 1, 'Previous page', '‹');
      const numbers = Array.from(new Set([1, page - 1, page, page + 1, pages])).filter(n => n > 0 && n <= pages).sort((a, b) => a - b);
      let last = 0;
      for (const n of numbers) {
        if (n - last > 1) {
          const gap = document.createElement('span');
          gap.textContent = '…';
          gap.setAttribute('aria-hidden', 'true');
          pagination.append(gap);
        }
        add(n, `Page ${n}`, String(n));
        last = n;
      }
      add(page + 1, 'Next page', '›');
    }
    if (focus) matches[start]?.querySelector('a')?.focus();
  }
  query?.addEventListener('input', () => show());
  show();
}

const dialog = document.querySelector('.project-dialog');
if (dialog && typeof dialog.showModal === 'function') {
  const body = dialog.querySelector('[data-project-body]');
  const title = dialog.querySelector('h2');
  let request;
  let opener;
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    request?.abort();
    body.replaceChildren();
    opener?.focus();
  });
  for (const link of document.querySelectorAll('a[data-project]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', async event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      title.textContent = link.querySelector('.row-title').textContent;
      const status = document.createElement('p');
      status.setAttribute('role', 'status');
      status.textContent = 'Loading project details…';
      body.replaceChildren(status);
      body.scrollTop = 0;
      opener = link;
      dialog.showModal();
      const controller = new AbortController();
      request = controller;
      try {
        // Read only pages generated by this Hugo site; the original link still works without JavaScript.
        const response = await fetch(link.href, { signal: controller.signal, mode: 'same-origin' });
        if (!response.ok) throw new Error('Project page unavailable');
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const content = doc.querySelector('[data-project-content]');
        if (!content) throw new Error('Project content missing');
        if (controller.signal.aborted || !dialog.open) return;
        for (const heading of content.querySelectorAll('h2, h3, h4, h5')) {
          const subheading = doc.createElement(`h${Number(heading.tagName[1]) + 1}`);
          subheading.id = heading.id;
          subheading.append(...heading.childNodes);
          heading.replaceWith(subheading);
        }
        body.replaceChildren(content);
        body.scrollTop = 0;
      } catch (error) {
        if (controller.signal.aborted || !dialog.open) return;
        status.textContent = 'Could not load project details. ';
        const fallback = document.createElement('a');
        fallback.href = link.href;
        fallback.textContent = 'Open project page';
        status.append(fallback);
      }
    });
  }
}
