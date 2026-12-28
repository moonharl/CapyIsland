/* Interações compartilhadas. Sem dependências e sem áudio externo. */
(() => {
  'use strict';
  const toggle = document.querySelector('.sound-toggle');
  const key = 'capy-island:sound';
  let sound = true;
  try { sound = localStorage.getItem(key) !== 'off'; } catch {}
  let context;
  function clickSound() {
    if (!sound) return;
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
    } catch { /* O site continua funcionando sem áudio. */ }
  }
  if (toggle) {
    const update = () => {
      toggle.textContent = sound ? 'Som: ligado' : 'Som: desligado';
      toggle.setAttribute('aria-pressed', String(sound));
    };
    update();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      sound = !sound;
      try { localStorage.setItem(key, sound ? 'on' : 'off'); } catch {}
      update();
      if (sound) clickSound();
    });
  }
  // Toca no início do toque, antes de uma eventual navegação.
  const interactive = (event) => event.target.closest('a[href], button:not(:disabled)');
  document.addEventListener('pointerdown', event => {
    const control = interactive(event);
    if (event.isPrimary && event.button === 0 && control && control !== toggle) clickSound();
  }, { passive: true });
  document.addEventListener('click', event => {
    const control = interactive(event);
    if (event.detail === 0 && control && control !== toggle) clickSound();
  });

  // Um único controlador funciona para a galeria inicial e CAPY Oscar.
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
})();
