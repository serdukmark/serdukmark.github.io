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
  const positionKey = 'music.position.v3';
  const audio = new Audio();
  audio.preload = 'none';
  audio.volume = 0.55;
  let enabled = false;
  let index = 0;
  let offset = 0;
  let failures = 0;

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
    const action = enabled
      ? (en ? 'Pause music' : 'Приостановить музыку')
      : (en ? 'Play music' : 'Включить музыку');
    button.toggleAttribute('data-playing', enabled);
    button.setAttribute('aria-label', action);
    button.title = action + ' · ' + tracks[index][en ? 2 : 1];
  }
  function play() {
    if (!enabled || document.hidden) return;
    const id = tracks[index][0];
    const version = id === 'tchaikovsky-pas-de-deux' ? '?v=2' : '';
    const src = '/assets/music/' + id + '.mp3' + version;
    if (audio.getAttribute('src') !== src || audio.error) {
      audio.src = src;
      if (offset) audio.currentTime = offset;
    }
    audio.play().catch(error => {
      // A failed file is handled by the media error event below.
      if (error.name !== 'AbortError' && !audio.error && audio.paused) pause();
    });
    update();
  }
  function pause() {
    enabled = false;
    remember();
    audio.pause();
    update();
  }
  function advance() {
    if (!enabled) return;
    index = (index + 1) % tracks.length;
    offset = 0;
    play();
  }
  audio.addEventListener('playing', () => {
    failures = 0;
    offset = 0;
  });
  audio.addEventListener('ended', advance);
  audio.addEventListener('error', () => {
    if (!enabled) return;
    if (++failures < tracks.length) advance();
    else pause();
  });

  // Only this button can start a listening session.
  button.addEventListener('click', () => {
    if (enabled) return pause();
    enabled = true;
    failures = 0;
    play();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    restore();
    audio.removeAttribute('src');
    update();
  });
  restore();
  button.hidden = false;
  update();
})();
