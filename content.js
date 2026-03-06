(() => {
  function isRepoPage() {
    const parts = window.location.pathname.split('/').filter(Boolean);
    const excluded = ['settings', 'marketplace', 'explore', 'topics', 'login', 'signup', 'orgs'];
    return parts.length >= 2 && !excluded.includes(parts[0]);
  }

  function getRepoPath() {
    const parts = window.location.pathname.split('/').filter(Boolean);
    if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
    return null;
  }

  function injectButton() {
    if (document.getElementById('gitdiagram-btn')) return;

    const repoPath = getRepoPath();
    if (!repoPath) return;

    // From the actual GitHub HTML:
    // <ul class="pagehead-actions flex-shrink-0 d-none d-md-inline" style="padding: 2px 0;">
    // It lives inside #repository-details-container which is turbo-replaced on load
    const actionBar = document.querySelector('#repository-details-container ul.pagehead-actions');

    if (!actionBar) return;

    const gitdiagramUrl = `https://gitdiagram.com/${repoPath}`;

    const li = document.createElement('li');
    li.id = 'gitdiagram-li';

    const btn = document.createElement('a');
    btn.id = 'gitdiagram-btn';
    btn.href = gitdiagramUrl;
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
    btn.className = 'btn-sm btn gitdiagram-btn';
    btn.title = 'Open in GitDiagram';

    btn.innerHTML = `
      <svg viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg"
           width="16" height="16" class="gitdiagram-icon mr-1" aria-hidden="true">
        <rect x="1" y="1" width="4" height="3" rx="0.5"/>
        <rect x="6" y="1" width="4" height="3" rx="0.5"/>
        <rect x="11" y="1" width="4" height="3" rx="0.5"/>
        <rect x="3" y="7" width="4" height="3" rx="0.5"/>
        <rect x="9" y="7" width="4" height="3" rx="0.5"/>
        <rect x="6" y="12" width="4" height="3" rx="0.5"/>
        <line x1="3" y1="4" x2="3" y2="5.5" stroke="currentColor" stroke-width="0.9"/>
        <line x1="8" y1="4" x2="8" y2="5.5" stroke="currentColor" stroke-width="0.9"/>
        <line x1="13" y1="4" x2="13" y2="5.5" stroke="currentColor" stroke-width="0.9"/>
        <line x1="3" y1="5.5" x2="13" y2="5.5" stroke="currentColor" stroke-width="0.9"/>
        <line x1="5" y1="10" x2="8" y2="11.5" stroke="currentColor" stroke-width="0.9"/>
        <line x1="11" y1="10" x2="8" y2="11.5" stroke="currentColor" stroke-width="0.9"/>
      </svg>
      GitDiagram
    `;

    li.appendChild(btn);

    // Insert as first child (same position as GitIngest does)
    actionBar.insertBefore(li, actionBar.firstChild);
  }

  function tryInject() {
    if (!isRepoPage()) return;
    injectButton();
  }

  // --- Strategy 1: Run immediately (catches cached/fast pages) ---
  tryInject();

  // --- Strategy 2: turbo:load fires after Turbo navigation completes ---
  document.addEventListener('turbo:load', () => {
    document.getElementById('gitdiagram-li')?.remove();
    tryInject();
  });

  // --- Strategy 3: turbo:render fires when Turbo replaces DOM content ---
  document.addEventListener('turbo:render', tryInject);

  // --- Strategy 4: MutationObserver on #repository-details-container ---
  // This is the container GitHub replaces via data-turbo-replace after page load
  function observeContainer(container) {
    const observer = new MutationObserver(() => {
      if (!document.getElementById('gitdiagram-btn')) {
        tryInject();
      }
    });
    observer.observe(container, { childList: true, subtree: true });
  }

  const existingContainer = document.getElementById('repository-details-container');
  if (existingContainer) {
    observeContainer(existingContainer);
  } else {
    // Container not in DOM yet — wait for it
    const bodyObserver = new MutationObserver(() => {
      const c = document.getElementById('repository-details-container');
      if (c) {
        bodyObserver.disconnect();
        observeContainer(c);
        tryInject();
      }
    });
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }
})();