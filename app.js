const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

/* ==========================================================================
   1. ARQUITETURA DE PERFIS, PERMISSÕES E NAVEGAÇÃO (RBAC)
   ========================================================================== */
const SESSION_STORAGE_KEY = 'sedes_observatorio_session_v1';
const PORTAL_MODE_KEY = 'sedes_portal_mode_v1';

const ROLES = {
  admin: {
    id: 'admin',
    name: 'Carla Mendes',
    greeting: 'Carla',
    initials: 'CM',
    roleLabel: 'Administradora SEDES',
    pageTitle: 'Painel administrativo | Observatório SEDES',
    envLabel: 'Perfil Administrador',
    demoNote: 'Protótipo navegável · Os nomes e números exibidos são dados fictícios para demonstração.',
    permissions: {
      canViewNonAnonymized: true,
      canManageUsers: true,
      canReviewQuality: true,
      canManageCycles: true,
      canManageQuestionnaires: true,
      canManageLinks: true
    },
    allowedPages: ['overview', 'analytics', 'ask', 'collection', 'users', 'records', 'cycles', 'questionnaires', 'links']
  },
  member: {
    id: 'member',
    name: 'Rafael Oliveira',
    greeting: 'Rafael',
    initials: 'RO',
    roleLabel: 'Membro da SEDES',
    pageTitle: 'Painel Membro SEDES | Observatório SEDES',
    envLabel: 'Perfil Membro SEDES',
    demoNote: 'Protótipo navegável · Os nomes e números exibidos são dados fictícios para demonstração.',
    permissions: {
      canViewNonAnonymized: false,
      canManageUsers: false,
      canReviewQuality: false,
      canManageCycles: false,
      canManageQuestionnaires: false,
      canManageLinks: false
    },
    allowedPages: ['overview', 'analytics', 'ask', 'collection']
  }
};

const NAV_GROUPS = [
  {
    label: 'MENU PRINCIPAL',
    items: [
      { page: 'overview', icon: 'grid', label: 'Visão geral' }
    ]
  },
  {
    label: 'ANÁLISE',
    items: [
      { page: 'analytics', icon: 'chart', label: 'Análise de dados' },
      { page: 'ask', icon: 'chat', label: 'Pergunte aos dados', tag: 'IA' }
    ]
  },
  {
    labelByRole: { admin: 'GESTÃO DO SISTEMA', member: 'BASE DE DADOS' },
    items: [
      { page: 'collection', icon: 'database', label: 'Coleta de Dados' },
      { page: 'users', icon: 'users', label: 'Usuários', counterId: 'nav-user-count', permission: 'canManageUsers' },
      { page: 'records', icon: 'shield', label: 'Qualidade dos dados', counterId: 'nav-record-count', permission: 'canReviewQuality' },
      { page: 'cycles', icon: 'calendar', label: 'Ciclos de pesquisa', permission: 'canManageCycles' },
      { page: 'questionnaires', icon: 'clipboard', label: 'Questionários', counterId: 'nav-approval-count', counterClass: 'nav-counter-warm', permission: 'canManageQuestionnaires' },
      { page: 'links', icon: 'link', label: 'Formulários externos', permission: 'canManageLinks' }
    ]
  }
];

const pageNames = {
  overview: 'Visão geral',
  analytics: 'Análise de dados',
  ask: 'Pergunte aos dados',
  collection: 'Coleta de Dados',
  users: 'Usuários',
  records: 'Qualidade dos dados',
  cycles: 'Ciclos de pesquisa',
  questionnaires: 'Questionários',
  links: 'Formulários externos'
};

/* ==========================================================================
   2. ESTADO DA APLICAÇÃO E DADOS DEMONSTRATIVOS
   ========================================================================== */
const state = {
  portalMode: 'launcher',
  auth: {
    authenticated: false,
    role: null,
    cpf: '',
    screen: 'login',
    loginCpf: '',
    error: '',
    showPassword: false,
    forgotCpf: '',
    forgotEmail: '',
    forgotSubmitted: false,
    forgotError: ''
  },
  page: 'overview',
  intervalDays: '',
  userQuery: '',
  userRole: 'all',
  userStatus: 'all',
  recordQuery: '',
  recordType: 'all',
  collectionApplied: {},
  analyticsApplied: {},
  databaseMeta: {
    source: 'Base demonstrativa do Observatório',
    updatedAt: '28 nov 2026, 09:42',
    reference: 'Ciclo Censitário 2026'
  },
  approvalFilter: 'pending',
  users: [
    { id: 'u1', name: 'Carla Mendes', email: 'carla.mendes@sedes.ba.gov.br', profile: 'Administrador da SEDES', active: true, last: 'Hoje, 09:42', initials: 'CM' },
    { id: 'u2', name: 'Rafael Oliveira', email: 'rafael.oliveira@sedes.ba.gov.br', profile: 'Membro da SEDES', active: true, last: 'Hoje, 08:15', initials: 'RO' },
    { id: 'u3', name: 'Joana Santos', email: 'joana.santos@sedes.ba.gov.br', profile: 'Entrevistador', active: true, last: 'Ontem, 16:28', initials: 'JS' },
    { id: 'u4', name: 'Marcos Lima', email: 'marcos.lima@sedes.ba.gov.br', profile: 'Entrevistador', active: true, last: 'Ontem, 14:06', initials: 'ML' },
    { id: 'u5', name: 'Ana Ribeiro', email: 'ana.ribeiro@sedes.ba.gov.br', profile: 'Membro da SEDES', active: true, last: '18 nov, 11:32', initials: 'AR' },
    { id: 'u6', name: 'Paulo Santana', email: 'paulo.santana@sedes.ba.gov.br', profile: 'Entrevistador', active: false, last: '03 nov, 10:17', initials: 'PS' },
    { id: 'u7', name: 'Lívia Costa', email: 'livia.costa@sedes.ba.gov.br', profile: 'Entrevistador', active: true, last: '17 nov, 15:50', initials: 'LC' }
  ],
  records: [
    { id: 'R-02841', name: 'Registro demonstrativo 01', cpf: '000.000.000-00', type: 'Possível duplicidade', date: '22 nov 2026', neighborhood: 'Centro', reason: 'CPF já associado a uma entrevista no mesmo ciclo.', status: 'pending' },
    { id: 'R-02837', name: 'Registro demonstrativo 02', cpf: '000.000.000-00', type: 'Inconsistência de dados', date: '21 nov 2026', neighborhood: 'Santa Terezinha', reason: 'Faixa etária e escolaridade informadas precisam de conferência.', status: 'pending' },
    { id: 'R-02819', name: 'Registro demonstrativo 03', cpf: '000.000.000-00', type: 'Preenchimento incompleto', date: '20 nov 2026', neighborhood: 'Jardim Petrolar', reason: 'Há campos sem resposta. Verifique se a omissão foi voluntária.', status: 'pending' },
    { id: 'R-02798', name: 'Registro demonstrativo 04', cpf: '000.000.000-00', type: 'Possível duplicidade', date: '18 nov 2026', neighborhood: 'Alagoinhas Velha', reason: 'Foram encontrados dados semelhantes em outro registro.', status: 'pending' }
  ],
  cycles: [
    { id: 'c1', name: 'Ciclo Censitário 2026', period: '2026–2027', status: 'Ativo', start: '01/01/2026', end: '31/12/2027' },
    { id: 'c0', name: 'Ciclo Censitário 2024', period: '2024–2025', status: 'Encerrado', start: '01/01/2024', end: '31/12/2025' },
    { id: 'c-1', name: 'Ciclo Censitário 2022', period: '2022–2023', status: 'Encerrado', start: '01/01/2022', end: '31/12/2023' }
  ],
  questionnaires: [
    { id: 'q1', title: 'Questionário censitário — perfil demográfico', summary: 'Inclusão de uma pergunta sobre município de residência e ajuste nas opções de escolaridade.', requester: 'Rafael Oliveira', profile: 'Membro da SEDES', date: '22 nov 2026', version: 'v1.4 → v1.5', changes: ['Novo campo: município de residência', 'Atualização das opções de escolaridade', 'Ajuste de texto de ajuda'], status: 'pending' },
    { id: 'q2', title: 'Formulário temático — evento comunitário', summary: 'Revisão do texto de apresentação e das opções de identificação de gênero.', requester: 'Ana Ribeiro', profile: 'Membro da SEDES', date: '20 nov 2026', version: 'v1.1 → v1.2', changes: ['Texto introdutório revisado', 'Opção “Pessoa não binária” incluída', 'Campo de autodeclaração atualizado'], status: 'pending' }
  ],
  links: [
    { title: 'Pesquisa temática — demonstração', code: 'DEMO-7K2P', created: '21 nov 2026', status: 'Ativo' },
    { title: 'Levantamento comunitário — demonstração', code: 'DEMO-4M9A', created: '18 nov 2026', status: 'Ativo' }
  ],
  database: [
    { id: 'BD-001', name: 'Pessoa demonstrativa 01', cpf: '000.000.000-01', neighborhood: 'Centro', district: 'Sede', territory: 'Urbana', age: '25 a 29 anos', race: 'Parda', gender: 'Homem cisgênero', orientation: 'Gay', education: 'Ensino Médio completo', income: '1 a 2 salários mínimos', disability: 'Não', streetSituation: 'Não', cycle: '2026' },
    { id: 'BD-002', name: 'Pessoa demonstrativa 02', cpf: '000.000.000-02', neighborhood: 'Santa Terezinha', district: 'Sede', territory: 'Urbana', age: '60 anos ou mais', race: 'Preta', gender: 'Mulher cisgênero', orientation: 'Prefiro não responder', education: 'Ensino Fundamental incompleto', income: 'Até 1 salário mínimo', disability: 'Física', streetSituation: 'Sim', cycle: '2026' },
    { id: 'BD-003', name: 'Pessoa demonstrativa 03', cpf: '000.000.000-03', neighborhood: 'Jardim Petrolar', district: 'Sede', territory: 'Urbana', age: '18 a 24 anos', race: 'Branca', gender: 'Pessoa não binária', orientation: 'Bissexual', education: 'Ensino Superior incompleto', income: '1 a 2 salários mínimos', disability: 'Não', streetSituation: 'Não', cycle: '2026' },
    { id: 'BD-004', name: 'Pessoa demonstrativa 04', cpf: '000.000.000-04', neighborhood: 'Alagoinhas Velha', district: 'Sede', territory: 'Urbana', age: '40 a 49 anos', race: 'Indígena', gender: 'Mulher trans', orientation: 'Lésbica', education: 'Ensino Médio completo', income: '2 a 5 salários mínimos', disability: 'Visual', streetSituation: 'Sim', cycle: '2024' },
    { id: 'BD-005', name: 'Pessoa demonstrativa 05', cpf: '000.000.000-05', neighborhood: 'Barreiro', district: 'Rural', territory: 'Rural', age: '30 a 39 anos', race: 'Parda', gender: 'Homem trans', orientation: 'Pansexual', education: 'Ensino Fundamental completo', income: 'Até 1 salário mínimo', disability: 'Não', streetSituation: 'Não', cycle: '2026' },
    { id: 'BD-006', name: 'Pessoa demonstrativa 06', cpf: '000.000.000-06', neighborhood: 'Centro', district: 'Sede', territory: 'Urbana', age: '50 a 59 anos', race: 'Preta', gender: 'Mulher cisgênero', orientation: 'Heterossexual', education: 'Ensino Fundamental completo', income: '1 a 2 salários mínimos', disability: 'Auditiva', streetSituation: 'Não', cycle: '2026' },
    { id: 'BD-007', name: 'Pessoa demonstrativa 07', cpf: '000.000.000-07', neighborhood: 'Santa Terezinha', district: 'Sede', territory: 'Urbana', age: '25 a 29 anos', race: 'Branca', gender: 'Homem cisgênero', orientation: 'Heterossexual', education: 'Ensino Superior completo', income: '2 a 5 salários mínimos', disability: 'Não', streetSituation: 'Não', cycle: '2026' },
    { id: 'BD-008', name: 'Pessoa demonstrativa 08', cpf: '000.000.000-08', neighborhood: 'Jardim Petrolar', district: 'Sede', territory: 'Urbana', age: 'Até 17 anos', race: 'Parda', gender: 'Mulher cisgênero', orientation: 'Prefiro não responder', education: 'Ensino Fundamental incompleto', income: 'Prefiro não responder', disability: 'Não', streetSituation: 'Não', cycle: '2026' },
    { id: 'BD-009', name: 'Pessoa demonstrativa 09', cpf: '000.000.000-09', neighborhood: 'Alagoinhas Velha', district: 'Rural', territory: 'Rural', age: '40 a 49 anos', race: 'Preta', gender: 'Pessoa não binária', orientation: 'Bissexual', education: 'Ensino Médio incompleto', income: 'Até 1 salário mínimo', disability: 'Psicossocial', streetSituation: 'Sim', cycle: '2026' },
    { id: 'BD-010', name: 'Pessoa demonstrativa 10', cpf: '000.000.000-10', neighborhood: 'Barreiro', district: 'Rural', territory: 'Rural', age: '18 a 24 anos', race: 'Indígena', gender: 'Homem cisgênero', orientation: 'Gay', education: 'Ensino Médio completo', income: '1 a 2 salários mínimos', disability: 'Não', streetSituation: 'Não', cycle: '2026' }
  ]
};

const filterOptions = {
  age: ['Até 17 anos', '18 a 24 anos', '25 a 29 anos', '30 a 39 anos', '40 a 49 anos', '50 a 59 anos', '60 anos ou mais'],
  gender: ['Mulher cisgênero', 'Homem cisgênero', 'Mulher trans', 'Homem trans', 'Pessoa não binária'],
  race: ['Preta', 'Parda', 'Branca', 'Amarela', 'Indígena'],
  education: ['Não estudei', 'Ensino Fundamental incompleto', 'Ensino Fundamental completo', 'Ensino Médio incompleto', 'Ensino Médio completo', 'Ensino Superior incompleto', 'Ensino Superior completo', 'Pós-graduação'],
  orientation: ['Lésbica', 'Gay', 'Bissexual', 'Pansexual', 'Assexual', 'Heterossexual', 'Prefiro não responder'],
  neighborhood: ['Centro', 'Santa Terezinha', 'Jardim Petrolar', 'Alagoinhas Velha', 'Barreiro'],
  district: ['Sede', 'Rural'],
  territory: ['Urbana', 'Rural'],
  income: ['Até 1 salário mínimo', '1 a 2 salários mínimos', '2 a 5 salários mínimos', 'Prefiro não responder'],
  disability: ['Não', 'Física', 'Auditiva', 'Visual', 'Intelectual', 'Psicossocial', 'Múltipla', 'Prefiro não responder'],
  streetSituation: ['Sim', 'Não', 'Prefiro não responder']
};

