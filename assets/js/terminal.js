(() => {
  const root = document.querySelector('[data-terminal]');
  if (!root) return;
  const power = root.querySelector('[data-power]');
  const intro = root.querySelector('[data-intro]');
  const hud = root.querySelector('.terminal-hud');
  const consoleView = root.querySelector('[data-console]');
  const output = root.querySelector('[data-output]');
  const form = root.querySelector('[data-terminal-form]');
  const input = form.querySelector('input');
  let started = false;
  let busy = false;
  let password = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function print(message) {
    busy = true;
    input.disabled = true;
    if (reduced) output.textContent += message;
    else for (const char of message) {
      output.textContent += char;
      output.scrollTop = output.scrollHeight;
      await sleep(15);
    }
    output.scrollTop = output.scrollHeight;
    busy = false;
    input.disabled = false;
    if (matchMedia('(pointer: fine)').matches) input.focus();
  }
  async function start() {
    if (started) return;
    started = true;
    power.hidden = true;
    const audio = new Audio(root.dataset.audio);
    audio.volume = .9;
    audio.play().catch(() => {});
    intro.hidden = false;
    await sleep(reduced ? 10 : 4000);
    intro.hidden = true;
    hud.hidden = false;
    consoleView.hidden = false;
    await print('Inicializando sistema...\nCarregando módulos...\nVerificando integridade...\n\nAcesso concedido.\n\nDigite "help" para começar.\n\n');
  }
  power.addEventListener('click', start);
  document.addEventListener('keydown', event => {
    if (!started && event.key === 'Enter' && event.target !== power) start();
  });
  const responses = {
    help: 'Comandos disponíveis:\n- iniciar\n- arquivos\n- login\n- clear',
    iniciar: 'Iniciando sistema secundário...\n\nErro: acesso limitado.',
    arquivos: 'Arquivos encontrados:\n\nlog_001.txt\nsistema.cfg\nsegredo.dat',
    segredo: '████ ACESSO OCULTO ████\n\nProjeto CI_64 detectado...\nIntegridade: CORROMPIDA\n\nMensagem:\n"NÃO ERA PARA TER SIDO ABERTO"'
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const value = input.value.trim();
    input.value = '';
    output.textContent += '> ' + (password ? '*'.repeat(value.length) : value) + '\n';
    if (password) {
      password = false;
      input.type = 'text';
      await print(value === 'capy' ? '\nAcesso TOTAL concedido.\n\n' : '\nSenha incorreta.\n\n');
      return;
    }
    if (value === 'login') {
      password = true;
      input.type = 'password';
      await print('\nDigite a senha:\n');
    } else if (value === 'clear') {
      output.textContent = '';
    } else {
      await print('\n' + (Object.hasOwn(responses,value) ? responses[value] : 'Comando não reconhecido.') + '\n\n');
    }
  });
})();
