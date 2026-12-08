// Descriptions draw on the confirmed résumé, project records and existing photos.
// Activities without a supplied photo deliberately have no substitute image.
export const profileRecords = {
  'award-dalant': {
    image:'./assets/optimized/moments/chak-dalant-award.webp',
    alt:'2026 달란트 창업경진대회 장려상 수상 기념사진',
    description:'선행 캠페인 서비스 ‘착!’으로 장려상을 수상했습니다. 서비스 기획을 총괄하고 화면설계서와 발표자료를 작성하며 아이디어를 구체화했습니다.',
    skills:['서비스 기획','화면 설계','발표자료 구성'], project:'chak',
  },
  'award-exhibition': {
    image:'./assets/optimized/moments/chak-exhibition.webp',
    alt:'서비스 소개와 체험 화면을 배치한 착! 졸업전시 부스',
    description:'졸업 프로젝트 ‘착!’이 학과 우수작으로 선정되었습니다. 팀원들과 서비스 소개와 체험 화면, 안내물을 전시 부스에 담았습니다.',
    skills:['기획 의도 전달','체험 흐름 구성','팀 협업'], project:'chak',
  },
  'award-bridge': {
    image:'./assets/optimized/bridge-team-3.webp',
    alt:'브릿지 팀이 받은 커뮤니케이션디자인 국제어워드 특별상 상장',
    description:'시니어 커리어 브랜딩 서비스 ‘브릿지’로 특별상을 수상했습니다. 사용자 조사부터 서비스 구조와 이용 흐름까지 팀원들과 함께 정리했습니다.',
    skills:['사용자 조사','서비스 구조 설계','기획 내용 전달'], project:'bridge',
  },
  'activity-admissions': {
    description:'계원예술대학교 디지털미디어디자인과 수시 2차 면접에 스태프로 참여했습니다.',
    skills:['행사 운영 지원','현장 협업'],
  },
  'activity-chak': {
    image:'./assets/optimized/chak-team-1.webp',
    alt:'화이트보드에 화면을 그리며 논의하는 착! 팀',
    description:'서비스 기획을 총괄하고 화면설계서와 발표자료를 작성했습니다. 팀 역할과 일정을 조율하며, 아이디어 제안과 사용성 검증은 팀원들과 함께 진행했습니다.',
    skills:['기획 총괄','팀 역할·일정 조율','사용성 검증'], project:'chak',
  },
  'activity-exhibition': {
    image:'./assets/optimized/moments/exhibition-vinyl-team.webp',
    alt:'졸업전시 준비 중 시트지 부착 작업을 함께하는 전시팀',
    description:'졸업준비위원회 전시팀에서 전시 배치와 준비·운영을 지원했습니다. 시트지 부착 작업을 함께하며 전시 공간을 완성해 갔습니다.',
    skills:['공간 배치','작업 분담','현장 협업'],
  },
  'activity-esg': {
    description:'환경 실천 카드뉴스를 기획·제작하고, 환경실천·의왕로컬팀의 운영을 맡았습니다.',
    skills:['콘텐츠 기획','카드뉴스 제작','팀 운영'],
  },
  'activity-club': {
    description:'기획동아리 카드뉴스팀의 팀장으로 주제와 구성을 기획하고 제작 과정을 조율했습니다.',
    skills:['주제 선정','콘텐츠 구성','제작 과정 조율'],
  },
  'activity-mentoring': {
    description:'신입생 학과 생활 멘토링에 멘토로 참여했습니다.',
    skills:['상대방의 관점에서 설명하기','소통'],
  },
  'activity-ot': {
    image:'./assets/optimized/moments/freshman-orientation.webp',
    alt:'신입생 OT 스태프로 무대에서 프로그램을 안내하는 모습',
    description:'신입생 OT 스태프로 참여해 무대에서 프로그램을 안내했습니다. 처음 듣는 사람의 입장에서 전달할 내용을 정리하는 경험이었습니다.',
    skills:['프로그램 안내','상황에 맞는 전달','행사 운영 지원'],
  },
  'activity-festival': {
    description:'계원예술대학교 축제에서 학과 부스 스태프로 참여했습니다.',
    skills:['부스 운영 지원','팀 협업'],
  },
};

