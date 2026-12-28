export function projectFilterMarkup(filters, counts, escape) {
  return '<span class="project-filter-indicator" aria-hidden="true"></span>' + filters.map(([id,label]) => {
    const count = counts[id] || 0;
    return `<button type="button" data-filter="${escape(id)}" aria-pressed="${id === 'all'}" aria-label="${escape(label)} ${count}개"><span class="project-filter-label">${escape(label)}</span><span class="project-filter-count" aria-hidden="true">${count}</span></button>`;
  }).join('');
}

export function initProjectFilters(bar, {filters, counts, escape, win = window}) {
  bar.id = 'project-filters';
  bar.classList.add('project-filter-bar');
  bar.innerHTML = projectFilterMarkup(filters,counts,escape);
  const buttons = [...bar.querySelectorAll('[data-filter]')];
  const indicator = bar.querySelector('.project-filter-indicator');
  let frame = 0, ready = false;
  const measure = () => {
    const active = buttons.find(button => button.getAttribute('aria-pressed') === 'true');
    if (!active || !active.offsetWidth) return;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translate3d(${active.offsetLeft}px,0,0)`;
    if (!ready) {
      ready = true;
      win.requestAnimationFrame(() => {bar.dataset.ready = 'true';});
    }
  };
  const queue = () => {
    if (frame) return;
    frame = win.requestAnimationFrame(() => {frame = 0;measure();});
  };
  const observer = win.ResizeObserver ? new win.ResizeObserver(queue) : null;
  observer?.observe(bar);
  win.addEventListener('resize',queue,{passive:true});
  return {
    select(id) {
      buttons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.filter === id)));
      measure();
    },
  };
}
