export function videoTimeLabel(value) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function projectVideoPlayerMarkup(project, escape) {
  const {video} = project;
  if (!video?.src) return '';
  const icon = (name, paths) => `<svg data-video-icon="${name}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  return `<div class="project-video-player" data-project-video>
    <video class="project-video-media" data-video-src="${escape(video.src)}" poster="${escape(video.poster || project.cover || '')}" width="1280" height="720" muted playsinline preload="none" aria-label="${escape(video.title)}"></video>
    <div class="project-video-controls" role="group" aria-label="${escape(video.title)} 재생 설정">
      <button class="project-video-toggle" type="button" data-video-toggle aria-label="소개 영상 재생">${icon('play','<path d="m9 5 11 7-11 7Z"/>')}${icon('pause','<path d="M8 5v14M16 5v14"/>')}</button>
      <input class="project-video-seek" data-video-seek type="range" min="0" max="1000" value="0" step="1" aria-label="영상 재생 위치" aria-valuetext="0:00 / 0:00" disabled>
      <output class="project-video-time" data-video-time>0:00 / 0:00</output>
      <button class="project-video-sound" type="button" data-video-sound aria-pressed="false" aria-label="${video.hasAudio === false ? '원본 영상에 소리가 없습니다' : '영상 소리 켜기'}"${video.hasAudio === false ? ' disabled' : ''}>${icon('sound','<path d="m11 5-6 4H2v6h3l6 4Z"/><path data-video-sound-on d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/><path data-video-sound-off d="m16 9 5 6m0-6-5 6"/>')}<span data-video-sound-label>${video.hasAudio === false ? '소리 없음' : '소리 켜기'}</span></button>
    </div>
    <p class="project-video-error" data-video-error role="status" hidden>영상을 불러오지 못했습니다. <a href="${escape(video.src)}" target="_blank" rel="noopener noreferrer">영상 직접 열기</a></p>
  </div>`;
}

// Load only the visible film. Leaving the section, changing tabs or routing away pauses it.
export function initProjectVideos(root, {window:win=window, document:doc=document}={}) {
  let observer;
  let players = [];
  const reset = () => {
    observer?.disconnect();
    observer = undefined;
    players.forEach(player => player.destroy());
    players = [];
  };
  const refresh = () => {
    reset();
    players = [...root.querySelectorAll('[data-project-video]')].map(panel => {
      const video = panel.querySelector('video');
      const toggle = panel.querySelector('[data-video-toggle]');
      const sound = panel.querySelector('[data-video-sound]');
      const soundLabel = panel.querySelector('[data-video-sound-label]');
      const seek = panel.querySelector('[data-video-seek]');
      const time = panel.querySelector('[data-video-time]');
      const error = panel.querySelector('[data-video-error]');
      const listeners = [];
      let visible = false, userPaused = false, disposed = false, starting = false;
      const on = (target, name, callback) => {
        target.addEventListener(name, callback);
        listeners.push(() => target.removeEventListener(name, callback));
      };
      video.muted = true;
      video.defaultMuted = true;
      const load = () => {
        if (!video.getAttribute('src')) {
          video.src = video.dataset.videoSrc;
          video.load();
        }
      };
      const updatePlayback = () => {
        const playing = !video.paused && !video.ended;
        panel.dataset.playing = String(playing);
        toggle.setAttribute('aria-label', playing ? '소개 영상 일시 정지' : '소개 영상 재생');
      };
      const updateSound = () => {
        panel.dataset.sound = String(!video.muted);
        if (sound.disabled) return;
        soundLabel.textContent = video.muted ? '소리 켜기' : '소리 끄기';
        sound.setAttribute('aria-pressed', String(!video.muted));
        sound.setAttribute('aria-label', `영상 ${soundLabel.textContent}`);
      };
      const updateTime = () => {
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        const position = duration ? Math.min(1000, Math.max(0, video.currentTime / duration * 1000)) : 0;
        seek.disabled = !duration;
        seek.value = String(Math.round(position));
        seek.style.setProperty('--video-progress', `${position / 10}%`);
        const label = `${videoTimeLabel(video.currentTime)} / ${videoTimeLabel(duration)}`;
        time.textContent = label;
        seek.setAttribute('aria-valuetext', label);
      };
      const play = () => {
        if (disposed || starting) return;
        load();
        starting = true;
        Promise.resolve(video.play()).catch(() => {}).finally(() => {
          starting = false;
          if (disposed || !visible || doc.hidden || userPaused) video.pause();
          if (!disposed) updatePlayback();
        });
      };
      const sync = () => {
        if (visible && !doc.hidden && !userPaused && !video.ended) play();
        else video.pause();
      };
      on(toggle, 'click', () => {
        if (!video.paused && !video.ended) { userPaused = true; video.pause(); }
        else {
          userPaused = false;
          visible = true;
          if (video.ended) video.currentTime = 0;
          play();
        }
      });
      on(sound, 'click', () => { video.muted = !video.muted; updateSound(); });
      on(seek, 'input', () => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = Math.max(0, Math.min(1000, Number(seek.value))) / 1000 * video.duration;
          updateTime();
        }
      });
      ['loadedmetadata','durationchange','timeupdate','seeked'].forEach(name => on(video, name, updateTime));
      ['play','pause','ended'].forEach(name => on(video, name, updatePlayback));
      on(video, 'volumechange', updateSound);
      on(video, 'error', () => { error.hidden = false; });
      on(doc, 'visibilitychange', sync);
      updatePlayback(); updateSound(); updateTime();
      return {
        panel,
        setVisible(value) { visible = value; sync(); },
        destroy() {
          disposed = true;
          listeners.forEach(remove => remove());
          video.pause();
          video.removeAttribute('src');
          video.load();
        },
      };
    });
    if (win.IntersectionObserver && players.length) {
      const byPanel = new Map(players.map(player => [player.panel, player]));
      observer = new win.IntersectionObserver(entries => entries.forEach(entry => {
        byPanel.get(entry.target)?.setVisible(entry.isIntersecting && entry.intersectionRatio >= .35);
      }), {threshold:[0,.35]});
      players.forEach(player => observer.observe(player.panel));
    }
  };
  return {refresh, reset};
}
