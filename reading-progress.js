// Native scroll timelines avoid JavaScript work on each scroll in current browsers.
export function initReadingProgress(bar, {window:win=window, document:doc=document}={}) {
  if (!bar) return {setActive() {}};
  const fill = bar.querySelector('span');
  if (win.CSS?.supports('animation-timeline', 'scroll(root block)')) {
    return {setActive(active) {bar.hidden = !active;}};
  }

  let active = false, frame = 0, maximum = 0;
  const paint = () => {
    frame = 0;
    if (!active) return;
    const progress = maximum > 0 ? Math.min(1, Math.max(0, win.scrollY / maximum)) : 0;
    fill.style.transform = `scaleX(${progress})`;
  };
  const queue = () => {if (active && !frame) frame = win.requestAnimationFrame(paint);};
  const measure = () => {
    if (!active) return;
    maximum = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
    queue();
  };
  const observer = win.ResizeObserver ? new win.ResizeObserver(measure) : null;
  win.addEventListener('scroll', queue, {passive:true});
  win.addEventListener('resize', measure, {passive:true});
  return {setActive(value) {
    active = Boolean(value);
    bar.hidden = !active;
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
    observer?.disconnect();
    fill.style.transform = 'scaleX(0)';
    if (active) {observer?.observe(doc.body); measure();}
  }};
}
