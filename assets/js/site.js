(() => {
  'use strict';
  let context;
  let lastHover = 0;
  const interactive = target => target instanceof Element ? target.closest('a[href], button:not(:disabled), summary, input[type="button"], input[type="submit"]') : null;
  const editable = target => target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]');
  function playInterfaceSound(kind) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!context) {
        if (kind === 'hover') return;
        context = new Audio();
      }
      if (context.state !== 'running') {
        if (kind === 'hover') return;
        context.resume().catch(() => {});
      }
      const t = context.currentTime;
      const hover = kind === 'hover';
      const duration = hover ? .028 : .065;
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const time = i / context.sampleRate;
        const decay = Math.exp(-time * (hover ? 135 : 78));
        samples[i] = (Math.random() * 2 - 1) * decay;
      }
      const noise = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
      noise.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.value = hover ? 2400 : 1250;
      filter.Q.value = .85;
      gain.gain.value = hover ? .045 : .17;
      noise.connect(filter).connect(gain).connect(context.destination);
      noise.start(t);
      if (!hover) {
        const tick = context.createOscillator(), envelope = context.createGain();
        tick.type = 'triangle';
        tick.frequency.setValueAtTime(260, t);
        tick.frequency.exponentialRampToValueAtTime(105, t + .045);
        envelope.gain.setValueAtTime(.065, t);
        envelope.gain.exponentialRampToValueAtTime(.001, t + .055);
        tick.connect(envelope).connect(context.destination);
        tick.start(t); tick.stop(t + .06);
      }
    } catch {}
  }
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const control = interactive(event.target);
    if (!control || control.hasAttribute('data-silent') || (event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) return;
    const now = performance.now();
    if (now - lastHover < 85) return;
    lastHover = now;
    playInterfaceSound('hover');
  }, { passive: true });
  document.addEventListener('pointerdown', event => {
    const control = interactive(event.target);
    if (event.isPrimary && event.button === 0 && control && !control.hasAttribute('data-silent')) playInterfaceSound('click');
  }, { passive: true });
  document.addEventListener('click', event => {
    const control = interactive(event.target);
    if (event.detail === 0 && control && !control.hasAttribute('data-silent')) playInterfaceSound('click');
  });
  document.addEventListener('contextmenu', event => {
    if (!editable(event.target)) event.preventDefault();
  });
  document.addEventListener('dragstart', event => {
    if (event.target instanceof Element && event.target.closest('img, a[href]') && !editable(event.target)) event.preventDefault();
  });
  document.addEventListener('selectstart', event => {
    if (!editable(event.target)) event.preventDefault();
  });
  document.addEventListener('copy', event => {
    if (!editable(event.target)) event.preventDefault();
  });
  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;
    if (key === 'f12' || (modifier && (key === 'u' || key === 's')) ||
        (modifier && (event.shiftKey || event.altKey) && ['i', 'j', 'c'].includes(key))) event.preventDefault();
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