function extendDemoDatabase(startId, amount) {
  let seed = 78421;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const choose = (values) => {
    const total = values.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = random() * total;
    for (const [value, weight] of values) {
      roll -= weight;
      if (roll < 0) return value;
    }
    return values[values.length - 1][0];
  };
  const weightedOptions = (key, weights) => filterOptions[key].map((value, index) => [value, weights[index] ?? 1]);
  const rows = [];
  for (let offset = 0; offset < amount; offset++) {
    const idNumber = startId + offset + 1;
    const territory = random() < 0.82 ? 'Urbana' : 'Rural';
    const neighborhood = territory === 'Urbana'
      ? choose([['Centro', 30], ['Santa Terezinha', 23], ['Jardim Petrolar', 21], ['Alagoinhas Velha', 18], ['Barreiro', 8]])
      : choose([['Barreiro', 43], ['Alagoinhas Velha', 31], ['Centro', 10], ['Santa Terezinha', 9], ['Jardim Petrolar', 7]]);
    const age = choose(weightedOptions('age', [7, 15, 16, 22, 17, 13, 10]));
    const race = choose(weightedOptions('race', [15, 42, 31, 3, 9]));
    const gender = choose(weightedOptions('gender', [49, 45, 2, 1, 3]));
    const education = choose(weightedOptions('education', [5, 13, 12, 15, 27, 10, 15, 3]));
    const orientation = choose(weightedOptions('orientation', [4, 8, 7, 3, 2, 69, 7]));
    const disability = choose(weightedOptions('disability', [86, 5, 2, 2, 1, 2, 1, 1]));
    const income = choose(weightedOptions('income', [35, 43, 17, 5]));
    const streetSituation = choose(weightedOptions('streetSituation', [3, 95, 2]));
    rows.push({
      id: `BD-${String(idNumber).padStart(3, '0')}`,
      name: `Pessoa demonstrativa ${String(idNumber).padStart(3, '0')}`,
      cpf: `000.000.${String(idNumber % 1000).padStart(3, '0')}-${String((idNumber * 7) % 100).padStart(2, '0')}`,
      neighborhood,
      district: territory === 'Urbana' ? 'Sede' : 'Rural',
      territory,
      age,
      race,
      gender,
      orientation,
      education,
      income,
      disability,
      streetSituation,
      cycle: random() < 0.9 ? '2026' : '2024'
    });
  }
  return rows;
}

state.database.push(...extendDemoDatabase(state.database.length, 350 - state.database.length));
state.databaseMeta.source = `Base fictícia de demonstração · ${state.database.length} registros`;

let privateDataTimer = null;

/* ==========================================================================
   3. FUNÇÕES UTILITÁRIAS E GUARDAS DE ACESSO
   ========================================================================== */
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function stripDigits(value) {
  return String(value ?? '').replace(/\D/g, '').slice(0, 11);
}

function formatCpf(value) {
  const d = stripDigits(value);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function currentRole() {
  return state.auth.role ? ROLES[state.auth.role] : null;
}

function hasPermission(permission) {
  const role = currentRole();
  return Boolean(role && role.permissions[permission]);
}

function canAccessPage(page) {
  const role = currentRole();
  return Boolean(role && role.allowedPages.includes(page));
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toLocaleUpperCase('pt-BR') || '').join('');
}

/* ==========================================================================
   4. AUTENTICAÇÃO E SESSÃO (LOGIN ÚNICO + ESQUECEU A SENHA)
   ========================================================================== */
function saveSession() {
  if (!state.auth.authenticated || !state.auth.role) {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
    role: state.auth.role,
    cpf: state.auth.cpf
  }));
}

function renderLauncherView() {
  const launcher = $('#launcher-view');
  launcher.innerHTML = `
    <div class="launcher-card">
      <div class="launcher-brand">
        <span class="brand-mark"><span></span><span></span><span></span><span></span></span>
        <span class="brand-copy"><strong>observatório</strong><small>SEDES · ALAGOINHAS</small></span>
      </div>
      <div class="eyebrow">OBSERVATÓRIO DE DADOS SEDES</div>
      <h1>Selecione o módulo de acesso</h1>
      <p>Escolha o fluxo de entrevista em campo, o painel institucional ou a pesquisa temática externa.</p>
      <div class="launcher-actions">
        <button type="button" class="launcher-option interviewer" data-action="enter-interviewer">
          <span class="launcher-option-icon">${icon('smartphone')}</span>
          <span class="launcher-option-copy">
            <strong>Fluxo do Entrevistador</strong>
            <small>Aplicativo para coleta de dados em campo</small>
          </span>
          ${icon('chevron')}
        </button>
        <button type="button" class="launcher-option panel-btn" data-action="enter-panel">
          <span class="launcher-option-icon">${icon('grid')}</span>
          <span class="launcher-option-copy">
            <strong>Painel Institucional</strong>
            <small>Login para Membro da SEDES e Administrador</small>
          </span>
          ${icon('chevron')}
        </button>
        <button type="button" class="launcher-option forms-btn" data-action="enter-external-forms">
          <span class="launcher-option-icon">${icon('clipboard')}</span>
          <span class="launcher-option-copy">
            <strong>Formulário eletrônico externo</strong>
            <small>Pesquisa temática anônima · versão desktop ou mobile</small>
          </span>
          ${icon('chevron')}
        </button>
      </div>
    </div>
  `;
}

function enterMode(mode) {
  state.portalMode = mode;
  sessionStorage.setItem(PORTAL_MODE_KEY, mode);
  renderPortal();
}

function renderPortal() {
  const launcher = $('#launcher-view');
  const authView = $('#auth-view');
  const appShell = $('#app-shell');
  const interviewerView = $('#interviewer-view');
  const externalFormsView = $('#external-forms-view');

  if (state.portalMode === 'launcher') {
    launcher.hidden = false;
    authView.hidden = true;
    appShell.hidden = true;
    interviewerView.hidden = true;
    externalFormsView.hidden = true;
    document.title = 'Observatório SEDES · Alagoinhas';
    renderLauncherView();
    return;
  }

  launcher.hidden = true;

  if (state.portalMode === 'interviewer') {
    authView.hidden = true;
    appShell.hidden = true;
    interviewerView.hidden = false;
    document.title = 'Entrevistador Mobile | Observatório SEDES';
    window.SedesInterviewer?.mount();
    return;
  }

  if (state.portalMode === 'external-forms') {
    authView.hidden = true;
    appShell.hidden = true;
    interviewerView.hidden = true;
    externalFormsView.hidden = false;
    document.title = 'Pesquisa de diversidade e cidadania · SEDES';
    window.SedesExternalForms?.mount();
    return;
  }

  interviewerView.hidden = true;
  externalFormsView.hidden = true;
  renderAuthenticatedApp();
}