export function createProfileRecordController(root, toggle, panel, doc = document, onOpen = () => {}) {
  let pinned = false, dismissed = false;
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = open => {
    if (open) onOpen();
    root.dataset.recordOpen = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
    panel.inert = !open;
  };
  const close = () => { pinned = false; setOpen(false); };
  setOpen(false);
  toggle.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch' && !dismissed) setOpen(true);
  });
  root.addEventListener('pointerleave', () => {
    dismissed = false;
    if (!pinned && !root.contains(doc.activeElement)) setOpen(false);
  });
  toggle.addEventListener('focus', () => { if (!dismissed) setOpen(true); });
  root.addEventListener('focusout', event => {
    if (!root.contains(event.relatedTarget)) { dismissed = false; if (!pinned) setOpen(false); }
  });
  toggle.addEventListener('click', () => {
    if (pinned && isOpen()) { dismissed = true; close(); }
    else { dismissed = false; pinned = true; setOpen(true); }
  });
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOpen()) return;
    event.preventDefault();
    dismissed = true;
    close();
    toggle.focus({preventScroll:true});
  });
  return {close, contains:target => root.contains(target)};
}

export function initProfileRecords(doc = document, win = window) {
  const controllers = [];
  const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  doc.querySelectorAll('[data-profile-record]').forEach(root => {
    const id = root.dataset.profileRecord, record = profileRecords[id];
    const dd = root.querySelector('dd');
    if (!record || !dd || root.querySelector('.profile-record-toggle')) return;
    const title = [...dd.childNodes].filter(node => node.nodeName !== 'SMALL')
      .map(node => node.textContent.trim()).filter(Boolean).join(' ');
    const summary = doc.createElement('div'); summary.className = 'profile-record-summary';
    const copy = doc.createElement('div'); copy.className = 'profile-record-title';
    while (dd.firstChild) copy.append(dd.firstChild);
    const toggle = doc.createElement('button');
    toggle.type = 'button'; toggle.className = 'profile-record-toggle';
    toggle.setAttribute('aria-label', `${title} 상세 내용`);
    toggle.setAttribute('aria-controls', `profile-record-${id}`);
    toggle.innerHTML = '<span aria-hidden="true"></span>';
    summary.append(copy, toggle);
    const panel = doc.createElement('div');
    panel.id = `profile-record-${id}`; panel.className = 'profile-record-panel';
    panel.setAttribute('role','region'); panel.setAttribute('aria-label',`${title} 상세 내용`);
    panel.innerHTML = `<div class="profile-record-clip"><div class="profile-record-card">${record.image ? `<img src="${escape(record.image)}" alt="${escape(record.alt)}" width="900" height="600" loading="lazy" decoding="async">` : ''}<div class="profile-record-copy"><p>${escape(record.description)}</p><h4>여기에서 엮은 매듭</h4><ul>${record.skills.map(skill=>`<li>${escape(skill)}</li>`).join('')}</ul>${record.project ? `<a href="#/project/${escape(record.project)}">프로젝트 풀어보기 <span aria-hidden="true">↗</span></a>` : ''}</div></div></div>`;
    dd.append(summary, panel);
    const controller = createProfileRecordController(root,toggle,panel,doc,() => {
      controllers.forEach(other => { if (other !== controller) other.close(); });
    });
    controllers.push(controller);
  });
  const closeAll = () => controllers.forEach(controller => controller.close());
  doc.addEventListener('pointerdown', event => controllers.forEach(controller => {
    if (!controller.contains(event.target)) controller.close();
  }));
  win.addEventListener('hashchange', closeAll);
  return {closeAll};
}
