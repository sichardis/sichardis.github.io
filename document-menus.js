export function initDocumentMenus(doc = document) {
  const menus = [...doc.querySelectorAll('[data-document-menu]')];
  menus.forEach(root => {
    const toggle = root.querySelector('.document-menu-toggle');
    const popup = root.querySelector('.document-download-menu');
    const setOpen = open => {
      root.dataset.open = String(open);
      toggle.setAttribute('aria-expanded', String(open));
      popup.setAttribute('aria-hidden', String(!open));
      popup.inert = !open;
    };
    setOpen(false);
    root.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') setOpen(true); });
    root.addEventListener('pointerleave', () => { if (!root.contains(doc.activeElement)) setOpen(false); });
    root.addEventListener('focusin', event => { if (event.target !== toggle) setOpen(true); });
    root.addEventListener('focusout', event => { if (!root.contains(event.relatedTarget)) setOpen(false); });
    toggle.addEventListener('click', () => setOpen(root.dataset.open !== 'true'));
    root.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || root.dataset.open !== 'true') return;
      event.preventDefault();
      setOpen(false);
      toggle.focus({preventScroll:true});
    });
    doc.addEventListener('pointerdown', event => { if (!root.contains(event.target)) setOpen(false); });
  });
}
