export function initDocumentMenus(doc = document,{setTimer=setTimeout,clearTimer=clearTimeout}={}) {
  const menus = [...doc.querySelectorAll('[data-document-menu]')];
  menus.forEach(root => {
    const toggle = root.querySelector('.document-menu-toggle');
    const popup = root.querySelector('.document-download-menu');
    let closeTimer=0;
    const cancelClose=()=>{if(closeTimer)clearTimer(closeTimer);closeTimer=0;};
    const setOpen = open => {
      cancelClose();
      root.dataset.open = String(open);
      toggle.setAttribute('aria-expanded', String(open));
      popup.setAttribute('aria-hidden', String(!open));
      popup.inert = !open;
    };
    setOpen(false);
    root.addEventListener('pointerenter', event => { cancelClose();if (event.pointerType !== 'touch') setOpen(true); });
    root.addEventListener('pointerleave', () => {
      cancelClose();
      if(!root.contains(doc.activeElement))closeTimer=setTimer(()=>setOpen(false),120);
    });
    root.addEventListener('focusin', event => { cancelClose();if (event.target !== toggle) setOpen(true); });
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
