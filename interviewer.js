(() => {
  const STORAGE_KEY = 'sedes_interviewer_state_v1';

  const CAMPAIGNS = [
    {
      id: 'camp-parada-13',
      name: '13ª Parada do Orgulho LGBT+ de Alagoinhas',
      posts: ['Posto 01 — Praça Ruy Barbosa', 'Posto 02 — Concentração / Trio', 'Posto 03 — Tenda Itinerante SEDES']
    },
    {
      id: 'camp-mutirao',
      name: 'Mutirão Cidadania Alagoinhas',
      posts: ['Posto Centro — Calçadão', 'Posto Santa Terezinha — CRAS']
    },
    {
      id: 'camp-rural',
      name: 'Ação Itinerante — Zona Rural',
      posts: ['Posto Barreiro', 'Posto Boa União', 'Posto Riacho da Guia']
    }
  ];

  const CITIES = [
    'Salvador', 'Feira de Santana', 'Camaçari', 'Araçás', 'Catu', 'Entre Rios',
    'Esplanada', 'Inhambupe', 'Mata de São João', 'Pojuca', 'Serrinha',
    'Teodoro Sampaio', 'Lauro de Freitas', 'Dias d\'Ávila', 'Aramari', 'Ouriçangas'
  ];

  const QUESTION_DEFS = [
    {
      id: 'orientation',
      title: 'Orientação Sexual',
      help: 'Seleção única. Marcar uma opção de escape desmarca automaticamente as demais.',
      options: ['Lésbica', 'Gay', 'Bissexual', 'Pansexual', 'Assexual', 'Heterossexual', 'Outra'],
      escapes: ['Não sei / não quero definir', 'Prefiro não responder'],
      otherKey: 'orientationOther'
    },
    {
      id: 'gender',
      title: 'Identidade de Gênero',
      help: 'Seleção única conforme autodeclaração do cidadão.',
      options: ['Mulher cisgênero', 'Homem cisgênero', 'Mulher trans', 'Homem trans', 'Travesti', 'Pessoa não binária', 'Outra'],
      escapes: ['Prefiro não responder'],
      otherKey: 'genderOther'
    },
    {
      id: 'race',
      title: 'Cor ou Raça (Padrão IBGE)',
      help: 'Autodeclaração segundo classificação IBGE.',
      options: ['Preta', 'Parda', 'Branca', 'Amarela', 'Indígena', 'Outra'],
      escapes: ['Prefiro não responder'],
      otherKey: 'raceOther'
    },
    {
      id: 'education',
      title: 'Escolaridade',
      help: 'Grau de instrução informado pelo participante.',
      options: [
        'Não estudei', 'Ensino Fundamental incompleto', 'Ensino Fundamental completo',
        'Ensino Médio incompleto', 'Ensino Médio completo', 'Ensino Superior incompleto',
        'Ensino Superior completo', 'Pós-graduação'
      ],
      escapes: ['Prefiro não responder']
    },
    {
      id: 'income',
      title: 'Classificação de Renda',
      help: 'Faixa de renda individual ou familiar informada pelo participante.',
      options: [
        'Sem renda', 'Até 1 salário mínimo', '1 a 2 salários mínimos',
        '2 a 5 salários mínimos', 'Acima de 5 salários mínimos'
      ],
      escapes: ['Prefiro não responder']
    },
    {
      id: 'disability',
      title: 'Pessoa com Deficiência',
      help: 'Se responder "Sim", selecione um ou mais tipos. "Não" e "Prefiro não responder" desmarcam os tipos.',
      types: ['Física', 'Auditiva', 'Visual', 'Intelectual', 'Psicossocial', 'Múltipla', 'Outra']
    },
    {
      id: 'municipality',
      title: 'Município de Residência',
      help: 'Selecione Alagoinhas, busque outro município ou registre opção de escape.',
      options: ['Alagoinhas', 'Outro município'],
      escapes: ['Prefiro não responder']
    }
  ];

  const defaultAnswers = () => ({
    fullName: '',
    age: '',
    cpf: '',
    orientation: '',
    orientationOther: '',
    gender: '',
    genderOther: '',
    race: '',
    raceOther: '',
    age: '',
    education: '',
    income: '',
    disabilityStatus: '',
    disabilityTypes: [],
    disabilityOther: '',
    municipality: '',
    municipalityOther: ''
  });

  const iState = {
    screen: 'login', // login | pin | setup | home | participant | consent | quiz | drafts | sync
    unlocked: false,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    simulateError: false,
    loginError: '',
    pinInput: '',
    pinError: '',
    quizStep: 0, // 0..7 = questions, 8 = review
    participant: { fullName: '', age: '', cpf: '' },
    activeDraftId: null,
    lastSavedAt: '',
    syncing: false,
    persisted: loadPersisted()
  };

  function defaultPersisted() {
    return {
      registeredUser: null,
      context: {
        campaignId: CAMPAIGNS[0].id,
        campaignName: CAMPAIGNS[0].name,
        postName: CAMPAIGNS[0].posts[0]
      },
      drafts: [],
      queue: [],
      stats: {
        syncedCount: 0,
        refusalsCount: 0
      }
    };
  }

  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultPersisted();
      const parsed = JSON.parse(raw);
      return {
        ...defaultPersisted(),
        ...parsed,
        stats: { syncedCount: 0, refusalsCount: 0, ...(parsed.stats || {}) },
        drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
        queue: Array.isArray(parsed.queue) ? parsed.queue : []
      };
    } catch {
      return defaultPersisted();
    }
  }

  function savePersistedAsync() {
    const snapshot = JSON.stringify(iState.persisted);
    Promise.resolve().then(() => {
      try {
        localStorage.setItem(STORAGE_KEY, snapshot);
      } catch {
        // Ignore storage quota errors in prototype
      }
    });
  }

  function esc(v) {
    return window.SedesPortal ? window.SedesPortal.escapeHtml(v) : String(v ?? '');
  }

  function ic(name, cls = '') {
    return window.SedesPortal ? window.SedesPortal.icon(name, cls) : '';
  }

  function formatCpf(value) {
    return String(value ?? '').replace(/\D/g, '').slice(0, 11)
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }

  function toast(msg) {
    if (window.SedesPortal) window.SedesPortal.showToast(msg);
  }

  function formatTime(date = new Date()) {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function activeDraft() {
    return iState.persisted.drafts.find(d => d.id === iState.activeDraftId) || null;
  }

  function countAnswered(answers = {}) {
    let n = 0;
    if (answers.orientation) n++;
    if (answers.gender) n++;
    if (answers.race) n++;
    if (answers.education) n++;
    if (answers.income) n++;
    if (answers.disabilityStatus) n++;
    if (answers.municipality) n++;
    return n;
  }

  function formatAnswerSummary(stepIndex, answers) {
    if (!answers) return null;
    switch (stepIndex) {
      case 0:
        if (!answers.orientation) return null;
        return answers.orientation === 'Outra' && answers.orientationOther
          ? `Outra: ${answers.orientationOther}` : answers.orientation;
      case 1:
        if (!answers.gender) return null;
        return answers.gender === 'Outra' && answers.genderOther
          ? `Outra: ${answers.genderOther}` : answers.gender;
      case 2:
        if (!answers.race) return null;
        return answers.race === 'Outra' && answers.raceOther
          ? `Outra: ${answers.raceOther}` : answers.race;
      case 3:
        return answers.education || null;
      case 4:
        return answers.income || null;
      case 5:
        if (!answers.disabilityStatus) return null;
        if (answers.disabilityStatus !== 'Sim') return answers.disabilityStatus;
        if (!answers.disabilityTypes?.length) return 'Sim (tipo não especificado)';
        return `Sim: ${answers.disabilityTypes.map(t => t === 'Outra' && answers.disabilityOther ? `Outra (${answers.disabilityOther})` : t).join(', ')}`;
      case 6:
        if (!answers.municipality) return null;
        return answers.municipality === 'Outro município' && answers.municipalityOther
          ? `Outro município: ${answers.municipalityOther}` : answers.municipality;
      default:
        return null;
    }
  }

  function createDraft() {
    const now = new Date();
    const answers = defaultAnswers();
    answers.fullName = iState.participant.fullName;
    answers.age = iState.participant.age;
    answers.cpf = iState.participant.cpf;
    const draft = {
      id: `RASC-${Date.now().toString(36).toUpperCase()}`,
      createdAt: formatTime(now),
      updatedAt: formatTime(now),
      step: 0,
      campaignName: iState.persisted.context.campaignName,
      postName: iState.persisted.context.postName,
      answers
    };
    iState.persisted.drafts.unshift(draft);
    iState.activeDraftId = draft.id;
    iState.quizStep = 0;
    iState.lastSavedAt = draft.updatedAt;
    savePersistedAsync();
    return draft;
  }

  function touchActiveDraft() {
    const draft = activeDraft();
    if (!draft) return;
    draft.step = iState.quizStep;
    draft.updatedAt = formatTime();
    iState.lastSavedAt = draft.updatedAt;
    savePersistedAsync();
    const el = document.querySelector('#m-autosave-time');
    if (el) el.textContent = `Salvo localmente às ${iState.lastSavedAt}`;
  }

  function sealActiveDraft() {
    const draft = activeDraft();
    if (!draft) return;
    const sealedItem = {
      id: `ENT-${Date.now().toString(36).toUpperCase()}`,
      sealedAt: formatTime(),
      campaignName: draft.campaignName,
      postName: draft.postName,
      status: 'Pendente',
      answers: { ...draft.answers }
    };
    iState.persisted.queue.unshift(sealedItem);
    iState.persisted.drafts = iState.persisted.drafts.filter(d => d.id !== draft.id);
    iState.activeDraftId = null;
    savePersistedAsync();

    if (iState.isOnline) {
      iState.screen = 'sync';
      render();
      runSyncQueue();
    } else {
      iState.screen = 'home';
      render();
      toast('Questionário selado offline na fila local.');
    }
  }

  function runSyncQueue() {
    if (!iState.isOnline || iState.syncing) return;
    const targets = iState.persisted.queue.filter(q => q.status === 'Pendente' || q.status === 'Erro');
    if (!targets.length) return;

    iState.syncing = true;
    targets.forEach(item => {
      item.status = 'Enviando';
      delete item.errorMessage;
    });
    savePersistedAsync();
    render();

    setTimeout(() => {
      const shouldFail = iState.simulateError;
      if (shouldFail) {
        iState.simulateError = false;
        targets.forEach(item => {
          item.status = 'Erro';
          item.errorMessage = 'Falha temporária de comunicação com o servidor central.';
        });
        toast('Erro ao sincronizar. Tente novamente.');
      } else {
        targets.forEach(item => {
          item.status = 'Sincronizado';
          item.syncedAt = formatTime();
          item.answers = null;
          iState.persisted.stats.syncedCount += 1;
        });
        toast(`${targets.length} questionário(s) sincronizado(s) e microdados apagados do aparelho.`);
      }
      iState.syncing = false;
      savePersistedAsync();
      render();
    }, 650);
  }

  function setOnlineState(online) {
    iState.isOnline = online;
    render();
    if (online && iState.unlocked) {
      const pending = iState.persisted.queue.some(q => q.status === 'Pendente' || q.status === 'Erro');
      if (pending) {
        toast('Conexão restabelecida. Sincronizando fila...');
        runSyncQueue();
      }
    }
  }

  function mount() {
    if (iState.persisted.registeredUser) {
      iState.screen = iState.unlocked ? (iState.screen === 'login' || iState.screen === 'pin' ? 'home' : iState.screen) : 'pin';
    } else {
      iState.screen = 'login';
    }
    render();
  }

  /* ==========================================================================
     RENDERIZADORES MOBILE
     ========================================================================== */
  function renderStatusBar() {
    return `
      <div class="mobile-statusbar">
        <div class="mobile-status-left">
          <button type="button" class="mobile-back-portal" data-m-action="back-launcher" title="Voltar à tela inicial">
            ${ic('arrow-left')} Início
          </button>
          <span>SEDES Campo</span>
        </div>
        <button type="button" class="net-toggle ${iState.isOnline ? 'online' : 'offline'}" data-m-action="toggle-network" title="Clique para simular modo Online ou Offline">
          ${ic(iState.isOnline ? 'wifi' : 'wifi-off')}
          <span>${iState.isOnline ? 'Online' : 'Offline'}</span>
        </button>
      </div>
    `;
  }

  function renderHeader(title, subtitle, rightHtml = '') {
    return `
      <header class="mobile-header">
        <div class="mobile-header-copy">
          <small>${esc(subtitle)}</small>
          <strong>${esc(title)}</strong>
        </div>
        ${rightHtml ? `<div class="mobile-header-actions">${rightHtml}</div>` : ''}
      </header>
    `;
  }

  function renderBottomNav() {
    const draftsCount = iState.persisted.drafts.length;
    const pendingCount = iState.persisted.queue.filter(q => q.status === 'Pendente' || q.status === 'Erro').length;
    return `
      <nav class="mobile-bottom-nav" aria-label="Navegação do entrevistador">
        <button type="button" class="mobile-nav-item ${iState.screen === 'home' ? 'active' : ''}" data-m-nav="home">
          ${ic('grid')}<span>Início</span>
        </button>
        <button type="button" class="mobile-nav-item ${iState.screen === 'drafts' ? 'active' : ''}" data-m-nav="drafts">
          ${ic('pause')}<span>Rascunhos</span>
          ${draftsCount ? `<span class="mobile-nav-badge">${draftsCount}</span>` : ''}
        </button>
        <button type="button" class="mobile-nav-item ${iState.screen === 'sync' ? 'active' : ''}" data-m-nav="sync">
          ${ic('send')}<span>Sincronizar</span>
          ${pendingCount ? `<span class="mobile-nav-badge">${pendingCount}</span>` : ''}
        </button>
        <button type="button" class="mobile-nav-item ${iState.screen === 'setup' ? 'active' : ''}" data-m-nav="setup">
          ${ic('map-pin')}<span>Posto</span>
        </button>
      </nav>
    `;
  }

  function renderLoginScreen() {
    return `
      ${renderHeader('Login do Entrevistador', 'Acesso corporativo inicial')}
      <div class="mobile-body">
        <div class="m-card">
          <div class="question-eyebrow">Primeiro acesso online</div>
          <h2>Entre com suas credenciais</h2>
          <p>Após o primeiro login com internet, o desbloqueio em campo funcionará offline via PIN numérico ou biometria local.</p>
        </div>
        <form id="m-login-form" class="m-card m-form" novalidate>
          <div class="m-field">
            <label class="field-label" for="m-identity">E-mail institucional ou matrícula</label>
            <input class="input" id="m-identity" name="identity" type="text" placeholder="joana.santos@sedes.ba.gov.br" value="joana.santos@sedes.ba.gov.br" required />
          </div>
          <div class="m-field">
            <label class="field-label" for="m-password">Senha corporativa</label>
            <input class="input" id="m-password" name="password" type="password" placeholder="Digite sua senha" value="sedes2026" required />
          </div>
          <div class="m-field">
            <label class="field-label" for="m-pin-setup">Definir PIN rápido (4 dígitos)</label>
            <input class="input" id="m-pin-setup" name="pin" type="text" inputmode="numeric" maxlength="4" placeholder="Ex.: 1234" value="1234" required />
          </div>
          <label class="switch-row">
            <span>Ativar biometria local para campo</span>
            <input type="checkbox" name="biometrics" checked />
          </label>
          ${iState.loginError ? `<div class="auth-alert error">${ic('alert')}<span>${esc(iState.loginError)}</span></div>` : ''}
          <button type="submit" class="button button-primary m-primary-cta">${ic('lock')} Entrar e habilitar modo offline</button>
        </form>
      </div>
    `;
  }

  function renderPinScreen() {
    const user = iState.persisted.registeredUser;
    const dots = [0, 1, 2, 3].map(idx => `<span class="${idx < iState.pinInput.length ? 'filled' : ''}"></span>`).join('');
    return `
      ${renderHeader('Acesso Rápido em Campo', iState.isOnline ? 'Conectado' : 'Sem internet · Offline-First')}
      <div class="mobile-body">
        <div class="m-card pin-box">
          <div class="pin-avatar">${esc(user.name.slice(0, 2).toUpperCase())}</div>
          <h2>${esc(user.name)}</h2>
          <p>${esc(user.identity)} · Digite seu PIN de 4 dígitos</p>
          <div class="pin-dots" aria-label="PIN digitado">${dots}</div>
          ${iState.pinError ? `<div class="auth-alert error" style="margin-bottom:12px">${ic('alert')}<span>${esc(iState.pinError)}</span></div>` : ''}
          <div class="pin-keypad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" class="pin-key" data-m-pin="${n}">${n}</button>`).join('')}
            <button type="button" class="pin-key muted-key" data-m-action="biometric-unlock" title="Biometria">${user.biometrics ? ic('fingerprint') : 'PIN'}</button>
            <button type="button" class="pin-key" data-m-pin="0">0</button>
            <button type="button" class="pin-key muted-key" data-m-action="pin-backspace">Apagar</button>
          </div>
          <p style="margin-top:12px;font-size:10px;color:#82919c">PIN configurado: <strong>${esc(user.pin)}</strong></p>
          ${user.biometrics ? `<button type="button" class="button button-outline" style="width:100%;margin-top:8px" data-m-action="biometric-unlock">${ic('fingerprint')} Desbloquear com biometria local</button>` : ''}
          <button type="button" class="text-link" style="margin-top:12px;font-size:10px" data-m-action="switch-interviewer">Trocar entrevistador (login completo)</button>
        </div>
      </div>
    `;
  }

  function renderSetupScreen() {
    const ctx = iState.persisted.context;
    const selectedCamp = CAMPAIGNS.find(c => c.id === ctx.campaignId) || CAMPAIGNS[0];
    return `
      ${renderHeader('Evento e Posto', 'Seleção de contexto de campo')}
      <div class="mobile-body">
        <div class="m-card">
          <div class="question-eyebrow">Cache local offline</div>
          <h2>Campanha e Posto de Coleta</h2>
          <p>Defina onde a equipe está atuando hoje. Esses dados ficam salvos localmente no dispositivo.</p>
        </div>
        <form id="m-setup-form" class="m-card m-form">
          <div class="m-field">
            <label class="field-label" for="m-campaign">Campanha / Evento ativo</label>
            <select class="select-field" id="m-campaign" name="campaignId">
              ${CAMPAIGNS.map(c => `<option value="${esc(c.id)}" ${c.id === selectedCamp.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="m-field">
            <label class="field-label" for="m-post">Posto de atendimento</label>
            <select class="select-field" id="m-post" name="postName">
              ${selectedCamp.posts.map(p => `<option value="${esc(p)}" ${p === ctx.postName ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="button button-primary m-primary-cta">${ic('check')} Salvar contexto e continuar</button>
        </form>
      </div>
      ${iState.persisted.registeredUser ? renderBottomNav() : ''}
    `;
  }

  function renderHomeScreen() {
    const user = iState.persisted.registeredUser;
    const ctx = iState.persisted.context;
    const drafts = iState.persisted.drafts;
    const queue = iState.persisted.queue;
    const pending = queue.filter(q => q.status === 'Pendente' || q.status === 'Erro').length;
    const totalCollected = iState.persisted.stats.syncedCount + pending;
    const totalQ = QUESTION_DEFS.length;

    const lockBtn = `<button type="button" class="mobile-chip-btn" data-m-action="lock-screen" title="Bloquear com PIN">${ic('lock')} Bloquear</button>`;

    return `
      ${renderHeader(user.name, 'Entrevistador em campo', lockBtn)}
      <div class="mobile-body">
        <div class="m-card m-hero-context">
          <small>Evento ativo em cache local</small>
          <h2>${esc(ctx.campaignName)}</h2>
          <p>${esc(ctx.postName)}</p>
          <div class="m-hero-footer">
            <span class="m-hero-badge">${ic('shield')} Dados pessoais protegidos</span>
            <button type="button" class="m-light-btn" data-m-nav="setup">Alterar posto</button>
          </div>
        </div>

        <button type="button" class="button button-primary m-primary-cta" data-m-action="start-consent">
          ${ic('plus')} Iniciar nova entrevista
        </button>

        <div class="m-stats-grid">
          <div class="m-stat">
            <b>${totalCollected}</b>
            <small>Coletados na jornada</small>
          </div>
          <div class="m-stat">
            <b>${drafts.length}</b>
            <small>Rascunhos pausados</small>
          </div>
          <div class="m-stat">
            <b>${pending}</b>
            <small>Aguardando envio</small>
          </div>
        </div>

        ${drafts.length ? `
          <div class="m-card">
            <h3>Rascunho recente</h3>
            <p style="margin-bottom:10px">${esc(drafts[0].id)} · ${countAnswered(drafts[0].answers)}/${totalQ} respondidas · salvo às ${esc(drafts[0].updatedAt)}</p>
            <button type="button" class="button button-outline" style="width:100%" data-m-action="resume-draft" data-id="${esc(drafts[0].id)}">Retomar entrevista</button>
          </div>
        ` : ''}

        <div class="m-card">
          <h3>Auditoria anônima da jornada</h3>
          <p>Sincronizados (microdados apagados): <strong>${iState.persisted.stats.syncedCount}</strong> · Recusas registradas: <strong>${iState.persisted.stats.refusalsCount}</strong></p>
        </div>
      </div>
      ${renderBottomNav()}
    `;
  }

  function renderParticipantScreen() {
    const cancelBtn = `<button type="button" class="mobile-chip-btn" data-m-nav="home">Cancelar</button>`;
    return `
      ${renderHeader('Dados do Participante', 'Identificação antes da entrevista', cancelBtn)}
      <div class="mobile-body">
        <div class="m-card">
          <div class="question-eyebrow">Obrigatório antes do questionário</div>
          <h2>Identificar este atendimento</h2>
          <p>Os dados abaixo serão usados para manter a consistência dos registros e evitar duplicidades.</p>
        </div>
        <form id="m-participant-form" class="m-card m-form">
          <div class="m-field">
            <label class="field-label" for="m-full-name">Nome completo</label>
            <input class="input" id="m-full-name" name="fullName" autocomplete="name" maxlength="120" placeholder="Digite o nome completo" value="${esc(iState.participant.fullName)}">
          </div>
          <div class="m-field">
            <label class="field-label" for="m-age">Idade</label>
            <input class="input" id="m-age" name="age" type="number" min="1" max="120" inputmode="numeric" placeholder="Informe a idade" value="${esc(iState.participant.age)}">
          </div>
          <div class="m-field">
            <label class="field-label" for="m-cpf">CPF</label>
            <input class="input" id="m-cpf" name="cpf" maxlength="14" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" value="${esc(iState.participant.cpf)}">
            <small style="display:block;margin-top:6px;color:#718592">CPF protegido por medidas de segurança e acesso restrito.</small>
          </div>
          <button type="submit" class="button button-primary m-primary-cta">${ic('check')} Continuar para o consentimento</button>
        </form>
      </div>
    `;
  }

  function renderConsentScreen() {
    const cancelBtn = `<button type="button" class="mobile-chip-btn" data-m-nav="home">Cancelar</button>`;
    return `
      ${renderHeader('Consentimento Verbal', 'Leitura antes da entrevista', cancelBtn)}
      <div class="mobile-body">
        <div class="m-card">
          <div class="question-eyebrow">Roteiro oficial para leitura em voz alta</div>
          <h2>Consentimento e proteção de dados</h2>
          <div class="consent-script">
            “Olá! Estamos realizando uma pesquisa estatística da <strong>SEDES de Alagoinhas</strong> para melhorar as políticas públicas do município. A participação é voluntária. Registramos nome completo, idade e CPF para evitar duplicidades e manter a consistência dos registros, com armazenamento protegido e acesso restrito. As respostas podem ser omitidas e a entrevista pode ser interrompida a qualquer momento. Você aceita participar?”
          </div>
          <ul class="consent-bullets">
            <li>Dados pessoais protegidos por medidas de segurança e acesso restrito.</li>
            <li>Omissão voluntária permitida em todas as perguntas.</li>
            <li>Em caso de recusa, apenas a contagem anônima é registrada.</li>
          </ul>
        </div>
        <button type="button" class="button button-primary m-primary-cta" data-m-action="confirm-consent">
          ${ic('check')} Confirmou verbalmente — Abrir questionário
        </button>
        <button type="button" class="button button-outline" style="min-height:44px;border-radius:10px;color:#a64141;border-color:#edd3d3" data-m-action="register-refusal">
          ${ic('close')} Registrar recusa do cidadão
        </button>
      </div>
    `;
  }

  function renderQuizStepOptions(def, draft) {
    const ans = draft.answers;

    if (def.id === 'disability') {
      const status = ans.disabilityStatus;
      const types = ans.disabilityTypes || [];
      return `
        <div class="option-list">
          <button type="button" class="option-card ${status === 'Sim' ? 'selected' : ''}" data-m-disability-status="Sim">
            <span>Sim, é pessoa com deficiência</span>
            <span class="option-check">${status === 'Sim' ? ic('check') : ''}</span>
          </button>
          ${status === 'Sim' ? `
            <div class="sub-panel">
              <label>Selecione os tipos (múltipla escolha):</label>
              ${def.types.map(t => {
                const checked = types.includes(t);
                return `
                  <button type="button" class="option-card multi ${checked ? 'selected' : ''}" data-m-disability-type="${esc(t)}">
                    <span>${esc(t)}</span>
                    <span class="option-check">${checked ? ic('check') : ''}</span>
                  </button>
                `;
              }).join('')}
              ${types.includes('Outra') ? `
                <label for="m-disability-other">Especifique outra deficiência:</label>
                <input class="input" id="m-disability-other" data-m-text="disabilityOther" placeholder="Descreva aqui..." value="${esc(ans.disabilityOther)}" />
              ` : ''}
            </div>
          ` : ''}
          <div class="escape-divider">Seleção exclusiva</div>
          ${['Não', 'Prefiro não responder'].map(opt => `
            <button type="button" class="option-card escape ${status === opt ? 'selected' : ''}" data-m-disability-status="${esc(opt)}">
              <span>${esc(opt)}</span>
              <span class="option-check">${status === opt ? ic('check') : ''}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    if (def.id === 'municipality') {
      const val = ans.municipality;
      const query = (ans.municipalityOther || '').trim().toLocaleLowerCase('pt-BR');
      const matches = CITIES.filter(c => !query || c.toLocaleLowerCase('pt-BR').includes(query)).slice(0, 6);
      return `
        <div class="option-list">
          ${def.options.map(opt => `
            <button type="button" class="option-card ${val === opt ? 'selected' : ''}" data-m-choice="municipality" data-value="${esc(opt)}">
              <span>${esc(opt)}</span>
              <span class="option-check">${val === opt ? ic('check') : ''}</span>
            </button>
          `).join('')}
          ${val === 'Outro município' ? `
            <div class="sub-panel">
              <label for="m-city-search">Buscar ou digitar município:</label>
              <input class="input" id="m-city-search" data-m-text="municipalityOther" placeholder="Digite o nome da cidade..." value="${esc(ans.municipalityOther)}" />
              <div class="city-suggestions">
                ${matches.map(city => `<button type="button" class="city-chip" data-m-city="${esc(city)}">${esc(city)}</button>`).join('')}
              </div>
            </div>
          ` : ''}
          <div class="escape-divider">Opção de escape</div>
          ${def.escapes.map(opt => `
            <button type="button" class="option-card escape ${val === opt ? 'selected' : ''}" data-m-choice="municipality" data-value="${esc(opt)}">
              <span>${esc(opt)}</span>
              <span class="option-check">${val === opt ? ic('check') : ''}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    const currentVal = ans[def.id];
    const otherField = def.otherKey ? ans[def.otherKey] : '';
    return `
      <div class="option-list">
        ${def.options.map(opt => `
          <button type="button" class="option-card ${currentVal === opt ? 'selected' : ''}" data-m-choice="${esc(def.id)}" data-value="${esc(opt)}">
            <span>${esc(opt)}</span>
            <span class="option-check">${currentVal === opt ? ic('check') : ''}</span>
          </button>
        `).join('')}
        ${def.otherKey && currentVal === 'Outra' ? `
          <div class="sub-panel">
            <label for="m-other-input">Especifique (opcional):</label>
            <input class="input" id="m-other-input" data-m-text="${esc(def.otherKey)}" placeholder="Digite como a pessoa se identifica..." value="${esc(otherField)}" />
          </div>
        ` : ''}
        <div class="escape-divider">Opções de escape</div>
        ${def.escapes.map(opt => `
          <button type="button" class="option-card escape ${currentVal === opt ? 'selected' : ''}" data-m-choice="${esc(def.id)}" data-value="${esc(opt)}">
            <span>${esc(opt)}</span>
            <span class="option-check">${currentVal === opt ? ic('check') : ''}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderQuizReview(draft) {
    const participantRows = `
      <div class="review-row">
        <div><small>Dados protegidos do participante</small><b>${esc(draft.answers.fullName)} · ${esc(draft.answers.age)} anos · CPF ${esc(draft.answers.cpf)}</b></div>
      </div>
    `;
    const rows = QUESTION_DEFS.map((def, idx) => {
      const value = formatAnswerSummary(idx, draft.answers);
      return `
        <div class="review-row">
          <div>
            <small>${idx + 1}. ${esc(def.title)}</small>
            ${value ? `<b>${esc(value)}</b>` : `<b class="blank">Em branco (omissão voluntária)</b>`}
          </div>
          <button type="button" class="text-link" data-m-step="${idx}">Editar</button>
        </div>
      `;
    }).join('');

    return `
      <div class="m-card">
        <div class="question-eyebrow">Conferência rápida</div>
        <h2 class="question-title">Revisão das respostas</h2>
        <p class="question-help">Itens deixados em branco serão registrados como omissão voluntária, sem bloquear o envio.</p>
        <div>${participantRows}${rows}</div>
      </div>
      <div class="m-card" style="background:#f3faf7;border-color:#cde5dd">
        <p style="font-size:11px;color:#275d4d">
          ${ic('shield')} Nome, idade e CPF serão mantidos com acesso restrito e medidas de segurança. ${iState.isOnline ? 'O registro será sincronizado imediatamente.' : 'Ficará salvo na fila offline até o retorno da internet.'}
        </p>
      </div>
    `;
  }

  function renderQuizScreen() {
    const draft = activeDraft();
    if (!draft) {
      iState.screen = 'home';
      return renderHomeScreen();
    }

    const totalQ = QUESTION_DEFS.length;
    const isReview = iState.quizStep === totalQ;
    const def = isReview ? null : QUESTION_DEFS[iState.quizStep];

    const headerActions = `
      <button type="button" class="mobile-chip-btn" data-m-action="pause-draft" title="Pausar entrevista">${ic('pause')} Pausar</button>
      <button type="button" class="mobile-chip-btn danger" data-m-action="discard-active" title="Descartar a pedido do cidadão">${ic('trash')}</button>
    `;

    const stepStrip = `
      <div class="step-strip" aria-label="Navegação livre entre perguntas">
        ${QUESTION_DEFS.map((q, idx) => {
          const answered = Boolean(formatAnswerSummary(idx, draft.answers));
          return `<button type="button" class="step-pill ${iState.quizStep === idx ? 'current' : answered ? 'answered' : ''}" data-m-step="${idx}">${idx + 1}</button>`;
        }).join('')}
        <button type="button" class="step-pill ${isReview ? 'current' : ''}" data-m-step="${totalQ}" aria-label="Revisão">✓</button>
      </div>
    `;

    const bodyContent = isReview
      ? renderQuizReview(draft)
      : `
        <div class="m-card">
          <div class="question-eyebrow">Questão ${iState.quizStep + 1} de ${totalQ}</div>
          <h2 class="question-title">${esc(def.title)}</h2>
          <p class="question-help">${esc(def.help)}</p>
          ${renderQuizStepOptions(def, draft)}
        </div>
      `;

    const footerContent = isReview
      ? `
        <button type="button" class="button button-outline skip-btn" data-m-step="${totalQ - 1}">Voltar</button>
        <button type="button" class="button button-primary" data-m-action="seal-questionnaire">${ic('check')} Selar e finalizar</button>
      `
      : `
        <button type="button" class="button button-outline" data-m-action="prev-step" ${iState.quizStep === 0 ? 'disabled' : ''}>Anterior</button>
        <button type="button" class="button button-outline skip-btn" data-m-action="next-step">Pular</button>
        <button type="button" class="button button-primary" data-m-action="next-step">${iState.quizStep === totalQ - 1 ? 'Revisão' : 'Próxima'}</button>
      `;

    return `
      ${renderHeader(isReview ? 'Revisão Final' : `Pergunta ${iState.quizStep + 1} de ${totalQ}`, draft.id, headerActions)}
      <div class="mobile-body">
        ${stepStrip}
        <div class="autosave-bar">
          <span class="autosave-dot"><i></i><span id="m-autosave-time">Salvo localmente às ${esc(iState.lastSavedAt || draft.updatedAt)}</span></span>
          <span>Navegação livre</span>
        </div>
        ${bodyContent}
      </div>
      <div class="mobile-quiz-footer">${footerContent}</div>
    `;
  }

  function renderDraftsScreen() {
    const drafts = iState.persisted.drafts;
    const totalQ = QUESTION_DEFS.length;
    return `
      ${renderHeader('Rascunhos Locais', 'Entrevistas salvas no dispositivo')}
      <div class="mobile-body">
        ${drafts.length ? `<div class="m-list">
          ${drafts.map(d => `
            <div class="m-list-card">
              <div class="m-list-top">
                <div>
                  <b>${esc(d.id)} · ${countAnswered(d.answers)}/${totalQ} respondidas</b>
                  <small>${esc(d.campaignName)} · Atualizado às ${esc(d.updatedAt)}</small>
                </div>
                <span class="sync-state pending">Rascunho</span>
              </div>
              <div class="m-list-actions">
                <button type="button" class="button button-outline" style="color:#a64141;border-color:#edd3d3" data-m-action="discard-draft" data-id="${esc(d.id)}">${ic('trash')} Descartar</button>
                <button type="button" class="button button-primary" data-m-action="resume-draft" data-id="${esc(d.id)}">Retomar</button>
              </div>
            </div>
          `).join('')}
        </div>` : `
          <div class="m-card" style="text-align:center;padding:28px 16px">
            <h3>Nenhum rascunho pausado</h3>
            <p>Entrevistas pausadas ficam salvas aqui no dispositivo para retomada posterior.</p>
          </div>
        `}
      </div>
      ${renderBottomNav()}
    `;
  }

  function renderSyncScreen() {
    const queue = iState.persisted.queue;
    const pendingCount = queue.filter(q => q.status === 'Pendente' || q.status === 'Erro').length;
    const stateClass = s => ({ Pendente: 'pending', Enviando: 'sending', Sincronizado: 'synced', Erro: 'error' }[s] || 'pending');

    return `
      ${renderHeader('Fila de Sincronização', 'Envio e controle da jornada')}
      <div class="mobile-body">
        <div class="m-stats-grid">
          <div class="m-stat">
            <b>${iState.persisted.stats.syncedCount}</b>
            <small>Sincronizados (auditoria)</small>
          </div>
          <div class="m-stat">
            <b>${pendingCount}</b>
            <small>Pendentes / Erro</small>
          </div>
          <div class="m-stat">
            <b>${iState.persisted.stats.refusalsCount}</b>
            <small>Recusas anônimas</small>
          </div>
        </div>

        <div class="m-card" style="display:flex;flex-direction:column;gap:10px">
          <button type="button" class="button button-primary m-primary-cta" data-m-action="sync-now" ${(!iState.isOnline || !pendingCount || iState.syncing) ? 'disabled' : ''}>
            ${ic('refresh')} ${iState.syncing ? 'Sincronizando...' : iState.isOnline ? 'Sincronizar Agora' : 'Aguardando conexão (Offline)'}
          </button>
          <label class="switch-row">
            <span>Simular erro na próxima tentativa</span>
            <input type="checkbox" id="m-sim-error" ${iState.simulateError ? 'checked' : ''} />
          </label>
        </div>

        ${queue.length ? `<div class="m-list">
          ${queue.map(item => `
            <div class="m-list-card">
              <div class="m-list-top">
                <div>
                  <b>${esc(item.id)}</b>
                  <small>${esc(item.campaignName)} · Selado às ${esc(item.sealedAt)}</small>
                </div>
                <span class="sync-state ${stateClass(item.status)}">${esc(item.status)}</span>
              </div>
              ${item.status === 'Sincronizado'
                ? `<div class="purge-note">${ic('shield')}<span>Confirmado pelo servidor às ${esc(item.syncedAt)} — microdados das respostas apagados do dispositivo.</span></div>`
                : item.status === 'Erro'
                ? `<div class="auth-alert error" style="padding:7px 9px">${ic('alert')}<span>${esc(item.errorMessage || 'Erro de envio.')}</span></div>`
                : `<p style="font-size:10px;color:#788995">Aguardando envio seguro ao servidor central da SEDES.</p>`}
            </div>
          `).join('')}
        </div>` : `
          <div class="m-card" style="text-align:center;padding:26px 16px">
            <h3>Fila vazia</h3>
            <p>Questionários selados aparecerão aqui com os estados Pendente, Enviando, Sincronizado ou Erro.</p>
          </div>
        `}
      </div>
      ${renderBottomNav()}
    `;
  }

  function render() {
    const root = document.querySelector('#interviewer-view');
    if (!root || root.hidden) return;

    let screenHtml = '';
    if (iState.screen === 'login') screenHtml = renderLoginScreen();
    else if (iState.screen === 'pin') screenHtml = renderPinScreen();
    else if (iState.screen === 'setup') screenHtml = renderSetupScreen();
    else if (iState.screen === 'participant') screenHtml = renderParticipantScreen();
    else if (iState.screen === 'consent') screenHtml = renderConsentScreen();
    else if (iState.screen === 'quiz') screenHtml = renderQuizScreen();
    else if (iState.screen === 'drafts') screenHtml = renderDraftsScreen();
    else if (iState.screen === 'sync') screenHtml = renderSyncScreen();
    else screenHtml = renderHomeScreen();

    root.innerHTML = `<div class="mobile-device">${renderStatusBar()}${screenHtml}</div>`;
  }

  /* ==========================================================================
     EVENTOS DO MÓDULO ENTREVISTADOR
     ========================================================================== */
  document.addEventListener('click', event => {
    const root = document.querySelector('#interviewer-view');
    if (!root || root.hidden || !root.contains(event.target)) return;

    const navBtn = event.target.closest('[data-m-nav]');
    if (navBtn) {
      iState.screen = navBtn.dataset.mNav;
      render();
      return;
    }

    const pinDigit = event.target.closest('[data-m-pin]');
    if (pinDigit) {
      if (iState.pinInput.length < 4) {
        iState.pinInput += pinDigit.dataset.mPin;
        iState.pinError = '';
        if (iState.pinInput.length === 4) {
          if (iState.pinInput === iState.persisted.registeredUser?.pin) {
            iState.unlocked = true;
            iState.pinInput = '';
            iState.screen = 'home';
            toast('Acesso rápido desbloqueado.');
          } else {
            iState.pinError = 'PIN incorreto. Tente novamente.';
            iState.pinInput = '';
          }
        }
        render();
      }
      return;
    }

    const stepBtn = event.target.closest('[data-m-step]');
    if (stepBtn) {
      iState.quizStep = Number(stepBtn.dataset.mStep);
      touchActiveDraft();
      render();
      return;
    }

    const choiceBtn = event.target.closest('[data-m-choice]');
    if (choiceBtn) {
      const draft = activeDraft();
      if (!draft) return;
      const field = choiceBtn.dataset.mChoice;
      const val = choiceBtn.dataset.value;
      const def = QUESTION_DEFS.find(q => q.id === field);

      if (draft.answers[field] === val) {
        draft.answers[field] = '';
      } else {
        draft.answers[field] = val;
      }

      if (def?.escapes?.includes(draft.answers[field]) || draft.answers[field] !== 'Outra') {
        if (def?.otherKey) draft.answers[def.otherKey] = '';
      }
      if (field === 'municipality' && draft.answers.municipality !== 'Outro município') {
        draft.answers.municipalityOther = '';
      }

      touchActiveDraft();
      render();
      return;
    }

    const disStatusBtn = event.target.closest('[data-m-disability-status]');
    if (disStatusBtn) {
      const draft = activeDraft();
      if (!draft) return;
      const val = disStatusBtn.dataset.mDisabilityStatus;
      draft.answers.disabilityStatus = draft.answers.disabilityStatus === val ? '' : val;

      if (draft.answers.disabilityStatus !== 'Sim') {
        draft.answers.disabilityTypes = [];
        draft.answers.disabilityOther = '';
      }
      touchActiveDraft();
      render();
      return;
    }

    const disTypeBtn = event.target.closest('[data-m-disability-type]');
    if (disTypeBtn) {
      const draft = activeDraft();
      if (!draft) return;
      const type = disTypeBtn.dataset.mDisabilityType;
      const list = draft.answers.disabilityTypes || [];
      if (list.includes(type)) {
        draft.answers.disabilityTypes = list.filter(t => t !== type);
        if (type === 'Outra') draft.answers.disabilityOther = '';
      } else {
        draft.answers.disabilityTypes = [...list, type];
      }
      touchActiveDraft();
      render();
      return;
    }

    const cityChip = event.target.closest('[data-m-city]');
    if (cityChip) {
      const draft = activeDraft();
      if (!draft) return;
      draft.answers.municipalityOther = cityChip.dataset.mCity;
      touchActiveDraft();
      render();
      return;
    }

    const actionBtn = event.target.closest('[data-m-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.mAction;
    const id = actionBtn.dataset.id;

    if (action === 'back-launcher') {
      window.SedesPortal?.enterMode('launcher');
      return;
    }
    if (action === 'toggle-network') {
      setOnlineState(!iState.isOnline);
      return;
    }
    if (action === 'pin-backspace') {
      iState.pinInput = iState.pinInput.slice(0, -1);
      render();
      return;
    }
    if (action === 'biometric-unlock') {
      if (!iState.persisted.registeredUser?.biometrics) return;
      iState.unlocked = true;
      iState.pinInput = '';
      iState.pinError = '';
      iState.screen = 'home';
      toast('Desbloqueado via biometria local.');
      render();
      return;
    }
    if (action === 'switch-interviewer') {
      iState.unlocked = false;
      iState.pinInput = '';
      iState.screen = 'login';
      render();
      return;
    }
    if (action === 'lock-screen') {
      iState.unlocked = false;
      iState.pinInput = '';
      iState.pinError = '';
      iState.screen = 'pin';
      render();
      return;
    }
    if (action === 'start-consent') {
      iState.participant = { fullName: '', age: '', cpf: '' };
      iState.screen = 'participant';
      render();
      return;
    }
    if (action === 'confirm-consent') {
      createDraft();
      iState.screen = 'quiz';
      render();
      return;
    }
    if (action === 'register-refusal') {
      iState.persisted.stats.refusalsCount += 1;
      savePersistedAsync();
      iState.screen = 'home';
      toast('Recusa contabilizada de forma anônima.');
      render();
      return;
    }
    if (action === 'prev-step') {
      if (iState.quizStep > 0) iState.quizStep -= 1;
      touchActiveDraft();
      render();
      return;
    }
    if (action === 'next-step') {
      if (iState.quizStep < QUESTION_DEFS.length) iState.quizStep += 1;
      touchActiveDraft();
      render();
      return;
    }
    if (action === 'pause-draft') {
      touchActiveDraft();
      iState.activeDraftId = null;
      iState.screen = 'drafts';
      toast('Entrevista pausada e salva nos rascunhos locais.');
      render();
      return;
    }
    if (action === 'resume-draft') {
      const target = iState.persisted.drafts.find(d => d.id === id);
      if (!target) return;
      iState.activeDraftId = target.id;
      iState.quizStep = target.step || 0;
      iState.lastSavedAt = target.updatedAt;
      iState.screen = 'quiz';
      render();
      return;
    }
    if (action === 'discard-active') {
      if (!window.confirm('Descartar este rascunho a pedido do cidadão? Os dados serão apagados.')) return;
      iState.persisted.drafts = iState.persisted.drafts.filter(d => d.id !== iState.activeDraftId);
      iState.activeDraftId = null;
      savePersistedAsync();
      iState.screen = 'home';
      toast('Rascunho descartado.');
      render();
      return;
    }
    if (action === 'discard-draft') {
      if (!window.confirm('Descartar este rascunho?')) return;
      iState.persisted.drafts = iState.persisted.drafts.filter(d => d.id !== id);
      savePersistedAsync();
      render();
      toast('Rascunho descartado.');
      return;
    }
    if (action === 'seal-questionnaire') {
      sealActiveDraft();
      return;
    }
    if (action === 'sync-now') {
      runSyncQueue();
      return;
    }
  });

  document.addEventListener('input', event => {
    const root = document.querySelector('#interviewer-view');
    if (!root || root.hidden || !root.contains(event.target)) return;

    if (event.target.id === 'm-cpf') {
      event.target.value = formatCpf(event.target.value);
      iState.participant.cpf = event.target.value;
      return;
    }
    if (event.target.id === 'm-full-name') {
      iState.participant.fullName = event.target.value;
      return;
    }
    if (event.target.id === 'm-age') {
      iState.participant.age = event.target.value;
      return;
    }

    const field = event.target.dataset.mText;
    if (!field) return;
    const draft = activeDraft();
    if (!draft) return;
    draft.answers[field] = event.target.value;
    touchActiveDraft();

    if (field === 'municipalityOther') {
      const container = root.querySelector('.city-suggestions');
      if (container) {
        const q = event.target.value.trim().toLocaleLowerCase('pt-BR');
        const matches = CITIES.filter(c => !q || c.toLocaleLowerCase('pt-BR').includes(q)).slice(0, 6);
        container.innerHTML = matches.map(city => `<button type="button" class="city-chip" data-m-city="${esc(city)}">${esc(city)}</button>`).join('');
      }
    }
  });

  document.addEventListener('change', event => {
    const root = document.querySelector('#interviewer-view');
    if (!root || root.hidden || !root.contains(event.target)) return;

    if (event.target.id === 'm-campaign') {
      const camp = CAMPAIGNS.find(c => c.id === event.target.value) || CAMPAIGNS[0];
      const postSelect = root.querySelector('#m-post');
      if (postSelect) {
        postSelect.innerHTML = camp.posts.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
      }
    }
    if (event.target.id === 'm-sim-error') {
      iState.simulateError = event.target.checked;
    }
  });

  document.addEventListener('submit', event => {
    const root = document.querySelector('#interviewer-view');
    if (!root || root.hidden || !root.contains(event.target)) return;

    if (event.target.id === 'm-participant-form') {
      event.preventDefault();
      const data = new FormData(event.target);
      const fullName = String(data.get('fullName') || '').trim();
      const age = Number(data.get('age'));
      const cpfDigits = String(data.get('cpf') || '').replace(/\D/g, '');
      if (fullName.length < 5) {
        iState.loginError = '';
        toast('Informe o nome completo do participante.');
        return;
      }
      if (!Number.isInteger(age) || age < 1 || age > 120) {
        toast('Informe uma idade válida.');
        return;
      }
      if (cpfDigits.length !== 11) {
        toast('Informe um CPF válido com 11 dígitos.');
        return;
      }
      iState.participant = { fullName, age: String(age), cpf: formatCpf(cpfDigits) };
      iState.screen = 'consent';
      render();
      return;
    }

    if (event.target.id === 'm-login-form') {
      event.preventDefault();
      if (!iState.isOnline) {
        iState.loginError = 'O primeiro acesso exige conexão com a internet. Ative o modo Online no topo.';
        render();
        return;
      }
      const data = new FormData(event.target);
      const identity = String(data.get('identity') || '').trim();
      const password = String(data.get('password') || '').trim();
      const pin = String(data.get('pin') || '').replace(/\D/g, '');
      const biometrics = Boolean(data.get('biometrics'));

      if (!identity || !password) {
        iState.loginError = 'Informe seu e-mail institucional/matrícula e senha.';
        render();
        return;
      }
      if (pin.length !== 4) {
        iState.loginError = 'Defina um PIN numérico de exatamente 4 dígitos.';
        render();
        return;
      }

      const rawName = identity.split('@')[0].replace(/[._-]+/g, ' ').trim();
      const displayName = rawName
        ? rawName.replace(/\b\w/g, c => c.toUpperCase())
        : 'Entrevistador SEDES';

      iState.persisted.registeredUser = { name: displayName, identity, pin, biometrics };
      iState.unlocked = true;
      iState.loginError = '';
      savePersistedAsync();
      iState.screen = 'setup';
      toast('Login realizado. Modo offline habilitado com PIN.');
      render();
      return;
    }

    if (event.target.id === 'm-setup-form') {
      event.preventDefault();
      const data = new FormData(event.target);
      const camp = CAMPAIGNS.find(c => c.id === data.get('campaignId')) || CAMPAIGNS[0];
      const postName = String(data.get('postName') || camp.posts[0]);
      iState.persisted.context = {
        campaignId: camp.id,
        campaignName: camp.name,
        postName
      };
      savePersistedAsync();
      iState.screen = 'home';
      toast('Campanha e posto salvos em cache local.');
      render();
    }
  });

  window.addEventListener('online', () => setOnlineState(true));
  window.addEventListener('offline', () => setOnlineState(false));

  window.SedesInterviewer = {
    mount,
    _state: iState
  };
})();
