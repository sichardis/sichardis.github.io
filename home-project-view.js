// The repeated copies remain clickable, but appear only once in keyboard/SR order.
export function projectRowMarkup(entries) {
  const copies = entries.length === 2 ? 4 : entries.length > 2 ? 3 : 1;
  const original = entries.join('');
  const duplicate = entries.map(html => html.replace('<article ', '<article data-home-clone aria-hidden="true" ').replace('<a ', '<a tabindex="-1" ')).join('');
  return original + duplicate.repeat(copies - 1);
}

export function initProjectRow(viewport, track, {home, win = window, doc = document}) {
  const motion = win.matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)');
  let enabled = false, visible = !win.IntersectionObserver, hovered = false, focused = false;
  let count = 0, cycle = 0, frame = 0, previous = null, position = 0;
  const canRun = () => enabled && count > 1 && cycle > 0 && visible && !hovered && !focused && !home.hidden && !doc.hidden && !motion.matches;
  const stop = () => {
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;previous = null;
  };
  const tick = time => {
    if (!canRun()) {stop();return;}
    const elapsed = previous === null ? 0 : Math.min(50,time-previous);
    previous = time;
    position = (position + elapsed * .042) % cycle;
    viewport.scrollLeft = position;
    frame = win.requestAnimationFrame(tick);
  };
  const start = () => {
    if (!frame && canRun()) {
      position=viewport.scrollLeft % cycle;
      frame = win.requestAnimationFrame(tick);
    }
  };
  const sync = () => {if (canRun()) start();else stop();};
  const measure = () => {
    const first = track.children[0], repeat = track.children[count];
    cycle = first && repeat ? repeat.offsetLeft-first.offsetLeft : 0;
    sync();
  };
  const observer = win.IntersectionObserver ? new win.IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;sync();
  },{threshold:.01}) : null;
  observer?.observe(viewport);
  const resize = win.ResizeObserver ? new win.ResizeObserver(measure) : null;
  resize?.observe(viewport);resize?.observe(track);
  viewport.addEventListener('pointerenter',()=>{hovered=true;stop();});
  viewport.addEventListener('pointerleave',()=>{hovered=false;start();});
  viewport.addEventListener('focusin',()=>{focused=true;stop();});
  viewport.addEventListener('focusout',event=>{if (!viewport.contains(event.relatedTarget)) {focused=false;start();}});
  win.addEventListener('resize',measure,{passive:true});
  win.addEventListener('hashchange',stop);
  doc.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  return {
    refresh(options) {
      stop();enabled=options.row;count=options.count;
      viewport.scrollLeft=0;measure();
    },
  };
}
