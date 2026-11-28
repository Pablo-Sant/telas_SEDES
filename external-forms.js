(() => {
  const steps = [
    'Apresentação', 'Consentimento', 'Sobre você', 'Identidade e diversidade',
    'Deficiência e residência', 'Revisão', 'Conclusão'
  ];
  const options = {
    age: ['Até 17 anos', '18 a 24 anos', '25 a 29 anos', '30 a 39 anos', '40 a 49 anos', '50 a 59 anos', '60 anos ou mais', 'Prefiro não responder'],
    race: ['Preta', 'Parda', 'Branca', 'Amarela', 'Indígena', 'Outra', 'Prefiro não responder'],
    education: ['Não estudei', 'Ensino Fundamental incompleto', 'Ensino Fundamental completo', 'Ensino Médio incompleto', 'Ensino Médio completo', 'Ensino Superior incompleto', 'Ensino Superior completo', 'Pós-graduação', 'Prefiro não responder'],
    orientation: ['Lésbica', 'Gay', 'Bissexual', 'Pansexual', 'Assexual', 'Heterossexual', 'Outra', 'Não sei / não quero definir', 'Prefiro não responder'],
    gender: ['Mulher cisgênero', 'Homem cisgênero', 'Mulher trans', 'Homem trans', 'Travesti', 'Pessoa não binária', 'Outra', 'Prefiro não responder'],
    disability: ['Física', 'Auditiva', 'Visual', 'Intelectual', 'Psicossocial', 'Múltipla', 'Outra']
  };
  const state = {
    mode: 'desktop', view: 'choice', screen: 'intro', consent: false, participationStarted: false, attempts: 0,
    answers: { age: '', race: '', education: '', orientation: '', gender: '', selfIdentity: '', hasDisability: '', disability: [], municipality: '', municipalityName: '' }
  };

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const root = () => document.querySelector('#external-forms-view');

  function sidebar() {
    const current = ({ intro: 0, consent: 1, about: 2, identity: 3, disability: 4, review: 5, sending: 6, success: 6, failure: 5, withdrawn: 0, closed: 0, unavailable: 0 })[state.screen];
    return `<aside class="survey-sidebar"><a class="survey-brand" href="#" data-f="home"><span class="brand-mark"><span></span><span></span><span></span><span></span></span><span><b>observatório</b><small>SEDES · ALAGOINHAS</small></span></a><div class="survey-sidebar-title">PESQUISA TEMÁTICA</div><h2>Pesquisa de diversidade e cidadania</h2><p class="survey-tagline">Conhecer as pessoas é o primeiro passo para construir políticas públicas melhores.</p><div class="survey-privacy">${icon('lock')}<span><b>Anônima e voluntária</b><small>Sem nome, CPF ou RG.</small></span></div><nav class="survey-steps" aria-label="Etapas do formulário">${steps.map((label, index) => `<div class="survey-step ${index < current ? 'done' : ''} ${index === current ? 'current' : ''}"><span>${index < current ? '✓' : `0${index + 1}`}</span><b>${label}</b></div>`).join('')}</nav><div class="survey-sidebar-footer">SECRETARIA MUNICIPAL DE DESENVOLVIMENTO SOCIAL<br/>PESQUISAS E EVENTOS</div></aside>`;
  }

  function radios(key, list, type = 'radio') {
    const selected = state.answers[key];
    return `<div class="survey-options ${type === 'checkbox' ? 'multi' : ''}">${list.map((value, index) => {
      const checked = type === 'checkbox' ? selected.includes(value) : selected === value;
      return `<label class="survey-option ${checked ? 'selected' : ''}"><input type="${type}" name="${key}" value="${escapeHtml(value)}" ${checked ? 'checked' : ''}><span>${escapeHtml(value)}</span></label>`;
    }).join('')}</div>`;
  }

  function question(title, key, list) {
    return `<fieldset class="survey-question"><legend>${title}</legend>${radios(key, list)}</fieldset>`;
  }

  function questionPage() {
    if (state.screen === 'intro') return `<div class="survey-kicker">PESQUISA DE DIVERSIDADE E CIDADANIA</div><h1>Sua voz ajuda a conhecer nossa cidade.</h1><p class="survey-lead">Participe de um levantamento que ajuda a SEDES a compreender a população e orientar ações no município.</p><div class="survey-slogan">SUA VOZ FAZ PARTE.</div><div class="survey-anon-banner">${icon('shield')}<span><b>Participação anônima e voluntária</b><small>Não pedimos nome, CPF ou RG.</small></span></div><section class="survey-how"><h2>Como funciona</h2><ol><li>Leia as informações e decida participar.</li><li>Responda às perguntas que desejar.</li><li>Confira e envie suas respostas.</li></ol><p>Você pode pular perguntas ou escolher “Prefiro não responder”.</p></section><div class="survey-actions"><button class="survey-button primary" data-f="continue">Ler e continuar ${icon('chevron')}</button><button class="survey-button quiet" data-f="withdraw">Não quero participar</button></div>`;
    if (state.screen === 'consent') return `<div class="survey-kicker">ETAPA 02 · CONSENTIMENTO</div><h1>Você decide participar.</h1><p class="survey-lead">Leia as informações antes de começar.</p><div class="survey-info-cards"><article><b>Sobre a pesquisa</b><p>Este levantamento busca conhecer características da população para apoiar análises estatísticas e o planejamento de ações da SEDES.</p></article><article><b>Sua participação</b><p>Participar é voluntário. Você pode deixar perguntas sem resposta, escolher “Prefiro não responder” ou encerrar antes do envio. Não solicitamos nome, CPF ou RG.</p></article><article><b>Uso das respostas</b><p>As informações deste formulário temático serão utilizadas pela SEDES para análises estatísticas, separadas de entrevistas identificadas por CPF.</p></article></div><label class="survey-consent"><input type="checkbox" data-f="consent" ${state.consent ? 'checked' : ''}><span>Li as informações e concordo em participar desta pesquisa.</span></label><div class="survey-actions"><button class="survey-button primary" data-f="begin" ${state.consent ? '' : 'disabled'}>Começar pesquisa ${icon('chevron')}</button><button class="survey-button quiet" data-f="withdraw">Não quero participar</button></div>`;
    if (state.screen === 'about') return `<div class="survey-kicker">PERGUNTAS · ETAPA 1 DE 3</div><h1>Sobre você</h1><p class="survey-lead">Todas as perguntas são opcionais. Avance mesmo sem responder. Suas escolhas podem ser revistas antes do envio.</p>${question('Qual é a sua faixa etária?', 'age', options.age)}${question('Como você declara sua cor ou raça?', 'race', options.race)}${question('Qual é a sua escolaridade?', 'education', options.education)}<div class="survey-actions"><button class="survey-button primary" data-f="identity">Continuar ${icon('chevron')}</button><button class="survey-button secondary" data-f="consent-back">Voltar</button><button class="survey-button quiet" data-f="withdraw">Encerrar participação</button></div>`;
    if (state.screen === 'identity') return `<div class="survey-kicker">PERGUNTAS · ETAPA 2 DE 3</div><h1>Identidade e diversidade</h1><p class="survey-lead">Responda como você se reconhece.</p>${question('Qual é a sua orientação sexual?', 'orientation', options.orientation)}${question('Qual é a sua identidade de gênero?', 'gender', options.gender)}<label class="survey-text-field"><span>Como você se identifica? <small>(opcional)</small></span><input name="selfIdentity" data-answer="selfIdentity" maxlength="120" placeholder="Escreva como prefere se identificar" value="${escapeHtml(state.answers.selfIdentity)}"><small>Não informe nome, documentos ou contato.</small></label><div class="survey-actions"><button class="survey-button primary" data-f="disability">Continuar ${icon('chevron')}</button><button class="survey-button secondary" data-f="about">Voltar</button><button class="survey-button quiet" data-f="withdraw">Encerrar participação</button></div>`;
    if (state.screen === 'disability') return `<div class="survey-kicker">PERGUNTAS · ETAPA 3 DE 3</div><h1>Deficiência e residência</h1><p class="survey-lead">Você pode selecionar mais de um tipo de deficiência.</p>${question('Você é uma pessoa com deficiência?', 'hasDisability', ['Sim', 'Não', 'Prefiro não responder'])}<fieldset class="survey-question"><legend>Qual ou quais tipos?</legend>${radios('disability', options.disability, 'checkbox')}</fieldset>${question('Em qual município você mora?', 'municipality', ['Alagoinhas', 'Outro município', 'Prefiro não responder'])}${state.answers.municipality === 'Outro município' ? `<label class="survey-text-field"><span>Qual município? <small>(opcional)</small></span><input name="municipalityName" data-answer="municipalityName" maxlength="80" placeholder="Busque ou digite o município" value="${escapeHtml(state.answers.municipalityName)}"></label>` : ''}<div class="survey-actions"><button class="survey-button primary" data-f="review">Revisar respostas ${icon('chevron')}</button><button class="survey-button secondary" data-f="identity">Voltar</button><button class="survey-button quiet" data-f="withdraw">Encerrar participação</button></div>`;
    if (state.screen === 'review') return reviewPage();
    if (state.screen === 'sending') return `<div class="survey-state-view"><span class="survey-state-icon loading">${icon('refresh')}</span><div class="survey-kicker">ETAPA 07 · CONCLUSÃO</div><h1>Enviando suas respostas…</h1><p>Aguarde a confirmação do recebimento. Estamos enviando suas respostas. Não feche esta página enquanto o envio estiver em andamento.</p><div class="survey-progress"><i></i></div><b>Enviando…</b></div>`;
    if (state.screen === 'success') return stateView('check', 'Respostas enviadas!', 'Obrigado por participar. Recebemos suas respostas. Sua contribuição ajuda a SEDES a conhecer melhor a população e orientar suas ações.', 'Você já pode fechar esta página.', 'success');
    if (state.screen === 'failure') return stateView('alert', 'Não foi possível confirmar o envio.', 'Suas respostas continuam disponíveis nesta sessão. Verifique sua conexão e tente novamente. Ainda não temos a confirmação de recebimento.', '', 'failure', `<button class="survey-button primary" data-f="retry">Tentar enviar novamente ${icon('refresh')}</button><button class="survey-button secondary" data-f="review">Revisar respostas</button>`);
    if (state.screen === 'withdrawn') return stateView('close', 'Tudo bem não participar.', `A participação é uma escolha sua. ${state.participationStarted ? 'O questionário foi encerrado e nenhuma resposta foi enviada.' : 'O questionário não foi iniciado e nenhuma resposta foi enviada.'}`, 'Você já pode fechar esta página.', 'neutral', '<button class="survey-button secondary" data-f="restart">Voltar à apresentação</button>');
    if (state.screen === 'closed') return stateView('calendar', 'Pesquisa encerrada.', 'Este formulário não recebe mais respostas. Agradecemos seu interesse. O período de participação desta pesquisa foi encerrado.', 'Você já pode fechar esta página.', 'neutral');
    if (state.screen === 'unavailable') return stateView('alert', 'Formulário indisponível.', 'Não foi possível abrir esta pesquisa. Confira se o link foi copiado por completo. Se o problema continuar, solicite um novo link à pessoa que o compartilhou. Nenhuma resposta foi enviada.', '', 'failure');
    return '';
  }

  function stateView(symbol, title, text, foot, type, actions = '') {
    return `<div class="survey-state-view"><span class="survey-state-icon ${type}">${icon(symbol)}</span><div class="survey-kicker">PESQUISA DE DIVERSIDADE E CIDADANIA</div><h1>${title}</h1><p>${text}</p>${foot ? `<small>${foot}</small>` : ''}${actions ? `<div class="survey-actions state-actions">${actions}</div>` : ''}</div>`;
  }

  function reviewPage() {
    const items = [
      ['Sobre você', [['Faixa etária', state.answers.age], ['Cor ou raça', state.answers.race], ['Escolaridade', state.answers.education]]],
      ['Identidade e diversidade', [['Orientação sexual', state.answers.orientation], ['Identidade de gênero', state.answers.gender], ['Como se identifica', state.answers.selfIdentity]]],
      ['Deficiência e residência', [['Pessoa com deficiência', [state.answers.hasDisability, ...state.answers.disability].filter(Boolean).join(' · ')], ['Município de residência', state.answers.municipality === 'Outro município' ? `Outro município${state.answers.municipalityName ? ` · ${state.answers.municipalityName}` : ' · não especificado'}` : state.answers.municipality]]]
    ];
    return `<div class="survey-kicker">ETAPA 06 · REVISÃO</div><h1>Confira antes de enviar.</h1><p class="survey-lead">Você pode editar suas respostas ou concluir a participação.</p><div class="survey-review-note">Perguntas não respondidas não impedem o envio.</div><div class="survey-review-sections">${items.map(([title, answers], i) => `<section><header><b>${title}</b><button class="survey-edit" data-f="${['about','identity','disability'][i]}">Editar</button></header>${answers.map(([label, value]) => `<div class="survey-review-row"><span>${label}</span><b>${escapeHtml(value || 'Não respondida')}</b></div>`).join('')}</section>`).join('')}</div><div class="survey-actions"><button class="survey-button primary" data-f="submit">Enviar respostas ${icon('send')}</button><button class="survey-button quiet" data-f="withdraw">Encerrar participação</button></div>`;
  }

  function choiceScreen() {
    return `<div class="survey-choice-wrap"><button class="survey-back" data-f="home">${icon('arrow-left')} Voltar ao início</button><div class="survey-choice-card"><div class="survey-brand compact"><span class="brand-mark"><span></span><span></span><span></span><span></span></span><span><b>observatório</b><small>SEDES · ALAGOINHAS</small></span></div><div class="survey-kicker">FORMULÁRIO ELETRÔNICO EXTERNO</div><h1>Escolha como deseja visualizar a pesquisa</h1><p class="survey-lead">O conteúdo e as etapas são os mesmos nas duas opções; o layout se adapta ao tamanho da tela.</p><div class="survey-mode-cards"><button class="survey-mode-card ${state.mode === 'desktop' ? 'selected' : ''}" data-f="mode" data-mode="desktop">${icon('grid')}<b>Versão desktop</b><small>Visualização ampla com etapas ao lado.</small></button><button class="survey-mode-card ${state.mode === 'mobile' ? 'selected' : ''}" data-f="mode" data-mode="mobile">${icon('smartphone')}<b>Versão mobile</b><small>Visualização compacta para celular.</small></button></div><button class="survey-button primary wide" data-f="open">Abrir formulário ${icon('chevron')}</button></div></div>`;
  }

  function render() {
    const el = root();
    if (!el) return;
    if (state.view === 'choice') {
      el.innerHTML = choiceScreen();
      return;
    }
    const stepIndex = ({ intro:0, consent:1, about:2, identity:3, disability:4, review:5, sending:6, success:6, failure:5 })[state.screen] ?? 0;
    el.innerHTML = `<div class="survey-app ${state.mode === 'mobile' ? 'mobile-preview' : 'desktop-preview'}">${sidebar()}<main class="survey-main"><header class="survey-topbar"><span>Observatório de Dados · Alagoinhas <i>/</i> Pesquisas e eventos</span><button data-f="home" class="survey-exit">${icon('arrow-left')} Voltar à tela inicial</button></header><div class="survey-mobile-steps">${icon('clipboard')} <span>Etapa ${String(stepIndex + 1).padStart(2,'0')} de 07 · ${steps[stepIndex]}</span></div><article class="survey-content ${['sending','success','failure','withdrawn','closed','unavailable'].includes(state.screen) ? 'state-content' : ''}">${questionPage()}</article><footer class="survey-footer"><span>SECRETARIA MUNICIPAL DE DESENVOLVIMENTO SOCIAL</span><span>Alagoinhas daqui pra frente</span></footer><div class="survey-sim-note">Protótipo de demonstração · respostas não são enviadas a um servidor.</div></main></div>`;
  }

  function updateAnswer(target) {
    if (target.matches('input[type="radio"]')) state.answers[target.name] = target.value;
    else if (target.matches('input[type="checkbox"][name="disability"]')) {
      const next = new Set(state.answers.disability);
      target.checked ? next.add(target.value) : next.delete(target.value);
      state.answers.disability = [...next];
    } else if (target.dataset.answer) state.answers[target.dataset.answer] = target.value;
  }

  function bind() {
    const el = root();
    el.onchange = event => {
      if (event.target.dataset.f === 'consent') { state.consent = event.target.checked; render(); return; }
      updateAnswer(event.target);
      if (event.target.name === 'municipality') render();
      else el.querySelectorAll('.survey-option').forEach(option => option.classList.toggle('selected', option.querySelector('input')?.checked));
    };
    el.oninput = event => updateAnswer(event.target);
    el.onclick = event => {
      const button = event.target.closest('[data-f]');
      if (!button) return;
      const action = button.dataset.f;
      if (action === 'consent') return;
      event.preventDefault();
      if (action === 'home') { window.SedesPortal?.enterMode('launcher'); return; }
      if (action === 'mode') { state.mode = button.dataset.mode; render(); return; }
      if (action === 'open') {
        const previewState = new URLSearchParams(location.search).get('form');
        state.view = 'form';
        state.screen = ({ encerrada: 'closed', indisponivel: 'unavailable', falha: 'failure' })[previewState] || 'intro';
        render();
        return;
      }
      if (action === 'continue') state.screen = 'consent';
      if (action === 'consent-back') state.screen = 'consent';
      if (action === 'begin' && state.consent) { state.participationStarted = true; state.screen = 'about'; }
      if (action === 'about') state.screen = 'about';
      if (action === 'identity') state.screen = 'identity';
      if (action === 'disability') state.screen = 'disability';
      if (action === 'review') state.screen = 'review';
      if (action === 'withdraw') state.screen = 'withdrawn';
      if (action === 'restart') { state.answers = { age:'',race:'',education:'',orientation:'',gender:'',selfIdentity:'',hasDisability:'',disability:[],municipality:'',municipalityName:'' }; state.consent = false; state.participationStarted = false; state.attempts = 0; state.screen = 'intro'; }
      if (action === 'submit') { state.screen = 'sending'; render(); window.setTimeout(() => { state.attempts += 1; state.screen = 'success'; render(); }, 1000); return; }
      if (action === 'retry') { state.screen = 'sending'; render(); window.setTimeout(() => { state.attempts += 1; state.screen = 'success'; render(); }, 1000); return; }
      render();
    };
  }

  window.SedesExternalForms = {
    mount() {
      const el = root();
      if (!el) return;
      state.view = 'choice';
      state.screen = 'intro';
      bind();
      render();
    }
  };
})();
