(() => {
  'use strict';
  let context;
  function clickSound() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      context ||= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
      const t = context.currentTime;
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(420, t);
      tone.frequency.exponentialRampToValueAtTime(160, t + 0.055);
      volume.gain.setValueAtTime(0.045, t);
      volume.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      tone.connect(volume).connect(context.destination);
      tone.start(t);
      tone.stop(t + 0.08);
    } catch {  }
  }

  const interactive = (event) => event.target.closest('a[href], button:not(:disabled), summary');
  document.addEventListener('pointerdown', event => {
    const control = interactive(event);
    if (event.isPrimary && event.button === 0 && control) clickSound();
  }, { passive: true });
  document.addEventListener('click', event => {
    const control = interactive(event);
    if (event.detail === 0 && control) clickSound();
  });

  document.querySelectorAll('[data-carousel]').forEach(group => {
    const slides = [...group.querySelectorAll('.slide')];
    const previous = group.querySelector('[data-prev]');
    const next = group.querySelector('[data-next]');
    if (!slides.length || !previous || !next) return;
    let current = 0;
    function show(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === current);
        slide.setAttribute('aria-hidden', String(i !== current));
        slide.inert = i !== current;
      });
    }
    show(0);
    previous.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    group.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
    });
  });

  const search = document.getElementById('wiki-search');
  if (search) {
    const normalize = str => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    search.addEventListener('input', () => {
      const query = normalize(search.value);
      document.querySelectorAll('[data-wiki-item]').forEach(item => {
        item.hidden = !normalize(item.textContent).includes(query);
      });
      document.querySelectorAll('[data-wiki-group]').forEach(group => {
        group.hidden = !group.querySelector('[data-wiki-item]:not([hidden])');
      });
      const empty = document.querySelector('[data-wiki-empty]');
      if (empty) empty.hidden = !!document.querySelector('.wiki-navigation [data-wiki-item]:not([hidden])');
    });
  }
})();
