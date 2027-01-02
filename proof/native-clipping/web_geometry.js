// Read-only expression for the review WebView's Web Inspector; no mutation, storage or network.
(() => {
  const root = document.getElementById('root');
  const visible = [...document.querySelectorAll('[data-testid="title-screen"], .kj-safe-screen, .kj-vision-shell')]
    .filter(e => { const r=e.getBoundingClientRect(); const s=getComputedStyle(e); return r.width>0 && r.height>0 && s.display!=='none' && s.visibility!=='hidden'; });
  // No implicit arbitrary selector fallback: multiple matches require manually recording the actual screen.
  const activeScreen = visible.length===1 ? visible[0] : null;
  return JSON.stringify({ innerWidth, innerHeight, documentWidth: document.documentElement.clientWidth,
    visualViewportWidth: visualViewport?.width ?? null, visualViewportHeight: visualViewport?.height ?? null,
    visualViewportScale: visualViewport?.scale ?? null, devicePixelRatio, rootWidth: root?.getBoundingClientRect().width ?? null,
    activeScreenWidth: activeScreen?.getBoundingClientRect().width ?? null, screenCandidateWidths: visible.map(e=>e.getBoundingClientRect().width), landscape: matchMedia('(orientation: landscape)').matches });
})()
