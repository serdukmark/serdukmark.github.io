(() => {
  'use strict';
  const button = document.querySelector('.music-toggle');
  if (!button) return;

  // Edition, transcription and instrument credits are in /assets/music/credits.txt.
  const tracks = [
    ["tchaikovsky-pas-de-deux", "Чайковский — «Щелкунчик». Па-де-де, Andante maestoso", "Tchaikovsky — The Nutcracker. Pas de deux, Andante maestoso"],
    ["rachmaninoff-prelude", "Рахманинов — Прелюдия до-диез минор, соч. 3 № 2", "Rachmaninoff — Prelude in C-sharp minor, Op. 3 No. 2"],
    ["tchaikovsky-february", "Чайковский — Февраль. Масленица", "Tchaikovsky — February. Carnival"],
    ["rimsky-korsakov-impromptu", "Римский-Корсаков — Экспромт, соч. 11 № 1", "Rimsky-Korsakov — Impromptu, Op. 11 No. 1"],
    ["grieg-mountain-king", "Григ — В пещере горного короля", "Grieg — In the Hall of the Mountain King"],
    ["tchaikovsky-january", "Чайковский — Январь. У камелька", "Tchaikovsky — January. At the Fireside"],
    ["beethoven-pathetique-i", "Бетховен — Патетическая соната, I. Grave – Allegro", "Beethoven — Pathétique Sonata, I. Grave – Allegro"],
    ["scriabin-prelude", "Скрябин — Прелюдия, соч. 16 № 1", "Scriabin — Prelude, Op. 16 No. 1"],
    ["tchaikovsky-august", "Чайковский — Август. Жатва", "Tchaikovsky — August. The Harvest"],
    ["beethoven-pathetique-ii", "Бетховен — Патетическая соната, II. Adagio cantabile", "Beethoven — Pathétique Sonata, II. Adagio cantabile"],
    ["mussorgsky-night", "Мусоргский — Ночь на Лысой горе", "Mussorgsky — Night on Bald Mountain"],
  ];
  const en = document.documentElement.lang === 'en';
  const mutedKey = 'music.muted';
  const positionKey = 'music.position.v2';
  const audio = new Audio();
  audio.preload = 'none';
  audio.volume = 0.55;
  let enabled = true;
  let index = 0;
  let offset = 0;
  let failures = 0;
  let waitingForGesture = false;

  try { enabled = localStorage.getItem(mutedKey) !== '1'; } catch {}
  function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(positionKey));
      const found = tracks.findIndex(([id]) => id === saved?.id);
      if (found >= 0 && Number.isFinite(saved.time) && saved.time >= 0) {
        index = found;
        offset = saved.time;
      }
    } catch {}
  }
  function remember() {
    if (!audio.src || audio.error) return;
    try {
      const time = audio.currentTime || offset;
      sessionStorage.setItem(positionKey, JSON.stringify({ id: tracks[index][0], time }));
    } catch {}
  }
  function update() {
    const playing = !audio.paused && !audio.ended && !audio.error;
    const action = playing
      ? (en ? 'Turn music off' : 'Выключить музыку')
      : (en ? 'Play music' : 'Включить музыку');
    button.toggleAttribute('data-playing', playing);
    button.setAttribute('aria-label', action);
    button.title = action + ' · ' + tracks[index][en ? 2 : 1];
  }
  function play() {
    if (!enabled || document.hidden) return;
    waitingForGesture = false;
    const src = '/assets/music/' + tracks[index][0] + '.mp3';
    if (audio.getAttribute('src') !== src || audio.error) {
      audio.src = src;
      if (offset) audio.currentTime = offset;
    }
    audio.play().catch(error => {
      if (error.name === 'NotAllowedError') waitingForGesture = enabled;
      update();
    });
    update();
  }
  function advance() {
    index = (index + 1) % tracks.length;
    offset = 0;
    play();
  }
  audio.addEventListener('playing', () => {
    failures = 0;
    offset = 0;
    update();
  });
  audio.addEventListener('pause', update);
  audio.addEventListener('ended', advance);
  audio.addEventListener('error', () => {
    if (enabled && ++failures < tracks.length) advance();
    else update();
  });

  function setEnabled(value) {
    enabled = value;
    waitingForGesture = false;
    if (enabled) {
      failures = 0;
      play();
    } else {
      remember();
      audio.pause();
      update();
    }
  }
  button.addEventListener('click', () => {
    setEnabled(audio.paused || !!audio.error);
    try { localStorage.setItem(mutedKey, enabled ? '0' : '1'); } catch {}
  });
  window.addEventListener('storage', event => {
    if (event.key === mutedKey) setEnabled(event.newValue !== '1');
  });
  function unlock(event) {
    if (!waitingForGesture || button.contains(event.target) || event.defaultPrevented) return;
    if (event.type === 'keydown' && (event.repeat || event.metaKey || event.ctrlKey || event.altKey)) return;
    play();
  }
  document.addEventListener('click', unlock);
  document.addEventListener('keydown', unlock);
  function suspend() {
    remember();
    audio.pause();
  }
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : play());
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    restore();
    audio.removeAttribute('src');
    play();
    update();
  });
  restore();
  button.hidden = false;
  update();
  play();
})();