function restoreSession() {
  try {
    const savedMode = sessionStorage.getItem(PORTAL_MODE_KEY);
    if (savedMode === 'panel' || savedMode === 'interviewer' || savedMode === 'external-forms' || savedMode === 'launcher') {
      state.portalMode = savedMode;
    }
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && ROLES[saved.role]) {
      state.auth.authenticated = true;
      state.auth.role = saved.role;
      state.auth.cpf = saved.cpf || '';
    }
  } catch {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

function renderAuthView() {
  const authView = $('#auth-view');
  const appShell = $('#app-shell');

  if (state.auth.authenticated && currentRole()) {
    authView.hidden = true;
    appShell.hidden = false;
    return;
  }

  authView.hidden = false;
  appShell.hidden = true;
  document.title = state.auth.screen === 'forgot'
    ? 'Recuperar senha | Observatório SEDES'
    : 'Acesso | Observatório SEDES';

  const isForgot = state.auth.screen === 'forgot';

  authView.innerHTML = `
    <div class="auth-card">
      <aside class="auth-aside">
        <div class="brand">
          <span class="brand-mark"><span></span><span></span><span></span><span></span></span>
          <span class="brand-copy"><strong>observatório</strong><small>SEDES · ALAGOINHAS</small></span>
        </div>
        <span class="auth-aside-badge">${icon('shield')} Acesso institucional unificado</span>
        <h1>Observatório de Dados SEDES</h1>
        <p>Portal integrado de inteligência social, análise territorial e gestão de indicadores da Secretaria de Desenvolvimento Social de Alagoinhas.</p>
        <div class="auth-roles">
          <div class="auth-role-item">
            <span class="auth-role-icon">${icon('chart')}</span>
            <div>
              <b>Membro da SEDES</b>
              <small>Consulta indicadores, análises gráficas, assistente IA e base estatística.</small>
            </div>
          </div>
          <div class="auth-role-item">
            <span class="auth-role-icon gold">${icon('lock')}</span>
            <div>
              <b>Administrador SEDES</b>
              <small>Governança completa: usuários, qualidade dos dados, ciclos, questionários e base integral.</small>
            </div>
          </div>
        </div>
        <div class="auth-demo-box">
          <b>Credenciais de demonstração</b>
          <div>Membro da SEDES: qualquer CPF (11 dígitos) + senha <code>12</code></div>
          <div>Administrador: qualquer CPF (11 dígitos) + senha <code>34</code></div>
        </div>
      </aside>

      <section class="auth-panel">
        ${isForgot ? renderForgotPasswordPanel() : renderLoginPanel()}
        <div class="auth-footer">
          <span>Observatório SEDES · Alagoinhas, BA</span>
          <span>Conformidade LGPD</span>
        </div>
      </section>
    </div>
  `;
}

function renderLoginPanel() {
  return `
    <button type="button" class="auth-back" data-action="back-to-launcher">${icon('arrow-left')} Voltar à tela inicial</button>
    <div class="auth-panel-head">
      <div class="eyebrow">AUTENTICAÇÃO</div>
      <h2>Entrar no sistema</h2>
      <p>Informe seu CPF e senha para ser direcionado ao painel correspondente ao seu perfil.</p>
    </div>
    <form id="login-form" class="auth-form" novalidate>
      <div class="auth-field">
        <label class="field-label" for="login-cpf">CPF</label>
        <input
          class="input"
          id="login-cpf"
          name="cpf"
          type="text"
          inputmode="numeric"
          autocomplete="username"
          maxlength="14"
          placeholder="000.000.000-00"
          value="${escapeHtml(state.auth.loginCpf)}"
          required
        />
      </div>
      <div class="auth-field">
        <label class="field-label" for="login-password">Senha</label>
        <div class="password-wrap">
          <input
            class="input"
            id="login-password"
            name="password"
            type="${state.auth.showPassword ? 'text' : 'password'}"
            autocomplete="current-password"
            placeholder="Digite sua senha"
            required
          />
          <button
            type="button"
            class="password-toggle"
            data-action="toggle-password"
            aria-label="${state.auth.showPassword ? 'Ocultar senha' : 'Mostrar senha'}"
          >${icon(state.auth.showPassword ? 'eye-off' : 'eye')}</button>
        </div>
      </div>
      <div class="auth-options">
        <span class="auth-hint">Use 12 (Membro) ou 34 (Admin)</span>
        <button type="button" class="text-link" data-action="open-forgot-password">Esqueceu a senha?</button>
      </div>
      ${state.auth.error ? `<div class="auth-alert error" role="alert">${icon('alert')}<span>${escapeHtml(state.auth.error)}</span></div>` : ''}
      <button type="submit" class="button button-primary auth-submit">${icon('lock')} Entrar no painel</button>
    </form>
  `;
}

function renderForgotPasswordPanel() {
  if (state.auth.forgotSubmitted) {
    return `
      <button type="button" class="auth-back" data-action="back-to-login">${icon('arrow-left')} Voltar para o login</button>
      <div class="auth-panel-head">
        <div class="eyebrow">RECUPERAÇÃO DE ACESSO</div>
        <h2>Solicitação registrada</h2>
        <p>Verifique sua caixa de entrada institucional para continuar a redefinição.</p>
      </div>
      <div class="auth-alert success" role="status">
        ${icon('check')}
        <span>Se o CPF <strong>${escapeHtml(state.auth.forgotCpf)}</strong> estiver vinculado ao e-mail <strong>${escapeHtml(state.auth.forgotEmail)}</strong>, enviaremos as instruções de redefinição.</span>
      </div>
      <div class="warning-copy" style="margin:14px 0 18px">
        Neste protótipo demonstrativo, nenhum e-mail real é enviado. Utilize a senha <strong>12</strong> para acessar como Membro da SEDES ou <strong>34</strong> para Administrador.
      </div>
      <button type="button" class="button button-primary auth-submit" data-action="back-to-login">Voltar para o login</button>
    `;
  }

  return `
    <button type="button" class="auth-back" data-action="back-to-login">${icon('arrow-left')} Voltar para o login</button>
    <div class="auth-panel-head">
      <div class="eyebrow">RECUPERAÇÃO DE ACESSO</div>
      <h2>Esqueceu a senha?</h2>
      <p>Informe seu CPF e e-mail institucional para solicitar a redefinição da senha.</p>
    </div>
    <form id="forgot-form" class="auth-form" novalidate>
      <div class="auth-field">
        <label class="field-label" for="forgot-cpf">CPF cadastrado</label>
        <input
          class="input"
          id="forgot-cpf"
          name="cpf"
          type="text"
          inputmode="numeric"
          maxlength="14"
          placeholder="000.000.000-00"
          value="${escapeHtml(state.auth.forgotCpf || state.auth.loginCpf)}"
          required
        />
      </div>
      <div class="auth-field">
        <label class="field-label" for="forgot-email">E-mail institucional</label>
        <input
          class="input"
          id="forgot-email"
          name="email"
          type="email"
          placeholder="nome@sedes.ba.gov.br"
          value="${escapeHtml(state.auth.forgotEmail)}"
          required
        />
      </div>
      ${state.auth.forgotError ? `<div class="auth-alert error" role="alert">${icon('alert')}<span>${escapeHtml(state.auth.forgotError)}</span></div>` : ''}
      <button type="submit" class="button button-primary auth-submit">Enviar instruções</button>
    </form>
  `;
}

function handleLoginSubmit(form) {
  const data = new FormData(form);
  const rawCpf = String(data.get('cpf') || '');
  const digits = stripDigits(rawCpf);
  const password = String(data.get('password') || '').trim();

  state.auth.loginCpf = formatCpf(digits);

  if (digits.length !== 11) {
    state.auth.error = 'Informe um CPF válido com 11 dígitos.';
    renderAuthView();
    $('#login-cpf')?.focus();
    return;
  }

  let targetRole = null;
  if (password === '12') targetRole = 'member';
  else if (password === '34') targetRole = 'admin';

  if (!targetRole) {
    state.auth.error = 'CPF ou senha inválidos. Utilize senha 12 (Membro da SEDES) ou 34 (Administrador).';
    renderAuthView();
    $('#login-password')?.focus();
    return;
  }

  state.auth.authenticated = true;
  state.auth.role = targetRole;
  state.auth.cpf = formatCpf(digits);
  state.auth.error = '';
  state.auth.showPassword = false;
  state.collectionApplied = {};
  state.analyticsApplied = {};
  state.page = 'overview';
  saveSession();
  renderAuthenticatedApp();
  showToast(`Bem-vindo(a), ${ROLES[targetRole].greeting}! Perfil: ${ROLES[targetRole].roleLabel}.`);
}

function handleForgotSubmit(form) {
  const data = new FormData(form);
  const digits = stripDigits(data.get('cpf'));
  const email = String(data.get('email') || '').trim();

  state.auth.forgotCpf = formatCpf(digits);
  state.auth.forgotEmail = email;

  if (digits.length !== 11) {
    state.auth.forgotError = 'Informe um CPF válido com 11 dígitos.';
    renderAuthView();
    $('#forgot-cpf')?.focus();
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    state.auth.forgotError = 'Informe um e-mail institucional válido.';
    renderAuthView();
    $('#forgot-email')?.focus();
    return;
  }

  state.auth.forgotError = '';
  state.auth.forgotSubmitted = true;
  renderAuthView();
}

function logout() {
  maskPrivateIdentifiers();
  closeModal();
  state.auth.authenticated = false;
  state.auth.role = null;
  state.auth.cpf = '';
  state.auth.error = '';
  state.auth.screen = 'login';
  state.auth.showPassword = false;
  state.page = 'overview';
  state.collectionApplied = {};
  state.analyticsApplied = {};
  saveSession();
  renderAuthView();
  showToast('Sessão encerrada com segurança.');
}

/* ==========================================================================
   5. RENDERIZAÇÃO DO SHELL (SIDEBAR, TOPBAR E CONTROLE DE ROTAS)
   ========================================================================== */
function renderSidebar() {
  const role = currentRole();
  if (!role) return;

  const navMarkup = NAV_GROUPS.map((group, groupIndex) => {
    const visibleItems = group.items.filter(item => {
      if (!canAccessPage(item.page)) return false;
      if (item.permission && !hasPermission(item.permission)) return false;
      return true;
    });
    if (!visibleItems.length) return '';

    const groupLabel = group.label || group.labelByRole?.[role.id] || '';
    const itemsHtml = visibleItems.map(item => `
      <button class="nav-link ${state.page === item.page ? 'active' : ''}" data-page="${item.page}">
        ${icon(item.icon)}
        <span>${item.label}</span>
        ${item.tag ? `<span class="nav-ai-tag">${item.tag}</span>` : ''}
        ${item.counterId ? `<span class="nav-counter ${item.counterClass || ''}" id="${item.counterId}"></span>` : ''}
      </button>
    `).join('');

    return `
      <div class="nav-section-label ${groupIndex > 0 ? 'nav-label-gap' : ''}">${groupLabel}</div>
      ${itemsHtml}
    `;
  }).join('');

  $('#side-nav').innerHTML = navMarkup;

  $('#sidebar-profile').innerHTML = `
    <div class="avatar avatar-sidebar">${escapeHtml(role.initials)}</div>
    <div class="profile-copy">
      <b>${escapeHtml(role.name)}</b>
      <small>${escapeHtml(role.roleLabel)}</small>
    </div>
    <button class="icon-button profile-more" data-action="open-profile" aria-label="Opções de perfil">${icon('more')}</button>
  `;
}

function renderChrome() {
  const role = currentRole();
  if (!role) return;

  document.title = role.pageTitle;
  const pill = $('#topbar-role-pill');
  pill.className = `environment-pill ${role.id === 'member' ? 'member-pill' : ''}`;
  pill.innerHTML = `<i></i> ${escapeHtml(role.envLabel)}`;
  $('#topbar-avatar').textContent = role.initials;
  $('#demo-note-text').textContent = role.demoNote;
  renderSidebar();
}

function renderAuthenticatedApp() {
  if (!state.auth.authenticated || !currentRole()) {
    renderAuthView();
    return;
  }
  renderAuthView();
  renderChrome();
  if (!canAccessPage(state.page)) state.page = 'overview';
  setPage(state.page, false);
}

function setPage(page, scroll = true) {
  if (!state.auth.authenticated) return;
  if (!pageNames[page] || !canAccessPage(page)) {
    state.page = 'overview';
    showToast('Este recurso é restrito ao perfil Administrador.');
    page = 'overview';
  }
  state.page = page;
  $('#breadcrumb-current').textContent = pageNames[page];
  $$('.nav-link').forEach(link => link.classList.toggle('active', link.dataset.page === page));
  $('#sidebar').classList.remove('open');
  renderPage();
  if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function heading(eyebrow, title, description, actions = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`;
}

function updateCounters() {
  if (!hasPermission('canManageUsers') && !hasPermission('canReviewQuality') && !hasPermission('canManageQuestionnaires')) return;

  const pendingRecords = state.records.filter(item => item.status === 'pending').length;
  const pendingApprovals = state.questionnaires.filter(item => item.status === 'pending').length;
  const userCounter = $('#nav-user-count');
  const approvalCounter = $('#nav-approval-count');
  const recordCounter = $('#nav-record-count');

  if (userCounter) userCounter.textContent = state.users.length;
  if (approvalCounter) approvalCounter.textContent = pendingApprovals;
  if (recordCounter) {
    recordCounter.textContent = pendingRecords;
    recordCounter.hidden = !pendingRecords;
  }
}

function renderPage() {
  if (!state.auth.authenticated || !currentRole()) return;
  if (!canAccessPage(state.page)) state.page = 'overview';

  const content = $('#page-content');
  const pages = {
    overview: renderOverview,
    analytics: renderAnalytics,
    ask: renderDataChat,
    collection: renderCollection,
    users: renderUsers,
    records: renderRecords,
    cycles: renderCycles,
    questionnaires: renderQuestionnaires,
    links: renderLinks
  };
  content.innerHTML = pages[state.page]();
  updateCounters();
}

/* ==========================================================================
   6. RENDERIZADORES DE TELAS (COMPARTILHADAS E ADMINISTRATIVAS)
   ========================================================================== */
function renderOverview() {
  if (!hasPermission('canManageUsers')) return renderMemberOverview();

  const activeUsers = state.users.filter(user => user.active).length;
  const pendingRecords = state.records.filter(record => record.status === 'pending').length;
  const pendingApprovals = state.questionnaires.filter(item => item.status === 'pending').length;
  const activeCycle = state.cycles.find(cycle => cycle.status === 'Ativo');
  return `
    ${heading('PAINEL ADMINISTRATIVO', 'Olá, Carla', 'Acompanhe a administração e a governança do Observatório.', `<button class="button button-outline" data-action="open-users">${icon('users')} Gerenciar usuários</button>`)}
    <div class="welcome-line"><span>Sábado, 28 de novembro de 2026</span><i class="welcome-separator"></i><span>Alagoinhas, Bahia</span></div>
    <div class="overview-grid" style="margin-top:18px">
      <article class="panel metric-card"><div class="metric-top"><span>Usuários ativos</span><span class="metric-icon">${icon('users')}</span></div><div class="metric-number">${activeUsers}<span class="metric-trend">no sistema</span></div><div class="metric-note">Perfis com acesso habilitado</div></article>
      <article class="panel metric-card"><div class="metric-top"><span>Registros para revisar</span><span class="metric-icon gold">${icon('alert')}</span></div><div class="metric-number">${pendingRecords}<span class="metric-trend" style="color:#b28143">na fila</span></div><div class="metric-note">Sinalizados para conferência administrativa</div></article>
      <article class="panel metric-card"><div class="metric-top"><span>Ciclo de pesquisa</span><span class="metric-icon blue">${icon('calendar')}</span></div><div class="metric-number" style="font-size:19px">${activeCycle ? '01' : '00'}<span class="metric-trend" style="color:#6887bb">ativo</span></div><div class="metric-note">${activeCycle ? activeCycle.name : 'Nenhum ciclo ativo'}</div></article>
      <article class="panel metric-card"><div class="metric-top"><span>Questionários pendentes</span><span class="metric-icon red">${icon('clipboard')}</span></div><div class="metric-number">${pendingApprovals}<span class="metric-trend" style="color:#b56b63">aprovação</span></div><div class="metric-note">Alterações aguardando sua análise</div></article>
    </div>

    <div class="overview-layout">
      <section class="panel cycle-summary">
        <div class="cycle-summary-top"><div class="cycle-name"><span class="cycle-badge">${icon('calendar')}</span><div><h3>${activeCycle?.name || 'Nenhum ciclo ativo'}</h3><p>Ciclo atual · coleta e atualização da base</p></div></div><span class="status status-active">Ativo</span></div>
        <div class="cycle-summary-grid"><div><small>Período</small><b>${activeCycle?.period || '—'}</b></div><div><small>Intervalo mínimo</small><b>${state.intervalDays ? `${state.intervalDays} dias` : 'A definir'}</b></div><div><small>Alterações do questionário</small><b>${pendingApprovals} aguardando aprovação</b></div></div>
      </section>
      <section class="panel review-summary"><div class="panel-header"><div><h2 class="panel-title">Fila de qualidade</h2><p class="panel-subtitle">Registros sinalizados automaticamente</p></div><button class="text-link" data-page="records">Ver fila</button></div>
        ${state.records.filter(record => record.status === 'pending').slice(0, 3).map((record, index) => `<div class="review-summary-row"><span class="review-type-icon ${index === 1 ? 'red' : ''}">${icon(index === 1 ? 'alert' : 'clock')}</span><span class="review-row-copy"><b>${record.type}</b><small>${record.id} · ${record.date}</small></span><span class="review-row-count">1</span></div>`).join('') || `<div class="empty-state" style="padding:20px 8px">Nenhum registro pendente.</div>`}
      </section>
    </div>

    <div class="dashboard-bottom">
      <section class="panel quick-actions"><h2 class="panel-title">Acesso rápido</h2><div class="quick-action-grid">
        <button class="quick-action" data-page="analytics"><span class="quick-action-icon">${icon('chart')}</span><span><b>Analisar dados</b><small>Filtros, gráficos e relatórios</small></span></button>
        <button class="quick-action" data-action="open-user-modal"><span class="quick-action-icon">${icon('plus')}</span><span><b>Cadastrar usuário</b><small>Defina um perfil de acesso</small></span></button>
        <button class="quick-action" data-page="records"><span class="quick-action-icon">${icon('shield')}</span><span><b>Revisar registros</b><small>${pendingRecords} itens aguardando</small></span></button>
        <button class="quick-action" data-page="links"><span class="quick-action-icon">${icon('link')}</span><span><b>Gerar formulário externo</b><small>Crie um link de pesquisa</small></span></button>
      </div></section>
      <aside class="governance-note"><div class="governance-note-head">${icon('lock')} Acesso e proteção de dados</div><p>O administrador consulta a base completa e identificada, sem anonimização ou supressão. O membro da SEDES acessa somente informações agregadas e anonimizadas.</p></aside>
    </div>`;
}

function renderMemberOverview() {
  const rows = state.database;
  const neighborhoods = Object.entries(countBy(rows, 'neighborhood')).sort((a, b) => b[1] - a[1]);
  const disabledCount = rows.filter(row => row.disability !== 'Não').length;
  const urbanCount = rows.filter(row => row.territory === 'Urbana').length;
  const ruralCount = rows.filter(row => row.territory === 'Rural').length;

  return `
    ${heading('PAINEL DO MEMBRO SEDES', `Olá, ${currentRole().greeting}`, 'Consulte indicadores, análises territoriais e registros do Observatório.', `<button class="button button-primary" data-page="analytics">${icon('chart')} Analisar dados</button>`)}
    <div class="welcome-line"><span>Sábado, 28 de novembro de 2026</span><i class="welcome-separator"></i><span>Alagoinhas, Bahia</span></div>
    <div class="overview-grid" style="margin-top:18px">
      <article class="panel metric-card"><div class="metric-top"><span>Registros na base</span><span class="metric-icon">${icon('database')}</span></div><div class="metric-number">${rows.length}<span class="metric-trend">registros</span></div><div class="metric-note">Total disponível para consulta</div></article>
      <article class="panel metric-card"><div class="metric-top"><span>Territórios cobertos</span><span class="metric-icon blue">${icon('map')}</span></div><div class="metric-number">${neighborhoods.length}<span class="metric-trend" style="color:#6887bb">bairros</span></div><div class="metric-note">Zona urbana e zona rural de Alagoinhas</div></article>
      <article class="panel metric-card"><div class="metric-top"><span>Pessoas com deficiência</span><span class="metric-icon gold">${icon('users')}</span></div><div class="metric-number">${disabledCount}<span class="metric-trend" style="color:#b28143">registros</span></div><div class="metric-note">Contagem estatística no recorte atual</div></article>
      <article class="panel metric-card"><div class="metric-top"><span>Base do Observatório</span><span class="metric-icon">${icon('chart')}</span></div><div class="metric-number" style="font-size:18px">Ativa<span class="metric-trend">consulta</span></div><div class="metric-note">Indicadores prontos para análise</div></article>
    </div>

    <div class="overview-layout">
      <section class="panel cycle-summary">
        <div class="cycle-summary-top"><div class="cycle-name"><span class="cycle-badge">${icon('database')}</span><div><h3>Base Estatística do Observatório</h3><p>Visão consolidada para apoio às políticas públicas</p></div></div><span class="status status-active">Ativa</span></div>
        <div class="cycle-summary-grid"><div><small>Zona Urbana</small><b>${urbanCount} registro(s)</b></div><div><small>Zona Rural</small><b>${ruralCount} registro(s)</b></div><div><small>Cobertura</small><b>Sede e Zona Rural</b></div></div>
      </section>
      <section class="panel review-summary"><div class="panel-header"><div><h2 class="panel-title">Destaques por bairro</h2><p class="panel-subtitle">Totais disponíveis na base</p></div><button class="text-link" data-page="analytics">Ver análise</button></div>
        ${neighborhoods.slice(0, 3).map(([name, total], index) => `<div class="review-summary-row"><span class="review-type-icon ${index === 1 ? 'red' : ''}">${icon('map')}</span><span class="review-row-copy"><b>${escapeHtml(name)}</b><small>Registros contabilizados no território</small></span><span class="review-row-count">${total}</span></div>`).join('')}
      </section>
    </div>

    <div class="dashboard-bottom">
      <section class="panel quick-actions"><h2 class="panel-title">Acesso rápido</h2><div class="quick-action-grid">
        <button class="quick-action" data-page="analytics"><span class="quick-action-icon">${icon('chart')}</span><span><b>Analisar dados</b><small>Filtros, gráficos e relatórios</small></span></button>
        <button class="quick-action" data-page="ask"><span class="quick-action-icon">${icon('chat')}</span><span><b>Pergunte aos dados</b><small>Consulte o assistente com IA</small></span></button>
        <button class="quick-action" data-page="collection"><span class="quick-action-icon">${icon('database')}</span><span><b>Coleta de Dados</b><small>Filtre registros da base</small></span></button>
        <button class="quick-action" data-action="export-analysis"><span class="quick-action-icon">${icon('download')}</span><span><b>Exportar relatório</b><small>Síntese em PDF do recorte</small></span></button>
      </div></section>
      <aside class="governance-note"><div class="governance-note-head">${icon('chart')} Uso e consulta dos dados</div><p>Os dados apresentados neste painel destinam-se ao acompanhamento de indicadores, planejamento territorial e apoio às políticas públicas da SEDES.</p></aside>
    </div>`;
}

function filteredUsers() {
  const q = state.userQuery.trim().toLocaleLowerCase('pt-BR');
  return state.users.filter(user => {
    const matchesText = !q || `${user.name} ${user.email} ${user.profile}`.toLocaleLowerCase('pt-BR').includes(q);
    const matchesRole = state.userRole === 'all' || user.profile === state.userRole;
    const matchesStatus = state.userStatus === 'all' || (state.userStatus === 'active' ? user.active : !user.active);
    return matchesText && matchesRole && matchesStatus;
  });
}

function userRows() {
  const list = filteredUsers();
  if (!list.length) return `<tr><td colspan="6"><div class="empty-state"><span class="empty-icon">${icon('search')}</span><strong>Nenhum usuário encontrado</strong>Tente outro nome, e-mail ou perfil.</div></td></tr>`;
  return list.map((user, index) => `<tr>
    <td><div class="user-cell"><span class="user-avatar ${index % 4 ? `alt-${index % 4}` : ''}">${escapeHtml(user.initials)}</span><span><span class="row-primary">Conta ${user.id.toUpperCase()}</span><span class="row-secondary">Nome e e-mail ocultos</span></span></div></td>
    <td><span class="role-tag">${escapeHtml(user.profile)}</span></td>
    <td><span class="status ${user.active ? 'status-active' : 'status-inactive'}">${user.active ? 'Ativo' : 'Inativo'}</span></td>
    <td><span class="last-access">${escapeHtml(user.last)}</span></td>
    <td><div class="table-actions"><button class="table-action" title="Editar usuário" aria-label="Editar ${escapeHtml(user.name)}" data-action="edit-user" data-id="${user.id}">${icon('edit')}</button><button class="table-action" title="${user.active ? 'Inativar' : 'Ativar'} usuário" aria-label="${user.active ? 'Inativar' : 'Ativar'} ${escapeHtml(user.name)}" data-action="toggle-user" data-id="${user.id}">${icon(user.active ? 'lock' : 'check')}</button></div></td>
  </tr>`).join('');
}

function renderUsers() {
  return `${heading('GESTÃO DO SISTEMA', 'Usuários', 'Cadastre e gerencie os acessos de administradores, membros e entrevistadores.', `<button class="button button-primary" data-action="open-user-modal">${icon('plus')} Cadastrar usuário</button>`)}
    <section class="panel users-panel">
      <div class="users-toolbar"><label class="search-field">${icon('search')}<input id="user-search" type="search" placeholder="Buscar por nome ou e-mail" value="${escapeHtml(state.userQuery)}" /></label><select id="user-role-filter" class="select-field" aria-label="Filtrar por perfil"><option value="all">Todos os perfis</option>${['Administrador da SEDES', 'Membro da SEDES', 'Entrevistador'].map(role => `<option value="${role}" ${state.userRole === role ? 'selected' : ''}>${role}</option>`).join('')}</select><select id="user-status-filter" class="select-field" aria-label="Filtrar por situação"><option value="all" ${state.userStatus === 'all' ? 'selected' : ''}>Todos os status</option><option value="active" ${state.userStatus === 'active' ? 'selected' : ''}>Ativos</option><option value="inactive" ${state.userStatus === 'inactive' ? 'selected' : ''}>Inativos</option></select><span class="table-count" id="user-count">${filteredUsers().length} usuário(s)</span></div>
      <div class="table-wrap"><table><thead><tr><th>Usuário</th><th>Perfil de acesso</th><th>Status</th><th>Último acesso</th><th style="text-align:right">Ações</th></tr></thead><tbody id="user-table-body">${userRows()}</tbody></table></div>
      <div class="table-foot"><span>Os perfis definem quais áreas do sistema cada pessoa pode acessar.</span><div class="pagination"><button>1</button></div></div>
    </section>`;
}

function filteredRecords() {
  const q = state.recordQuery.trim().toLocaleLowerCase('pt-BR');
  return state.records.filter(record => record.status === 'pending' && (!q || `${record.id} ${record.name} ${record.cpf} ${record.neighborhood} ${record.type}`.toLocaleLowerCase('pt-BR').includes(q)) && (state.recordType === 'all' || record.type === state.recordType));
}

function recordRows() {
  const list = filteredRecords();
  if (!list.length) return `<tr><td colspan="6"><div class="empty-state"><span class="empty-icon">${icon('check')}</span><strong>Fila sem registros pendentes</strong>Os novos alertas aparecerão aqui para revisão.</div></td></tr>`;
  return list.map(record => `<tr>
    <td><span class="record-name">Registro ${record.id}</span><span class="record-id">Identificação protegida</span></td>
    <td><span class="cpf masked-value">***.***.***-**</span></td>
    <td><span class="type-pill">${escapeHtml(record.type)}</span></td>
    <td>${escapeHtml(record.neighborhood)}</td>
    <td><span class="last-access">${escapeHtml(record.date)}</span></td>
    <td><div class="table-actions"><button class="table-action-label" data-action="review-record" data-id="${record.id}">${icon('eye')} Revisar</button></div></td>
  </tr>`).join('');
}

function renderRecords() {
  const pending = state.records.filter(record => record.status === 'pending');
  const duplicates = pending.filter(record => record.type === 'Possível duplicidade').length;
  const inconsistencies = pending.length - duplicates;
  return `${heading('GOVERNANÇA DE DADOS', 'Qualidade dos dados', 'Confira registros sinalizados antes de validar a base de pesquisa.', `<button class="button button-outline" data-action="refresh-records">${icon('clock')} Atualizado agora</button>`)}
    <div class="privacy-callout">${icon('lock')}<span><strong>Área restrita ao perfil administrador</strong>Os registros desta fila podem conter informações identificadas. Os dados apresentados aqui são fictícios e servem apenas para demonstrar a interface.</span></div>
    <div class="records-summary"><article class="panel record-stat"><span class="metric-icon gold">${icon('alert')}</span><span><b>${pending.length}</b><small>Registros pendentes</small></span></article><article class="panel record-stat"><span class="metric-icon red">${icon('users')}</span><span><b>${duplicates}</b><small>Possíveis duplicidades</small></span></article><article class="panel record-stat"><span class="metric-icon blue">${icon('clipboard')}</span><span><b>${inconsistencies}</b><small>Outras inconsistências</small></span></article></div>
    <section class="panel users-panel"><div class="records-toolbar"><label class="search-field">${icon('search')}<input id="record-search" type="search" placeholder="Buscar por registro, CPF ou bairro" value="${escapeHtml(state.recordQuery)}" /></label><select id="record-type-filter" class="select-field" aria-label="Filtrar por tipo"><option value="all">Todos os alertas</option>${[...new Set(state.records.map(record => record.type))].map(type => `<option ${state.recordType === type ? 'selected' : ''}>${type}</option>`).join('')}</select><span class="table-count" id="record-count">${filteredRecords().length} registro(s)</span></div>
      <div class="table-wrap"><table><thead><tr><th>Registro</th><th>CPF (oculto)</th><th>Sinalização</th><th>Bairro</th><th>Data de envio</th><th style="text-align:right">Ação</th></tr></thead><tbody id="record-table-body">${recordRows()}</tbody></table></div>
      <div class="table-foot"><span>A edição, validação ou exclusão deve seguir as permissões administrativas definidas pela SEDES.</span><span>${pending.length} pendente(s)</span></div>
    </section>`;
}

function collectionFilterSelect(key, label, selected = '') {
  return `<label class="collection-field"><span>${label}</span><select name="${key}" aria-label="${label}"><option value="">${label}</option>${filterOptions[key].map(value => `<option value="${escapeHtml(value)}" ${selected === value ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('')}</select>${icon('chevron-down')}</label>`;
}

function filteredData(filters = {}) {
  return state.database.filter(record => {
    const keys = ['age', 'gender', 'race', 'education', 'orientation', 'neighborhood', 'district', 'territory', 'income', 'disability', 'streetSituation', 'cycle'];
    const matchesSelects = keys.every(key => !filters[key] || record[key] === filters[key]);
    const chosenTerritories = filters.territories || [];
    const matchesTerritory = !chosenTerritories.length || chosenTerritories.length === 2 || chosenTerritories.includes(record.territory);
    return matchesSelects && matchesTerritory;
  });
}

function renderCollection() {
  const isFullAccess = hasPermission('canViewNonAnonymized');
  const filters = state.collectionApplied;
  const rows = filteredData(filters);

  const accessBadge = isFullAccess
    ? `<span class="status status-alert">${icon('lock')} Acesso integral · Administrador</span>`
    : `<span class="status status-info">${icon('database')} Consulta da base · Membro SEDES</span>`;

  const cycleHint = isFullAccess
    ? 'Identificadores ocultos por padrão'
    : 'Base estatística de Alagoinhas';

  const tableHeader = isFullAccess
    ? `<tr><th>Registro</th><th>Nome completo (oculto)</th><th>CPF (oculto)</th><th>Idade</th><th>Gênero</th><th>Cor/Raça</th><th>Escolaridade</th><th>Bairro</th><th></th></tr>`
    : `<tr><th>Registro</th><th>Idade</th><th>Gênero</th><th>Cor/Raça</th><th>Escolaridade</th><th>Renda</th><th>Bairro</th><th>Território</th></tr>`;

  const emptyCols = isFullAccess ? 9 : 8;
  const tableRows = rows.length
    ? rows.map((record, index) => isFullAccess
      ? `<tr><td class="row-primary">${record.id}</td><td class="masked-value">Nome oculto</td><td class="cpf masked-value">***.***.***-**</td><td>${escapeHtml(record.age)}</td><td>${escapeHtml(record.gender)}</td><td>${escapeHtml(record.race)}</td><td>${escapeHtml(record.education)}</td><td>${escapeHtml(record.neighborhood)}</td><td><button class="table-action" title="Abrir dados do registro" aria-label="Abrir ${record.id}" data-action="view-database-record" data-id="${record.id}">${icon('eye')}</button></td></tr>`
      : `<tr><td class="row-primary">REG-${String(index + 1).padStart(2, '0')}</td><td>${escapeHtml(record.age)}</td><td>${escapeHtml(record.gender)}</td><td>${escapeHtml(record.race)}</td><td>${escapeHtml(record.education)}</td><td>${escapeHtml(record.income)}</td><td>${escapeHtml(record.neighborhood)}</td><td>${escapeHtml(record.territory)}</td></tr>`
    ).join('')
    : `<tr><td colspan="${emptyCols}"><div class="empty-state"><span class="empty-icon">${icon('search')}</span><strong>Nenhum registro encontrado</strong>Ajuste os filtros e tente novamente.</div></td></tr>`;

  const tableFootNote = isFullAccess
    ? 'Nome e CPF ficam ocultos na tabela; revele um registro por vez por 15 segundos.'
    : 'Utilize os filtros acima para refinar a consulta ou exportar o recorte.';

  return `<div class="collection-page">${heading('CONSULTA DA BASE', 'Coleta de Dados', 'Consulte e filtre os registros coletados no Observatório.', accessBadge)}
    <div class="collection-cycle-row"><span class="collection-base-label">Base atual</span><select name="cycle" form="collection-filter-form" class="collection-cycle-select" aria-label="Base atual"><option value="" ${!filters.cycle ? 'selected' : ''}>Todos os recortes</option><option value="2026" ${filters.cycle === '2026' ? 'selected' : ''}>Base 2026</option><option value="2024" ${filters.cycle === '2024' ? 'selected' : ''}>Base 2024</option></select><span class="collection-access-hint">${cycleHint}</span></div>
    <section class="panel collection-filter-panel"><div class="collection-filter-title">Filtros</div><form id="collection-filter-form"><div class="collection-filter-grid">
      ${collectionFilterSelect('age', 'Faixa Etária', filters.age)}${collectionFilterSelect('gender', 'Gênero', filters.gender)}
      ${collectionFilterSelect('race', 'Cor/Raça', filters.race)}${collectionFilterSelect('education', 'Escolaridade', filters.education)}
      ${collectionFilterSelect('orientation', 'Sexualidade', filters.orientation)}${collectionFilterSelect('neighborhood', 'Bairro', filters.neighborhood)}
      ${collectionFilterSelect('district', 'Distrito', filters.district)}${collectionFilterSelect('income', 'Classificação da Renda', filters.income)}
      ${collectionFilterSelect('disability', 'Deficiência', filters.disability)}${collectionFilterSelect('streetSituation', 'Situação de rua', filters.streetSituation)}
      <fieldset class="territory-field"><legend>Território</legend><label><input type="checkbox" name="territories" value="Urbana" ${(filters.territories || []).includes('Urbana') ? 'checked' : ''}/> Zona Urbana</label><label><input type="checkbox" name="territories" value="Rural" ${(filters.territories || []).includes('Rural') ? 'checked' : ''}/> Zona Rural</label></fieldset>
    </div><div class="collection-filter-actions"><button type="button" class="button button-outline" data-action="clear-collection-filters">${icon('close')} Limpar Tudo</button><span class="collection-filter-spacer"></span><button type="submit" class="button button-primary">${icon('search')} Pesquisar</button></div></form></section>
    <section class="panel collection-results"><div class="collection-results-head"><div><h2>Resultados</h2><small>${rows.length} de ${state.database.length} registros demonstrativos</small></div><button class="button button-primary" data-action="export-collection">${icon('download')} Exportar Dados</button></div>
      <div class="table-wrap"><table><thead>${tableHeader}</thead><tbody>${tableRows}</tbody></table></div>
      <div class="table-foot"><span>${tableFootNote}</span><span>${rows.length} registro(s)</span></div></section></div>`;
}

function analyticsRows() { return filteredData(state.analyticsApplied); }

function countBy(rows, key) {
  return rows.reduce((counts, row) => { const label = row[key] || 'Não informado'; counts[label] = (counts[label] || 0) + 1; return counts; }, {});
}

function analyticsFilterSelect(key, label, selected = '') {
  return `<label class="analytics-filter"><span>${label}</span><select name="${key}"><option value="">Todos</option>${filterOptions[key].map(value => `<option value="${escapeHtml(value)}" ${selected === value ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('')}</select></label>`;
}

const ANALYTICS_MIN_GROUP_SIZE = 5;

function analyticsDisplayCount(count, isFullAccess) {
  if (!isFullAccess && count > 0 && count < ANALYTICS_MIN_GROUP_SIZE) {
    return '<span class="suppressed-count" title="Contagem protegida para grupos menores que cinco">&lt;5</span>';
  }
  return String(count);
}

function analyticsPlainCount(count, isFullAccess) {
  return !isFullAccess && count > 0 && count < ANALYTICS_MIN_GROUP_SIZE ? '&lt;5' : String(count);
}

function analyticsBarWidth(count, max, isFullAccess) {
  if (!isFullAccess && count > 0 && count < ANALYTICS_MIN_GROUP_SIZE) return 7;
  return Math.round(count / Math.max(1, max) * 100);
}

function renderBars(rows, key, isFullAccess) {
  const entries = Object.entries(countBy(rows, key)).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, count]) => count));
  const total = rows.length;
  return entries.map(([label, count]) => {
    const protectedCount = !isFullAccess && count > 0 && count < ANALYTICS_MIN_GROUP_SIZE;
    const share = protectedCount ? 'Contagem protegida' : `${Math.round(count / Math.max(1, total) * 100)}% do recorte`;
    return `<div class="bar-row"><div class="bar-copy"><span class="bar-label">${escapeHtml(label)}</span><small>${share}</small></div><span class="bar-track" role="img" aria-label="${escapeHtml(label)}: ${protectedCount ? 'menos de cinco registros' : `${count} registros`}"><i style="width:${analyticsBarWidth(count, max, isFullAccess)}%"></i></span><b>${analyticsDisplayCount(count, isFullAccess)}</b></div>`;
  }).join('') || '<div class="empty-chart">Sem dados para os filtros escolhidos.</div>';
}

function renderAnalyticsBottomSection(rows) {
  if (hasPermission('canViewNonAnonymized')) {
    return `<section class="panel analytics-table-panel"><div class="panel-header"><div><h2 class="panel-title">Exploração dos registros</h2><p class="panel-subtitle">A identificação permanece protegida até que um administrador abra um registro.</p></div><button class="button button-outline" data-action="export-collection">${icon('download')} Exportar dados</button></div><div class="table-wrap"><table><thead><tr><th>Registro</th><th>Nome completo (oculto)</th><th>CPF (oculto)</th><th>Bairro</th><th>Faixa etária</th><th>Gênero</th><th>Sexualidade</th><th>Deficiência</th><th>Situação de rua</th><th></th></tr></thead><tbody>${rows.map(record => `<tr><td class="row-primary">${record.id}</td><td class="masked-value">Nome oculto</td><td class="cpf masked-value">***.***.***-**</td><td>${escapeHtml(record.neighborhood)}</td><td>${escapeHtml(record.age)}</td><td>${escapeHtml(record.gender)}</td><td>${escapeHtml(record.orientation)}</td><td>${escapeHtml(record.disability)}</td><td>${escapeHtml(record.streetSituation)}</td><td><button class="table-action" title="Abrir dados do registro" aria-label="Abrir ${record.id}" data-action="view-database-record" data-id="${record.id}">${icon('eye')}</button></td></tr>`).join('') || '<tr><td colspan="10"><div class="empty-state">Nenhum registro para o recorte selecionado.</div></td></tr>'}</tbody></table></div></section>`;
  }

  const byNeighborhood = Object.entries(countBy(rows, 'neighborhood')).sort((a, b) => b[1] - a[1]);
  const summaryRows = byNeighborhood.map(([neighborhood, total]) => {
    const group = rows.filter(r => r.neighborhood === neighborhood);
    const territory = group[0]?.territory || '—';
    const topAgeEntry = Object.entries(countBy(group, 'age')).sort((a, b) => b[1] - a[1])[0];
    const topAge = total >= ANALYTICS_MIN_GROUP_SIZE && topAgeEntry?.[1] >= ANALYTICS_MIN_GROUP_SIZE ? topAgeEntry[0] : '—';
    const disabilityTotal = group.filter(r => r.disability !== 'Não').length;
    const streetTotal = group.filter(r => r.streetSituation === 'Sim').length;
    return `<tr><td class="row-primary">${escapeHtml(neighborhood)}</td><td>${escapeHtml(territory)}</td><td><b>${analyticsDisplayCount(total, false)}</b></td><td>${escapeHtml(topAge)}</td><td>${analyticsDisplayCount(disabilityTotal, false)}</td><td>${analyticsDisplayCount(streetTotal, false)}</td></tr>`;
  }).join('');

  return `<section class="panel analytics-table-panel"><div class="panel-header"><div><h2 class="panel-title">Resumo por bairro e território</h2><p class="panel-subtitle">Contagens de grupos com menos de cinco registros são suprimidas para proteger a privacidade.</p></div><button class="button button-outline" data-action="export-collection">${icon('download')} Exportar dados</button></div><div class="table-wrap"><table><thead><tr><th>Bairro</th><th>Território</th><th>Total de entrevistas</th><th>Faixa etária predominante</th><th>Com deficiência</th><th>Situação de rua</th></tr></thead><tbody>${summaryRows || '<tr><td colspan="6"><div class="empty-state">Nenhum dado para o recorte selecionado.</div></td></tr>'}</tbody></table></div></section>`;
}

function renderAnalytics() {
  const isFullAccess = hasPermission('canViewNonAnonymized');
  const rows = analyticsRows();
  const periodLabel = state.analyticsApplied.cycle || 'Todos';
  const neighborhoods = Object.entries(countBy(rows, 'neighborhood'));
  const raceCounts = Object.entries(countBy(rows, 'race')).sort((a, b) => b[1] - a[1]);
  const disabledCount = rows.filter(row => row.disability !== 'Não').length;
  const streetCount = rows.filter(row => row.streetSituation === 'Sim').length;
  const mapCounts = Object.fromEntries(neighborhoods);
  const maxNeighborhoodCount = Math.max(1, ...neighborhoods.map(([, count]) => count));
  const mapPolygons = [
    { name: 'Santa Terezinha', d: 'M36 45 100 28 129 57 113 94 62 100 32 77' },
    { name: 'Centro', d: 'M133 49 183 36 207 66 191 104 137 102 119 75' },
    { name: 'Barreiro', d: 'M209 43 266 51 279 88 253 113 197 103 197 69' },
    { name: 'Jardim Petrolar', d: 'M51 110 113 103 138 133 120 174 66 169 35 140' },
    { name: 'Alagoinhas Velha', d: 'M144 111 196 108 223 137 209 177 151 182 124 151' }
  ];
  const mapSvg = mapPolygons.map((zone, index) => {
    const count = mapCounts[zone.name] || 0;
    const opacity = count === 0 ? 0.13 : !isFullAccess && count < ANALYTICS_MIN_GROUP_SIZE ? 0.27 : 0.24 + (count / maxNeighborhoodCount) * 0.58;
    const cx = [96, 172, 243, 99, 181][index];
    const cy = [87, 91, 94, 151, 159][index];
    const tx = [70, 157, 235, 83, 169][index];
    const ty = [69, 73, 78, 143, 148][index];
    return `<path class="map-zone" d="${zone.d}" style="fill-opacity:${opacity.toFixed(2)}"/><text x="${tx}" y="${ty}">${escapeHtml(zone.name)}</text><circle cx="${cx}" cy="${cy}" r="11"/><text class="map-count" x="${cx}" y="${cy + 3}">${analyticsPlainCount(count, isFullAccess)}</text>`;
  }).join('');

  const topStatus = isFullAccess
    ? `<span class="status status-alert">${icon('lock')} Visão completa · Administrador</span>`
    : `<span class="status status-info">${icon('chart')} Painel analítico · Membro SEDES</span>`;

  const filterAccessText = isFullAccess
    ? `${icon('lock')} Perfil administrador: acesso integral aos registros; a identificação é revelada somente ao abrir um item.`
    : `${icon('lock')} Resultados anonimizados; grupos com menos de cinco registros têm a contagem protegida.`;

  const crossBadge = isFullAccess
    ? `<span class="status status-info">Acesso integral</span>`
    : `<span class="status status-info">Contagens protegidas</span>`;

  const activeFilterLabels = {
    age: 'Faixa etária', gender: 'Gênero', race: 'Cor/raça', education: 'Escolaridade',
    orientation: 'Sexualidade', neighborhood: 'Bairro', district: 'Distrito', territory: 'Território',
    disability: 'Deficiência', streetSituation: 'Situação de rua', cycle: 'Ano'
  };
  const activeFilters = Object.entries(state.analyticsApplied)
    .filter(([, value]) => value)
    .map(([key, value]) => `<span class="analytics-filter-chip"><b>${escapeHtml(activeFilterLabels[key] || key)}</b>${escapeHtml(value)}</span>`);
  const updateLabel = state.databaseMeta?.updatedAt || 'Data não informada';
  const referenceLabel = state.databaseMeta?.reference || 'Ciclo não informado';
  const crossMax = Math.max(1, ...filterOptions.race.flatMap(race => filterOptions.gender.map(gender => rows.filter(row => row.race === race && row.gender === gender).length)));

  return `<div class="analytics-page">${heading('PAINEL DO OBSERVATÓRIO', 'Análise de dados', 'Explore indicadores demográficos e territoriais da base de Alagoinhas.', topStatus)}
    <section class="panel analytics-meta-strip" aria-label="Informações da base"><div class="analytics-meta-item"><span class="analytics-meta-icon">${icon('database')}</span><span><small>Fonte</small><b>${escapeHtml(state.databaseMeta?.source || 'Base demonstrativa')}</b></span></div><div class="analytics-meta-item"><span class="analytics-meta-icon blue">${icon('clock')}</span><span><small>Última atualização da base</small><b>${escapeHtml(updateLabel)}</b></span></div><div class="analytics-meta-item"><span class="analytics-meta-icon gold">${icon('calendar')}</span><span><small>Referência</small><b>${escapeHtml(referenceLabel)}</b></span></div><div class="analytics-meta-access ${isFullAccess ? 'admin' : 'member'}">${icon(isFullAccess ? 'shield' : 'lock')}<span>${isFullAccess ? 'Visão completa · administrador' : 'Visão anonimizada · membro SEDES'}</span></div></section>
    <section class="panel analytics-filter-panel"><div class="analytics-filter-heading"><span class="analytics-section-icon">${icon('filter')}</span><div><b>Filtros e recortes</b><small>Defina as dimensões da análise e aplique o recorte à página.</small></div><span class="analytics-filter-count">${activeFilters.length} filtro(s) ativo(s)</span></div><form id="analytics-filter-form"><div class="analytics-filter-grid">${analyticsFilterSelect('age', 'Faixa etária', state.analyticsApplied.age)}${analyticsFilterSelect('gender', 'Gênero', state.analyticsApplied.gender)}${analyticsFilterSelect('race', 'Cor/raça', state.analyticsApplied.race)}${analyticsFilterSelect('education', 'Escolaridade', state.analyticsApplied.education)}${analyticsFilterSelect('orientation', 'Sexualidade', state.analyticsApplied.orientation)}${analyticsFilterSelect('neighborhood', 'Bairro', state.analyticsApplied.neighborhood)}${analyticsFilterSelect('district', 'Distrito', state.analyticsApplied.district)}${analyticsFilterSelect('territory', 'Território', state.analyticsApplied.territory)}${analyticsFilterSelect('disability', 'Deficiência', state.analyticsApplied.disability)}${analyticsFilterSelect('streetSituation', 'Situação de rua', state.analyticsApplied.streetSituation)}<label class="analytics-filter"><span>Ano de referência</span><select name="cycle"><option value="">Todos</option><option value="2026" ${state.analyticsApplied.cycle === '2026' ? 'selected' : ''}>2026</option><option value="2024" ${state.analyticsApplied.cycle === '2024' ? 'selected' : ''}>2024</option></select></label></div><div class="analytics-filter-bottom"><span class="analytics-privacy-note">${filterAccessText}</span><div><button type="button" class="button button-outline" data-action="clear-analytics-filters">Limpar filtros</button><button type="submit" class="button button-primary">${icon('filter')} Aplicar análise</button></div></div></form><div class="analytics-applied-row"><small>RECORTE APLICADO</small>${activeFilters.length ? activeFilters.join('') : '<span class="analytics-no-filters">Todos os registros da base</span>'}</div></section>
    <div class="overview-grid analytics-metrics"><article class="panel metric-card analytics-kpi"><div class="metric-top"><span>Entrevistas no recorte</span><span class="metric-icon">${icon('users')}</span></div><div class="metric-number">${analyticsDisplayCount(rows.length, isFullAccess)}<span class="metric-trend">registros</span></div><div class="metric-note">${rows.length ? `Ano de referência: ${escapeHtml(periodLabel)}` : 'Ajuste os filtros para ver resultados'}</div></article><article class="panel metric-card analytics-kpi"><div class="metric-top"><span>Bairros cobertos</span><span class="metric-icon blue">${icon('map')}</span></div><div class="metric-number">${neighborhoods.length}<span class="metric-trend">territórios</span></div><div class="metric-note">Com registros no recorte aplicado</div></article><article class="panel metric-card analytics-kpi"><div class="metric-top"><span>Com deficiência</span><span class="metric-icon gold">${icon('users')}</span></div><div class="metric-number">${analyticsDisplayCount(disabledCount, isFullAccess)}<span class="metric-trend">registros</span></div><div class="metric-note">Contagem conforme permissão do perfil</div></article><article class="panel metric-card analytics-kpi"><div class="metric-top"><span>Situação de rua</span><span class="metric-icon red">${icon('map')}</span></div><div class="metric-number">${analyticsDisplayCount(streetCount, isFullAccess)}<span class="metric-trend">registros</span></div><div class="metric-note">Dentro do recorte aplicado</div></article></div>
    <div class="analytics-grid"><section class="panel chart-panel analytics-chart-age"><div class="panel-header"><div><span class="analytics-panel-eyebrow">PERFIL DEMOGRÁFICO</span><h2 class="panel-title">Distribuição por faixa etária</h2><p class="panel-subtitle">Participação de cada grupo no recorte atual</p></div><span class="chart-legend"><i></i> Entrevistas</span></div><div class="bar-chart">${renderBars(rows, 'age', isFullAccess)}</div></section>
      <section class="panel chart-panel"><div class="panel-header"><div><span class="analytics-panel-eyebrow">AUTODECLARAÇÃO</span><h2 class="panel-title">Cor/raça</h2><p class="panel-subtitle">Distribuição dos registros por categoria</p></div><span class="chart-legend"><i class="gold-dot"></i> Entrevistas</span></div><div class="race-chart">${raceCounts.length ? raceCounts.map(([label, count]) => { const protectedCount = !isFullAccess && count < ANALYTICS_MIN_GROUP_SIZE; const height = protectedCount ? 9 : Math.max(10, Math.round(count / Math.max(1, ...raceCounts.map(([, n]) => n)) * 100)); return `<div class="race-bar-item"><span class="race-bar-value">${analyticsDisplayCount(count, isFullAccess)}</span><div class="race-bar-track" role="img" aria-label="${escapeHtml(label)}: ${protectedCount ? 'menos de cinco registros' : `${count} registros`}"><i style="height:${height}%"></i></div><small>${escapeHtml(label)}</small></div>`; }).join('') : '<div class="empty-chart">Sem dados para os filtros escolhidos.</div>'}</div><div class="analytics-chart-note">${isFullAccess ? 'Contagens exatas disponíveis para este perfil.' : 'Contagens menores que 5 são protegidas.'}</div></section>
      <section class="panel map-panel"><div class="panel-header"><div><span class="analytics-panel-eyebrow">DISTRIBUIÇÃO TERRITORIAL</span><h2 class="panel-title">Registros por bairro</h2><p class="panel-subtitle">Intensidade da cor representa o volume do recorte</p></div><span class="map-scale">0 <i></i> ${isFullAccess ? 'maior' : '5+'}</span></div><div class="map-canvas"><svg viewBox="0 0 310 205" role="img" aria-label="Mapa esquemático com distribuição por bairro">${mapSvg}</svg></div><div class="map-footnote">Mapa esquemático para prototipação · ${isFullAccess ? 'contagens exatas' : 'grupos abaixo de 5 protegidos'}.</div></section>
      <section class="panel report-panel"><div class="panel-header"><div><span class="analytics-panel-eyebrow">SÍNTESE EXECUTIVA</span><h2 class="panel-title">Resumo para relatório</h2><p class="panel-subtitle">O retrato do recorte aplicado</p></div><span class="report-icon">${icon('file')}</span></div><div class="report-summary"><div><span>Registros consultados</span><b>${analyticsDisplayCount(rows.length, isFullAccess)}</b></div><div><span>Bairros com dados</span><b>${neighborhoods.length}</b></div><div><span>Com deficiência</span><b>${analyticsDisplayCount(disabledCount, isFullAccess)}</b></div><div><span>Referência</span><b>${escapeHtml(periodLabel)}</b></div><div><span>Atualizada em</span><b>${escapeHtml(updateLabel)}</b></div></div><div class="report-callout">O relatório considera os filtros, indicadores e gráficos exibidos nesta análise.</div><button class="button button-primary report-export" data-action="export-analysis">${icon('download')} Exportar relatório PDF</button></section></div>
    <section class="panel cross-panel"><div class="panel-header"><div><span class="analytics-panel-eyebrow">ANÁLISE COMBINADA</span><h2 class="panel-title">Cor/raça por gênero</h2><p class="panel-subtitle">Matriz de distribuição dos registros no recorte aplicado</p></div>${crossBadge}</div><div class="table-wrap"><table class="analytics-heatmap"><thead><tr><th>Cor/raça</th>${filterOptions.gender.map(gender => `<th>${escapeHtml(gender)}</th>`).join('')}</tr></thead><tbody>${filterOptions.race.map(race => `<tr><td class="row-primary">${escapeHtml(race)}</td>${filterOptions.gender.map(gender => { const count = rows.filter(row => row.race === race && row.gender === gender).length; const suppressed = !isFullAccess && count > 0 && count < ANALYTICS_MIN_GROUP_SIZE; const shade = !suppressed && count ? Math.min(0.42, 0.08 + count / crossMax * 0.34) : 0; return `<td class="${suppressed ? 'is-suppressed' : count ? 'has-value' : 'is-empty'}" ${shade ? `style="--heat:${shade.toFixed(2)}"` : ''} aria-label="${escapeHtml(race)} e ${escapeHtml(gender)}: ${suppressed ? 'contagem protegida, menos de cinco' : count}">${analyticsDisplayCount(count, isFullAccess)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><div class="analytics-chart-note">${isFullAccess ? 'A matriz apresenta contagens exatas.' : 'Valores de 1 a 4 são exibidos como “&lt;5”; zeros indicam ausência de registros no recorte.'}</div></section>
    ${renderAnalyticsBottomSection(rows)}</div>`;
}

function renderDataChat() {
  const isFullAccess = hasPermission('canViewNonAnonymized');
  const accessNote = isFullAccess
    ? 'Como administrador, você pode consultar os dados completos e identificados.'
    : 'Utilize perguntas em linguagem natural para explorar indicadores e cruzamentos da base.';
  const disclaimer = isFullAccess
    ? 'As respostas serão apresentadas conforme as permissões do perfil administrador.'
    : 'As respostas serão apresentadas conforme os dados disponíveis para o seu perfil.';

  return `${heading('ANÁLISE ASSISTIDA', 'Pergunte aos dados', 'Faça perguntas em linguagem natural sobre a base do Observatório.', `<span class="status status-info">Text-to-SQL</span>`)}
    <div class="chat-layout"><aside class="panel chat-help-panel"><span class="chat-help-icon">${icon('chat')}</span><h2>Explore os dados conversando</h2><p>O recurso Text-to-SQL transforma perguntas em consultas para apoiar a análise da base.</p><div class="chat-help-label">EXEMPLOS DE PERGUNTAS</div><div class="chat-example">Quantas pessoas com deficiência há por bairro?</div><div class="chat-example">Como se distribuem as faixas etárias?</div><div class="chat-example">Cruze escolaridade e cor/raça.</div><div class="chat-access-note">${icon(isFullAccess ? 'lock' : 'chat')} ${accessNote}</div></aside>
      <section class="panel chat-window"><header class="chat-window-header"><span class="chat-bot-avatar">${icon('chart')}</span><span><b>Assistente do Observatório</b><small>Text-to-SQL · Protótipo visual</small></span><span class="chat-status"><i></i> Demonstração</span></header><div class="chat-messages"><div class="chat-date-separator">HOJE</div><div class="chat-message assistant-message"><span class="chat-bot-avatar small">${icon('chart')}</span><div><b>Assistente</b><p>Olá! Posso ajudar a explorar os dados demográficos de Alagoinhas. Escreva uma pergunta sobre a base para começar.</p><small>Esta tela demonstra o chat; a integração Text-to-SQL ainda não está conectada.</small></div></div></div><div class="chat-compose"><textarea placeholder="Pergunte algo sobre os dados..." aria-label="Digite sua pergunta" disabled></textarea><button class="button button-primary" disabled>${icon('search')} Enviar</button></div><div class="chat-disclaimer">${disclaimer}</div></section></div>`;
}

function renderCycles() {
  const current = state.cycles.find(cycle => cycle.status === 'Ativo');
  return `${heading('CONFIGURAÇÃO DA PESQUISA', 'Ciclos de pesquisa', 'Organize os períodos censitários e defina parâmetros para novas entrevistas.', `<button class="button button-primary" data-action="open-cycle-modal">${icon('plus')} Novo ciclo</button>`)}
    <section class="panel cycle-hero"><div class="cycle-hero-top"><div class="cycle-hero-ident"><span class="cycle-badge">${icon('calendar')}</span><div><h2>${escapeHtml(current?.name || 'Nenhum ciclo ativo')}</h2><p>Base censitária oficial · atualizado por ciclo de pesquisa</p></div></div>${current ? '<span class="status status-active">Ciclo ativo</span>' : '<span class="status status-inactive">Sem ciclo ativo</span>'}</div>
      <div class="cycle-hero-stats"><div><small>Período</small><b>${current?.period || '—'}</b></div><div><small>Início previsto</small><b>${current?.start || '—'}</b></div><div><small>Encerramento previsto</small><b>${current?.end || '—'}</b></div></div>
    </section>
    <div class="settings-grid"><section class="panel setting-panel"><h3>Intervalo mínimo entre entrevistas</h3><p>Defina quanto tempo deve passar antes que uma pessoa possa ser entrevistada novamente. O prazo ainda precisa ser validado pela SEDES.</p>
      <form id="interval-form"><label class="field-label" for="interval-days">Prazo configurado</label><div class="interval-control"><input class="input" id="interval-days" type="number" min="1" max="3650" placeholder="Ex.: 180" value="${escapeHtml(state.intervalDays)}" /><select class="select-field" aria-label="Unidade do intervalo"><option selected>dias</option></select></div><small class="field-help">${state.intervalDays ? 'Parâmetro de demonstração salvo nesta sessão.' : 'Nenhum prazo foi definido neste protótipo.'}</small><div class="setting-actions"><span class="saved-note" id="interval-feedback"></span><button class="button button-outline" type="submit">Salvar parâmetro</button></div></form>
    </section><aside class="panel timeline-panel"><h3>Atualizações recentes</h3>${state.cycles.map(cycle => `<div class="timeline-item ${cycle.status === 'Ativo' ? '' : 'past'}"><span class="timeline-dot"></span><span class="timeline-copy"><b>${escapeHtml(cycle.name)} ${cycle.status === 'Ativo' ? '<span class="status status-active">Ativo</span>' : ''}</b><small>${cycle.status === 'Ativo' ? 'Ciclo em andamento' : `Período ${cycle.period} · ${cycle.status.toLocaleLowerCase('pt-BR')}`}</small></span></div>`).join('')}</aside></div>
    <section class="panel past-cycles"><div class="panel-header"><div><h2 class="panel-title">Histórico de ciclos</h2><p class="panel-subtitle">Consulte períodos de pesquisa anteriores e o ciclo vigente.</p></div></div><div class="table-wrap"><table><thead><tr><th>Ciclo</th><th>Período</th><th>Data de início</th><th>Data de encerramento</th><th>Status</th></tr></thead><tbody>${state.cycles.map(cycle => `<tr><td class="row-primary">${escapeHtml(cycle.name)}</td><td><span class="cycle-period">${cycle.period}</span></td><td>${cycle.start}</td><td>${cycle.end}</td><td><span class="status ${cycle.status === 'Ativo' ? 'status-active' : 'status-closed'}">${cycle.status}</span></td></tr>`).join('')}</tbody></table></div></section>`;
}

function renderQuestionnaires() {
  const pending = state.questionnaires.filter(item => item.status === 'pending');
  const completed = state.questionnaires.filter(item => item.status !== 'pending');
  const list = state.approvalFilter === 'pending' ? pending : completed;
  return `${heading('GOVERNANÇA DOS QUESTIONÁRIOS', 'Questionários', 'Revise as alterações propostas antes que uma nova versão entre em uso.', `<button class="button button-outline" data-action="questionnaire-guide">${icon('help')} Sobre as aprovações</button>`)}
    <div class="approval-intro"><span class="approval-intro-icon">${icon('clipboard')}</span><span class="approval-intro-copy"><b>${pending.length ? `${pending.length} alteração(ões) aguardando sua aprovação` : 'Nenhuma alteração aguardando aprovação'}</b><small>A administração da SEDES aprova mudanças estruturais nos instrumentos de coleta.</small></span><span class="approval-count">${pending.length}</span></div>
    <div class="toolbar" style="margin-bottom:12px"><button class="button ${state.approvalFilter === 'pending' ? 'button-primary' : 'button-outline'}" data-action="approval-filter" data-filter="pending">Pendentes (${pending.length})</button><button class="button ${state.approvalFilter === 'history' ? 'button-primary' : 'button-outline'}" data-action="approval-filter" data-filter="history">Decididos (${completed.length})</button></div>
    <div class="approval-list">${list.length ? list.map(item => `<article class="panel approval-card"><div class="approval-card-top"><div class="approval-title-wrap"><span class="questionnaire-icon">${icon('clipboard')}</span><div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.summary)}</p><div class="change-chips">${item.changes.slice(0, 3).map(change => `<span class="change-chip">${escapeHtml(change)}</span>`).join('')}</div></div></div><span class="status ${item.status === 'pending' ? 'status-pending' : item.status === 'approved' ? 'status-approved' : 'status-inactive'}">${item.status === 'pending' ? 'Aguardando aprovação' : item.status === 'approved' ? 'Aprovado' : 'Rejeitado'}</span></div><div class="approval-meta"><span>Solicitado por <b>${escapeHtml(item.requester)}</b></span><span>Perfil <b>${escapeHtml(item.profile)}</b></span><span>Versão <b>${item.version}</b></span><span>${item.date}</span></div><div class="approval-card-bottom"><small>Confira o resumo e os campos alterados antes de decidir.</small><div class="approval-actions">${item.status === 'pending' ? `<button class="button button-outline" data-action="review-questionnaire" data-id="${item.id}">Analisar alteração</button>` : `<button class="button button-outline" data-action="review-questionnaire" data-id="${item.id}">${icon('eye')} Ver decisão</button>`}</div></div></article>`).join('') : `<section class="panel"><div class="empty-state"><span class="empty-icon">${icon(state.approvalFilter === 'pending' ? 'check' : 'clipboard')}</span><strong>${state.approvalFilter === 'pending' ? 'Tudo em dia' : 'Nenhuma decisão registrada'}</strong>${state.approvalFilter === 'pending' ? 'Novas solicitações de alteração aparecerão aqui.' : 'As decisões sobre alterações aparecerão nesta lista.'}</div></section>`}</div>`;
}

function renderLinks() {
  return `${heading('COLETA POR LINK', 'Formulários externos', 'Gere links para pesquisas temáticas e eventos compartilhados fora do aplicativo de campo.', `<span class="status status-info">Pesquisa anônima</span>`)}
    <div class="forms-layout"><section class="panel form-builder"><h2>Gerar novo link</h2><p>Configure a identificação do formulário e disponibilize um endereço para compartilhamento.</p>
      <form id="link-form"><div class="form-grid"><div class="form-field full"><label class="field-label" for="link-title">Nome da pesquisa</label><input class="input" id="link-title" name="title" placeholder="Ex.: Levantamento da Feira Cidadã" required maxlength="80" /></div><div class="form-field"><label class="field-label" for="link-questionnaire">Questionário</label><select id="link-questionnaire" name="questionnaire" class="select-field"><option>Pesquisa temática da SEDES</option><option>Formulário de evento comunitário</option><option>Questionário censitário simplificado</option></select></div><div class="form-field"><label class="field-label" for="link-expiration">Disponibilidade</label><select id="link-expiration" name="expiration" class="select-field"><option>Sem data definida</option><option>7 dias</option><option>30 dias</option></select></div></div>
      <div class="anonymous-note">${icon('lock')}<span><b>Formulário sem identificação pessoal</b>Este link destina-se à pesquisa temática anônima e não solicita CPF, nome ou outro identificador pessoal.</span></div><button class="button button-primary" type="submit">${icon('link')} Gerar link</button></form><div id="new-link-output"></div>
    </section><aside class="panel form-side-panel"><h3>Links gerados recentemente</h3><p>Links ilustrativos nesta sessão. O protótipo não publica formulários em um servidor.</p><div id="link-history">${linkRows()}</div></aside></div>`;
}

function linkRows() {
  if (!state.links.length) return `<div class="empty-state" style="padding:18px 5px"><strong>Nenhum link gerado</strong>Os links criados aparecerão aqui.</div>`;
  return state.links.map(link => `<div class="link-history-item"><span class="link-history-icon">${icon('link')}</span><span class="link-history-copy"><b>${escapeHtml(link.title)}</b><small>${escapeHtml(link.code)} · ${escapeHtml(link.created)}</small></span><span class="status status-active">${link.status}</span></div>`).join('');
}

/* ==========================================================================
   7. MODAIS, PRIVACIDADE DE IDENTIFICADORES E AÇÕES DE GESTÃO
   ========================================================================== */
function openModal(title, description, body, footer, wide = false) {
  maskPrivateIdentifiers();
  $('#modal-root').innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header"><div><h2 id="modal-title">${title}</h2><p>${description}</p></div><button class="close-modal" data-action="close-modal" aria-label="Fechar">${icon('close')}</button></header><div class="modal-body">${body}</div>${footer ? `<footer class="modal-footer">${footer}</footer>` : ''}</section></div>`;
  const focusTarget = $('input,select,textarea,button', $('#modal-root'));
  focusTarget?.focus();
}

function closeModal() { maskPrivateIdentifiers(); $('#modal-root').innerHTML = ''; }

function maskPrivateIdentifiers() {
  if (privateDataTimer) clearInterval(privateDataTimer);
  privateDataTimer = null;
  const name = $('#private-name');
  const cpf = $('#private-cpf');
  const button = $('#privacy-reveal-button');
  const status = $('#privacy-reveal-status');
  if (name) name.textContent = 'Oculto por padrão';
  if (cpf) cpf.textContent = '***.***.***-**';
  if (button) {
    button.disabled = false;
    button.dataset.action = 'reveal-private-record';
    button.innerHTML = `${icon('eye')} Revelar por 15 s`;
  }
  if (status) status.textContent = 'A identificação será ocultada automaticamente.';
}

function revealPrivateIdentifiers(id) {
  if (!hasPermission('canViewNonAnonymized')) return;
  const record = state.database.find(item => item.id === id) || state.records.find(item => item.id === id);
  const name = $('#private-name');
  const cpf = $('#private-cpf');
  const button = $('#privacy-reveal-button');
  const status = $('#privacy-reveal-status');
  if (!record || !name || !cpf || !button) return;
  maskPrivateIdentifiers();
  name.textContent = record.name;
  cpf.textContent = record.cpf;
  button.disabled = false;
  button.dataset.action = 'hide-private-record';
  let secondsLeft = 15;
  button.innerHTML = `${icon('eye-off')} Ocultar agora (${secondsLeft}s)`;
  if (status) status.textContent = 'Visível por até 15 segundos. Clique no botão para ocultar antes se desejar.';
  privateDataTimer = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) { maskPrivateIdentifiers(); return; }
    const currentButton = $('#privacy-reveal-button');
    if (currentButton) currentButton.innerHTML = `${icon('eye-off')} Ocultar agora (${secondsLeft}s)`;
  }, 1000);
}

function privateIdentifiersMarkup(record) {
  return `<div class="privacy-identifiers"><div><small>Nome completo</small><b id="private-name">Oculto por padrão</b></div><div><small>CPF</small><b id="private-cpf" class="cpf">***.***.***-**</b></div><button class="button button-outline" id="privacy-reveal-button" data-action="reveal-private-record" data-id="${record.id}">${icon('eye')} Revelar por 15 s</button><small class="privacy-reveal-status" id="privacy-reveal-status">Oculta ao fechar ou após 15 segundos.</small></div>`;
}

function userFormMarkup(user = null) {
  return `<form id="user-form"><input type="hidden" name="id" value="${user?.id || ''}" /><div class="modal-grid"><div class="form-field full"><label class="field-label" for="user-name">Nome completo</label><input class="input" id="user-name" name="name" required maxlength="80" value="${escapeHtml(user?.name || '')}" placeholder="Digite o nome do usuário" /></div><div class="form-field full"><label class="field-label" for="user-email">E-mail institucional</label><input class="input" id="user-email" name="email" type="email" required maxlength="100" value="${escapeHtml(user?.email || '')}" placeholder="nome@sedes.ba.gov.br" /></div><div class="form-field full"><label class="field-label" for="user-profile">Perfil de acesso</label><select class="select-field" id="user-profile" name="profile" required style="width:100%"><option value="">Selecione um perfil</option>${['Administrador da SEDES', 'Membro da SEDES', 'Entrevistador'].map(role => `<option ${user?.profile === role ? 'selected' : ''}>${role}</option>`).join('')}</select><small class="field-help">O perfil determina o acesso às funcionalidades e aos dados.</small></div>${user ? `<div class="form-field full"><label class="field-label" for="user-status">Situação</label><select class="select-field" id="user-status" name="active" style="width:100%"><option value="true" ${user.active ? 'selected' : ''}>Ativo</option><option value="false" ${!user.active ? 'selected' : ''}>Inativo</option></select></div>` : ''}</div></form>`;
}

function openUserModal(user = null) {
  if (!hasPermission('canManageUsers')) return;
  const title = user ? 'Editar usuário' : 'Cadastrar usuário';
  openModal(title, user ? 'Atualize os dados e o perfil de acesso desta pessoa.' : 'Preencha os dados para criar um novo acesso ao sistema.', userFormMarkup(user), `<button class="button button-outline" data-action="close-modal">Cancelar</button><button class="button button-primary" data-action="submit-user">${user ? 'Salvar alterações' : 'Cadastrar usuário'}</button>`);
}

function submitUser() {
  if (!hasPermission('canManageUsers')) return;
  const form = $('#user-form');
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const id = data.get('id');
  if (id) {
    const user = state.users.find(item => item.id === id);
    if (!user) return;
    Object.assign(user, { name: data.get('name').trim(), email: data.get('email').trim(), profile: data.get('profile'), active: data.get('active') === 'true' });
    user.initials = initials(user.name);
    showToast('Dados do usuário atualizados.');
  } else {
    const name = data.get('name').trim();
    state.users.unshift({ id: `u-${Date.now()}`, name, email: data.get('email').trim(), profile: data.get('profile'), active: true, last: 'Nunca acessou', initials: initials(name) });
    showToast('Usuário cadastrado nesta demonstração.');
  }
  state.userQuery = '';
  closeModal(); renderPage();
}

function reviewRecord(id) {
  if (!hasPermission('canReviewQuality')) return;
  const record = state.records.find(item => item.id === id);
  if (!record) return;
  const body = `<div class="detail-strip"><div><small>Identificador</small><b>${record.id}</b></div><div><small>CPF</small><b>Oculto por padrão</b></div><div><small>Bairro informado</small><b>${escapeHtml(record.neighborhood)}</b></div></div>${privateIdentifiersMarkup(record)}<div class="warning-copy">${icon('alert')} Sinalização: <strong>${escapeHtml(record.type)}</strong> — ${escapeHtml(record.reason)}</div><div class="detail-section-title">Resumo do registro demonstrativo</div><div class="detail-answer"><span>Faixa etária</span><b>25 a 29 anos</b></div><div class="detail-answer"><span>Escolaridade</span><b>Ensino Médio completo</b></div><div class="detail-answer"><span>Origem</span><b>Coleta censitária · ${escapeHtml(record.date)}</b></div><div class="detail-answer"><span>Status de revisão</span><b>Precisa de conferência</b></div><p class="field-help">Os campos acima ilustram a consulta administrativa. Nenhum dado real está armazenado no protótipo.</p>`;
  const footer = `<button class="button button-danger" data-action="delete-record" data-id="${id}">Excluir registro</button><span class="toolbar-spacer"></span><button class="button button-outline" data-action="edit-record" data-id="${id}">${icon('edit')} Editar</button><button class="button button-primary" data-action="validate-record" data-id="${id}">${icon('check')} Validar registro</button>`;
  openModal('Revisar registro', 'Consulte os dados identificados e decida como tratar a sinalização.', body, footer, true);
}

function viewDatabaseRecord(id) {
  if (!hasPermission('canViewNonAnonymized')) return;
  const record = state.database.find(item => item.id === id);
  if (!record) return;
  const fields = [
    ['Bairro de residência', record.neighborhood], ['Faixa etária', record.age],
    ['Distrito', record.district], ['Território', `Zona ${record.territory}`], ['Raça/cor autodeclarada', record.race],
    ['Identidade de gênero', record.gender], ['Orientação sexual', record.orientation], ['Escolaridade', record.education],
    ['Classificação de renda', record.income], ['Pessoa com deficiência', record.disability],
    ['Situação de rua', record.streetSituation], ['Ciclo de pesquisa', record.cycle]
  ];
  const body = `<div class="detail-strip"><div><small>Registro</small><b>${record.id}</b></div><div><small>Identificação</small><b>Oculta por padrão</b></div><div><small>Perfil com acesso</small><b>Administrador SEDES</b></div></div>${privateIdentifiersMarkup(record)}<div class="detail-section-title">Dados armazenados</div>${fields.map(([label, value]) => `<div class="detail-answer"><span>${label}</span><b>${escapeHtml(value)}</b></div>`).join('')}<p class="field-help">Registro totalmente demonstrativo; os dados exibidos não correspondem a uma pessoa real.</p>`;
  openModal('Dados do registro', `Registro ${record.id}`, body, `<button class="button button-primary" data-action="close-modal">Fechar</button>`);
}

function openEditRecord(id) {
  if (!hasPermission('canReviewQuality')) return;
  const record = state.records.find(item => item.id === id);
  if (!record) return;
  const body = `<form id="record-form"><input type="hidden" name="id" value="${id}" /><div class="modal-grid"><div class="form-field full"><label class="field-label">Identificador do registro</label><input class="input" value="${id}" disabled /></div><div class="form-field"><label class="field-label" for="record-cpf">CPF (oculto ao editar)</label><input class="input" id="record-cpf" name="cpf" type="password" value="${escapeHtml(record.cpf)}" autocomplete="new-password" /></div><div class="form-field"><label class="field-label" for="record-neighborhood">Bairro</label><input class="input" id="record-neighborhood" name="neighborhood" value="${escapeHtml(record.neighborhood)}" /></div><div class="form-field full"><label class="field-label" for="record-review-note">Nota da revisão</label><textarea class="input input-area" id="record-review-note" name="reason">${escapeHtml(record.reason)}</textarea></div></div><small class="field-help">Dados demonstrativos: as alterações ficam apenas na memória desta página.</small></form>`;
  openModal('Editar registro', 'Corrija os campos necessários após conferir a entrevista.', body, `<button class="button button-outline" data-action="review-record" data-id="${id}">Voltar</button><button class="button button-primary" data-action="save-record">Salvar alterações</button>`);
}

function saveRecord() {
  if (!hasPermission('canReviewQuality')) return;
  const form = $('#record-form');
  const data = new FormData(form);
  const record = state.records.find(item => item.id === data.get('id'));
  if (record) {
    record.cpf = data.get('cpf').trim();
    record.neighborhood = data.get('neighborhood').trim();
    record.reason = data.get('reason').trim();
    showToast('Registro atualizado para demonstração.');
  }
  closeModal(); renderPage();
}

function validateRecord(id) {
  if (!hasPermission('canReviewQuality')) return;
  const record = state.records.find(item => item.id === id);
  if (record) record.status = 'validated';
  closeModal(); renderPage(); showToast('Registro marcado como validado.');
}

function deleteRecord(id) {
  if (!hasPermission('canReviewQuality')) return;
  const record = state.records.find(item => item.id === id);
  if (!record || !window.confirm('Excluir este registro demonstrativo da fila?')) return;
  state.records = state.records.filter(item => item.id !== id);
  closeModal(); renderPage(); showToast('Registro removido desta demonstração.');
}

function openCycleModal() {
  if (!hasPermission('canManageCycles')) return;
  const body = `<form id="cycle-form"><div class="modal-grid"><div class="form-field full"><label class="field-label" for="cycle-name">Nome do ciclo</label><input class="input" id="cycle-name" name="name" required maxlength="60" placeholder="Ex.: Ciclo Censitário 2028" /></div><div class="form-field"><label class="field-label" for="cycle-start">Data de início</label><input class="input" id="cycle-start" name="start" type="date" required /></div><div class="form-field"><label class="field-label" for="cycle-end">Data de encerramento</label><input class="input" id="cycle-end" name="end" type="date" required /></div><div class="form-field full"><label class="field-label" for="cycle-status">Situação inicial</label><select class="select-field" id="cycle-status" name="status" style="width:100%"><option selected>Planejado</option><option>Ativo</option></select></div></div></form>`;
  openModal('Configurar ciclo', 'Registre um novo período de pesquisa censitária.', body, `<button class="button button-outline" data-action="close-modal">Cancelar</button><button class="button button-primary" data-action="submit-cycle">Criar ciclo</button>`);
}

function submitCycle() {
  if (!hasPermission('canManageCycles')) return;
  const form = $('#cycle-form');
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const startDate = new Date(`${data.get('start')}T12:00:00`);
  const endDate = new Date(`${data.get('end')}T12:00:00`);
  if (endDate < startDate) { showToast('A data de encerramento precisa ser posterior ao início.'); return; }
  const format = date => date.toLocaleDateString('pt-BR');
  if (data.get('status') === 'Ativo') state.cycles.filter(cycle => cycle.status === 'Ativo').forEach(cycle => cycle.status = 'Encerrado');
  state.cycles.unshift({ id: `c-${Date.now()}`, name: data.get('name').trim(), period: `${startDate.getFullYear()}–${endDate.getFullYear()}`, start: format(startDate), end: format(endDate), status: data.get('status') });
  closeModal(); renderPage(); showToast('Ciclo criado nesta demonstração.');
}

function openQuestionnaire(id) {
  if (!hasPermission('canManageQuestionnaires')) return;
  const item = state.questionnaires.find(entry => entry.id === id);
  if (!item) return;
  const changes = item.changes.map(change => `<div class="diff-row"><span class="diff-mark">+</span>${escapeHtml(change)}</div>`).join('');
  const body = `<div class="detail-strip"><div><small>Versão atual</small><b>${item.version.split(' → ')[0]}</b></div><div><small>Versão proposta</small><b>${item.version.split(' → ')[1]}</b></div><div><small>Solicitante</small><b>${escapeHtml(item.requester)}</b></div></div><p style="color:#718592;font-size:10px;line-height:1.6;margin:0">${escapeHtml(item.summary)}</p><div class="diff-box"><b>Resumo das alterações propostas</b>${changes}</div>${item.status === 'pending' ? '<div class="warning-copy" style="margin-top:12px">A aprovação disponibiliza a nova versão do questionário para os fluxos correspondentes.</div>' : `<div class="detail-section-title">Decisão registrada</div><div class="detail-answer"><span>Status</span><b>${item.status === 'approved' ? 'Aprovado' : 'Rejeitado'}</b></div>`}`;
  const footer = item.status === 'pending' ? `<button class="button button-outline" data-action="close-modal">Voltar</button><span class="toolbar-spacer"></span><button class="button button-danger" data-action="decide-questionnaire" data-id="${id}" data-decision="rejected">Rejeitar</button><button class="button button-primary" data-action="decide-questionnaire" data-id="${id}" data-decision="approved">${icon('check')} Aprovar alteração</button>` : `<button class="button button-primary" data-action="close-modal">Fechar</button>`;
  openModal('Analisar alteração', item.title, body, footer, true);
}

function decideQuestionnaire(id, decision) {
  if (!hasPermission('canManageQuestionnaires')) return;
  const item = state.questionnaires.find(entry => entry.id === id);
  if (!item) return;
  if (decision === 'rejected' && !window.confirm('Rejeitar esta proposta de alteração?')) return;
  item.status = decision;
  state.approvalFilter = 'history';
  closeModal(); renderPage(); showToast(decision === 'approved' ? 'Alteração aprovada nesta demonstração.' : 'Alteração rejeitada nesta demonstração.');
}

function generateLink(form) {
  if (!hasPermission('canManageLinks')) return;
  const data = new FormData(form);
  const title = data.get('title').trim();
  if (!title) return;
  const code = `DEMO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  state.links.unshift({ title, code, created: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }), status: 'Ativo' });
  const url = `https://exemplo.sedes.ba.gov.br/formulario/${code.toLowerCase()}`;
  $('#new-link-output').innerHTML = `<div class="generated-link"><div class="generated-link-head"><span>${icon('check')} Link gerado para demonstração</span><span class="status status-info">Anônimo</span></div><div class="generated-link-code"><code>${url}</code><button class="table-action" data-action="copy-link" data-link="${url}" title="Copiar link" aria-label="Copiar link">${icon('copy')}</button></div><small class="field-help">Este endereço é ilustrativo; o protótipo não publica um formulário real.</small></div>`;
  $('#link-history').innerHTML = linkRows();
  form.reset();
  showToast('Link demonstrativo gerado.');
}

function openProfileModal() {
  const role = currentRole();
  if (!role) return;
  const body = `
    <div class="detail-strip">
      <div><small>Nome</small><b>${escapeHtml(role.name)}</b></div>
      <div><small>Perfil</small><b>${escapeHtml(role.roleLabel)}</b></div>
      <div><small>CPF autenticado</small><b class="cpf">${escapeHtml(state.auth.cpf || '—')}</b></div>
    </div>
    <p style="font-size:10px;line-height:1.6;color:#667a88;margin:0">
      ${role.id === 'admin'
        ? 'Você está conectado como Administrador SEDES, com acesso às áreas de gestão e à consulta completa da base.'
        : 'Você está conectado como Membro da SEDES, com acesso a indicadores, análises e consulta à base do Observatório.'}
    </p>
  `;
  const footer = `
    <button class="button button-outline" data-action="close-modal">Fechar</button>
    <button class="button button-danger" data-action="logout">${icon('logout')} Sair da conta</button>
  `;
  openModal('Sessão atual', 'Informações do usuário autenticado nesta sessão.', body, footer);
}

function openHelpModal() {
  const isAdmin = hasPermission('canManageUsers');
  const body = isAdmin
    ? `<p style="font-size:10px;line-height:1.7;color:#627786">Como <strong>Administrador SEDES</strong>, você tem acesso completo ao Observatório: Visão geral, Análise de dados, Pergunte aos dados (IA), Coleta de Dados com visualização identificada, Usuários, Qualidade dos dados, Ciclos de pesquisa, Questionários e Formulários externos.</p>`
    : `<p style="font-size:10px;line-height:1.7;color:#627786">Como <strong>Membro da SEDES</strong>, você pode consultar a Visão geral, explorar recortes na Análise de dados, utilizar o assistente Pergunte aos dados (IA) e filtrar registros em Coleta de Dados.</p>`;
  openModal('Guia do sistema', 'Orientações de uso conforme o seu perfil de acesso.', body, `<button class="button button-primary" data-action="close-modal">Entendi</button>`);
}

function openNotificationsModal() {
  const isAdmin = hasPermission('canReviewQuality');
  const body = isAdmin
    ? `<div class="detail-answer"><span>Qualidade dos dados</span><b>${state.records.filter(r => r.status === 'pending').length} registro(s) pendente(s)</b></div><div class="detail-answer"><span>Questionários</span><b>${state.questionnaires.filter(q => q.status === 'pending').length} alteração(ões) para aprovar</b></div>`
    : `<div class="detail-answer"><span>Base estatística</span><b>${state.database.length} registros disponíveis</b></div><div class="detail-answer"><span>Territórios</span><b>Sede e Zona Rural atualizados</b></div>`;
  openModal('Notificações', 'Resumo de avisos para o seu perfil.', body, `<button class="button button-primary" data-action="close-modal">Fechar</button>`);
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `${icon('check')}${escapeHtml(message)}`;
  $('#toast-root').append(toast);
  setTimeout(() => toast.remove(), 3200);
}

/* ==========================================================================
   8. EVENTOS GLOBAIS E INICIALIZAÇÃO
   ========================================================================== */
document.addEventListener('click', async event => {
  const pageButton = event.target.closest('[data-page]');
  if (pageButton) { event.preventDefault(); setPage(pageButton.dataset.page); return; }

  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'enter-interviewer') { enterMode('interviewer'); return; }
  if (action === 'enter-panel') { enterMode('panel'); return; }
  if (action === 'enter-external-forms') { enterMode('external-forms'); return; }
  if (action === 'back-to-launcher') { enterMode('launcher'); return; }

  if (action === 'toggle-password') {
    state.auth.showPassword = !state.auth.showPassword;
    const input = $('#login-password');
    if (input) {
      input.type = state.auth.showPassword ? 'text' : 'password';
      button.innerHTML = icon(state.auth.showPassword ? 'eye-off' : 'eye');
      button.setAttribute('aria-label', state.auth.showPassword ? 'Ocultar senha' : 'Mostrar senha');
    }
    return;
  }
  if (action === 'open-forgot-password') {
    state.auth.screen = 'forgot';
    state.auth.forgotSubmitted = false;
    state.auth.forgotError = '';
    if (!state.auth.forgotCpf && state.auth.loginCpf) state.auth.forgotCpf = state.auth.loginCpf;
    renderAuthView();
    return;
  }
  if (action === 'back-to-login') {
    state.auth.screen = 'login';
    state.auth.forgotSubmitted = false;
    state.auth.forgotError = '';
    renderAuthView();
    return;
  }
  if (action === 'logout') { logout(); return; }
  if (action === 'open-profile') { openProfileModal(); return; }
  if (action === 'open-help') { openHelpModal(); return; }
  if (action === 'open-notifications') { openNotificationsModal(); return; }

  if (!state.auth.authenticated) return;

  if (action === 'open-users') { setPage('users'); return; }
  if (action === 'open-user-modal') { openUserModal(); return; }
  if (action === 'edit-user') { openUserModal(state.users.find(user => user.id === id)); return; }
  if (action === 'toggle-user') {
    if (!hasPermission('canManageUsers')) return;
    const user = state.users.find(item => item.id === id);
    if (user) { user.active = !user.active; renderPage(); showToast(`Acesso de ${user.name} ${user.active ? 'ativado' : 'inativado'}.`); }
    return;
  }
  if (action === 'submit-user') { submitUser(); return; }
  if (action === 'close-modal') { closeModal(); return; }
  if (action === 'backdrop-close' && event.target === button) { closeModal(); return; }
  if (action === 'review-record') { reviewRecord(id); return; }
  if (action === 'view-database-record') { viewDatabaseRecord(id); return; }
  if (action === 'reveal-private-record') { revealPrivateIdentifiers(id); return; }
  if (action === 'hide-private-record') { maskPrivateIdentifiers(); return; }
  if (action === 'clear-collection-filters') { state.collectionApplied = {}; renderPage(); return; }
  if (action === 'clear-analytics-filters') { state.analyticsApplied = {}; renderPage(); return; }
  if (action === 'export-collection') {
    const count = state.page === 'analytics' ? analyticsRows().length : filteredData(state.collectionApplied).length;
    showToast(`Exportação demonstrativa preparada para ${count} registro(s).`);
    return;
  }
  if (action === 'export-analysis') {
    showToast('Relatório PDF demonstrativo preparado para o recorte atual.');
    return;
  }
  if (action === 'edit-record') { openEditRecord(id); return; }
  if (action === 'save-record') { saveRecord(); return; }
  if (action === 'validate-record') { validateRecord(id); return; }
  if (action === 'delete-record') { deleteRecord(id); return; }
  if (action === 'open-cycle-modal') { openCycleModal(); return; }
  if (action === 'submit-cycle') { submitCycle(); return; }
  if (action === 'approval-filter') { state.approvalFilter = button.dataset.filter; renderPage(); return; }
  if (action === 'review-questionnaire') { openQuestionnaire(id); return; }
  if (action === 'decide-questionnaire') { decideQuestionnaire(id, button.dataset.decision); return; }
  if (action === 'questionnaire-guide') {
    if (!hasPermission('canManageQuestionnaires')) return;
    openModal('Sobre as aprovações', 'Governança das mudanças nos instrumentos de coleta.', '<p style="font-size:10px;line-height:1.7;color:#718592">As propostas de alteração ficam disponíveis para análise da administração da SEDES. Revise o resumo e os campos alterados antes de aprovar. A nova versão aprovada pode ser utilizada nos próximos ciclos ou formulários correspondentes.</p>', `<button class="button button-primary" data-action="close-modal">Entendi</button>`);
    return;
  }
  if (action === 'copy-link') {
    try { await navigator.clipboard.writeText(button.dataset.link); showToast('Endereço copiado.'); }
    catch { showToast('Selecione e copie o endereço exibido.'); }
    return;
  }
  if (action === 'refresh-records') { renderPage(); showToast('Fila atualizada.'); return; }
  if (action === 'mobile-menu') { $('#sidebar').classList.toggle('open'); return; }
});

document.addEventListener('input', event => {
  if (event.target.id === 'login-cpf') {
    event.target.value = formatCpf(event.target.value);
    state.auth.loginCpf = event.target.value;
    return;
  }
  if (event.target.id === 'forgot-cpf') {
    event.target.value = formatCpf(event.target.value);
    state.auth.forgotCpf = event.target.value;
    return;
  }
  if (event.target.id === 'user-search') {
    state.userQuery = event.target.value;
    const selection = event.target.selectionStart;
    $('#user-table-body').innerHTML = userRows();
    $('#user-count').textContent = `${filteredUsers().length} usuário(s)`;
    event.target.focus(); event.target.setSelectionRange(selection, selection);
  }
  if (event.target.id === 'record-search') {
    state.recordQuery = event.target.value;
    const selection = event.target.selectionStart;
    $('#record-table-body').innerHTML = recordRows();
    $('#record-count').textContent = `${filteredRecords().length} registro(s)`;
    event.target.focus(); event.target.setSelectionRange(selection, selection);
  }
});

document.addEventListener('change', event => {
  if (event.target.id === 'user-role-filter') state.userRole = event.target.value;
  if (event.target.id === 'user-status-filter') state.userStatus = event.target.value;
  if (event.target.id === 'user-role-filter' || event.target.id === 'user-status-filter') {
    $('#user-table-body').innerHTML = userRows();
    $('#user-count').textContent = `${filteredUsers().length} usuário(s)`;
  }
  if (event.target.id === 'record-type-filter') {
    state.recordType = event.target.value;
    $('#record-table-body').innerHTML = recordRows();
    $('#record-count').textContent = `${filteredRecords().length} registro(s)`;
  }
});

document.addEventListener('submit', event => {
  if (event.target.id === 'login-form') { event.preventDefault(); handleLoginSubmit(event.target); return; }
  if (event.target.id === 'forgot-form') { event.preventDefault(); handleForgotSubmit(event.target); return; }
  if (!state.auth.authenticated) return;

  if (event.target.id === 'user-form') { event.preventDefault(); submitUser(); }
  if (event.target.id === 'collection-filter-form') {
    event.preventDefault();
    const data = new FormData(event.target);
    const filters = Object.fromEntries(['age', 'gender', 'race', 'education', 'orientation', 'neighborhood', 'district', 'income', 'disability', 'streetSituation', 'cycle'].map(key => [key, data.get(key) || '']));
    filters.territories = data.getAll('territories');
    state.collectionApplied = filters;
    renderPage();
  }
  if (event.target.id === 'analytics-filter-form') {
    event.preventDefault();
    const data = new FormData(event.target);
    state.analyticsApplied = Object.fromEntries([...data.entries()].filter(([, value]) => value));
    renderPage();
  }
  if (event.target.id === 'interval-form') {
    event.preventDefault();
    if (!hasPermission('canManageCycles')) return;
    const value = Number($('#interval-days').value);
    if (!value || value < 1) { $('#interval-feedback').textContent = 'Informe um prazo maior que zero.'; return; }
    state.intervalDays = String(value); renderPage(); showToast('Parâmetro salvo nesta demonstração.');
  }
  if (event.target.id === 'cycle-form') { event.preventDefault(); submitCycle(); }
  if (event.target.id === 'link-form') { event.preventDefault(); generateLink(event.target); }
});

document.addEventListener('visibilitychange', () => { if (document.hidden) maskPrivateIdentifiers(); });
$('#mobile-menu')?.addEventListener('click', () => $('#sidebar').classList.toggle('open'));

window.SedesPortal = {
  enterMode,
  showToast,
  escapeHtml,
  icon
};

restoreSession();
renderPortal();
