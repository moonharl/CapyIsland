(() => {
  'use strict';
  const beam = document.querySelector('.special-flashlight');
  if (beam) {
    const move = event => {
      beam.style.setProperty('--pointer-x', event.clientX + 'px');
      beam.style.setProperty('--pointer-y', event.clientY + 'px');
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerdown', move, { passive: true });
  }

  const form = document.querySelector('[data-archive-form]');
  if (form) {
    const files = { '123': 'https://www.google.com', '456': 'https://www.youtube.com', '789': 'https://www.wikipedia.org' };
    form.addEventListener('submit', event => {
      event.preventDefault();
      const value = form.querySelector('input').value.trim();
      if (Object.hasOwn(files, value)) {
        window.open(files[value], '_blank', 'noopener,noreferrer');
        form.querySelector('[data-archive-status]').textContent = 'Acesso concedido.';
      } else {
        form.querySelector('[data-archive-status]').textContent = 'Acesso negado.';
      }
    });
  }

  const countdown = document.querySelector('[data-countdown]');
  if (countdown) {
    const target = Date.parse(countdown.dataset.countdown);
    let interval;
    const update = () => {
      const remaining = Math.floor((target - Date.now()) / 1000);
      if (remaining <= 0) {
        countdown.textContent = 'EXPIRADO';
        if (interval) clearInterval(interval);
        return false;
      }
      countdown.textContent = [Math.floor(remaining/86400), Math.floor(remaining/3600)%24, Math.floor(remaining/60)%60, remaining%60].map(value => String(value).padStart(2,'0')).join(':');
      return true;
    };
    if (update()) interval = setInterval(update, 1000);
  }

  const game = document.querySelector('[data-depth-game]');
  if (game) {
    const sceneImage = game.querySelector('[data-scene]');
    const hotspots = game.querySelector('[data-hotspots]');
    const scenes = {
      inicio: { image: 'https://i.imgur.com/Q7tUlIV.jpeg', points: [[710,330,80,80,'frente']] },
      frente: { image: 'https://i.imgur.com/iFouJGW.jpeg', points: [[120,300,80,80,'curva']] },
      curva: { image: 'https://i.imgur.com/y4TEeEZ.jpeg', points: [[900,250,100,80,'pilares']] },
      pilares: { image: 'https://i.imgur.com/Yym6PJw.jpeg', points: [[760,220,80,80,null],[820,560,120,80,null]] }
    };
    function load(name) {
      const scene = scenes[name];
      if (!scene) return;
      sceneImage.src = scene.image;
      hotspots.replaceChildren();
      scene.points.forEach(([x,y,w,h,target]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'hotspot';
        button.setAttribute('aria-label', 'Investigar');
        Object.assign(button.style, {left: x/12.8+'%', top: y/7.2+'%', width: w/12.8+'%', height: h/7.2+'%'});
        if (target) button.addEventListener('click', () => load(target));
        hotspots.append(button);
      });
    }
    load('inicio');
  }
})();
