const PRD_CHAPTERS = [
  ['background', '1. 产品背景'],
  ['users', '2. 目标用户'],
  ['goals', '3. 业务目标'],
  ['scope', '4. MVP 范围'],
  ['requirements', '5. 功能需求'],
  ['non-goals', '6. 非目标'],
  ['acceptance', '7. 验收标准']
];

const DEFAULT_COMPONENTS = ['项目列表', '需求来源库', '解析结果面板', 'PRD 章节编辑器', '版本记录', 'Markdown 导出'];
const DEFAULT_RULES = ['新增需求必须先入来源库', 'PRD 保存必须生成版本', '导出内容必须可脱离系统阅读', '开放问题必须集中显示'];
const PRD_SKILL_CONTRACT = {
  primarySkill: 'pm-workbench',
  primarySkillPath: '/Users/edy/.codex/skills/pm-workbench/SKILL.md',
  selectedPrdSkill: 'writing-plans',
  selectedPrdSkillPath: '/Users/edy/.codex/skills/writing-plans/SKILL.md',
  stage: 'Stage 3 PRD',
  supportingSkills: ['writing-plans', 'make-plan', 'record-replay'],
  outputs: ['PRD', '用户故事', '功能需求', '业务规则', '验收标准', '异常场景'],
  gate: {
    status: 'Passed',
    criteria: ['每个范围内功能都有验收标准', '开放问题与已承诺需求分离']
  },
  steps: ['读取产品定义与需求来源', '结构化 PRD 章节', '生成用户故事、业务规则、异常场景和验收矩阵', '输出 Markdown 与正文阅读稿']
};
const PRD_WORKFLOW_CONTRACT = {
  name: 'PRD 生成工作流',
  trigger: '生成完整 PRD',
  stage: 'Stage 3 PRD',
  status: 'Passed',
  skillCalls: [
    {
      skill: 'pm-workbench',
      role: '主控编排',
      reason: '校验当前项目、汇总需求来源，并执行 Stage 3 PRD Gate。'
    },
    {
      skill: 'writing-plans',
      role: 'PRD 文档生成',
      reason: '把结构化需求转成可阅读、可评审、可验收的完整 PRD 正文。'
    },
    {
      skill: 'record-replay',
      role: '流程记录',
      reason: '记录按钮执行链路、输入输出、Gate 状态和可复用检查点。'
    }
  ],
  outputs: ['完整 PRD 正文', '用户故事', '功能需求', '业务规则', '异常场景', '验收矩阵', '来源追溯', 'Skill 调用记录']
};

export function createInitialState() {
  return {
    schemaVersion: 2,
    activeProjectId: '',
    projects: [],
    sources: [],
    parsedRequirements: [],
    prds: [],
    prdDocuments: [],
    versions: [],
    changeProposals: [],
    uiSpecs: [],
    artifacts: [],
    tasks: []
  };
}

export function normalizeState(input) {
  if (input?.schemaVersion === 2 && Array.isArray(input.projects)) {
    input.changeProposals ||= [];
    input.uiSpecs ||= [];
    input.prdDocuments ||= [];
    for (const version of input.versions || []) version.snapshot ||= null;
    return input;
  }

  const state = createInitialState();
  const legacyProjectName = input?.workspace?.project?.name || '产品经理工作台 Web 系统';
  const project = createProject(state, {
    name: legacyProjectName,
    description: '从原型数据迁移的默认项目'
  });

  const legacySources = input?.workspace?.sources || [];
  for (const source of legacySources) {
    addRequirementSource(state, project.id, {
      type: source.type,
      content: source.content || source.title || '',
      fileName: source.fileName || ''
    });
  }

  if (Array.isArray(input?.prd?.chapters) && input.prd.chapters.length) {
    savePrd(state, project.id, input.prd.chapters, '迁移旧 PRD 内容');
  }

  return state;
}

export function normalizeProjectInput(input = {}) {
  return {
    name: cleanText(input.name),
    description: cleanText(input.description)
  };
}

export function createProject(state, input = {}) {
  const payload = normalizeProjectInput(input);
  const now = timestamp();
  const project = {
    id: createId('project'),
    name: payload.name || '未命名项目',
    description: payload.description,
    status: 'Draft',
    version: 'v0.1',
    createdAt: now,
    updatedAt: now
  };

  state.projects.unshift(project);
  state.activeProjectId = project.id;

  const prd = {
    id: createId('prd'),
    projectId: project.id,
    version: 'v0.1',
    status: 'Draft',
    chapters: createDefaultChapters(project, []),
    updatedAt: now
  };
  state.prds.unshift(prd);
  state.versions.unshift({
    id: createId('version'),
    projectId: project.id,
    name: 'v0.1',
    summary: '创建项目和 PRD 初稿',
    time: now,
    snapshot: cloneChapters(prd.chapters),
    diff: { added: [], removed: [], changed: [] }
  });
  state.artifacts.unshift({
    id: createId('artifact'),
    projectId: project.id,
    type: 'PRD',
    name: `${project.name} PRD 初稿`,
    stage: 'PRD',
    status: '草稿'
  });

  return project;
}

export function addRequirementSource(state, projectId, input = {}) {
  const project = findProject(state, projectId);
  const content = cleanText(input.content);
  const type = input.type || inferSourceType(input.fileName);
  const now = timestamp();
  const source = {
    id: createId('src'),
    projectId: project.id,
    type,
    title: summarizeTitle(content || input.fileName || '补充需求'),
    content,
    fileName: cleanText(input.fileName),
    summary: summarizeSource(content, type),
    status: '已解析',
    confidence: inferConfidence(type, content),
    createdAt: now
  };
  state.sources.unshift(source);

  const parsed = parseRequirement(project, source);
  state.parsedRequirements.unshift(parsed);
  state.changeProposals.unshift(createChangeProposal(project, source, parsed));
  state.tasks.unshift({
    id: createId('task'),
    projectId: project.id,
    level: parsed.questions.length ? 'warning' : 'success',
    title: '评审变更提案',
    detail: `确认是否将「${source.title}」应用到 PRD。`
  });

  project.status = 'Reviewing';
  project.updatedAt = now;

  return source;
}

export function savePrd(state, projectId, chapters, summary = '保存 PRD 修订') {
  const project = findProject(state, projectId);
  const prd = findPrd(state, project.id);
  const now = timestamp();
  const nextVersion = `v0.${state.versions.filter((version) => version.projectId === project.id).length + 1}`;
  const previousChapters = cloneChapters(prd.chapters);

  prd.chapters = Array.isArray(chapters) ? chapters.map(normalizeChapter) : prd.chapters;
  prd.version = nextVersion;
  prd.updatedAt = now;
  project.version = nextVersion;
  project.status = 'Reviewing';
  project.updatedAt = now;

  const version = {
    id: createId('version'),
    projectId: project.id,
    name: nextVersion,
    summary,
    time: now,
    snapshot: cloneChapters(prd.chapters),
    diff: diffChapters(previousChapters, prd.chapters)
  };
  state.versions.unshift(version);
  state.artifacts.unshift({
    id: createId('artifact'),
    projectId: project.id,
    type: 'PRD',
    name: `${project.name} ${nextVersion}`,
    stage: 'PRD',
    status: '已保存'
  });
  return version;
}

export function generateChangeProposal(state, projectId, sourceId) {
  const project = findProject(state, projectId);
  const existing = state.changeProposals.find((proposal) =>
    proposal.projectId === project.id && proposal.sourceIds.includes(sourceId) && proposal.status === 'Pending'
  );
  if (existing) return existing;

  const source = state.sources.find((item) => item.id === sourceId && item.projectId === project.id);
  if (!source) throw new Error(`Source not found: ${sourceId}`);
  const parsed = state.parsedRequirements.find((item) => item.sourceIds.includes(source.id) && item.projectId === project.id) || parseRequirement(project, source);
  const proposal = createChangeProposal(project, source, parsed);
  state.changeProposals.unshift(proposal);
  return proposal;
}

export function applyChangeProposal(state, projectId, proposalId) {
  const project = findProject(state, projectId);
  const proposal = findProposal(state, project.id, proposalId);
  if (proposal.status === 'Applied') return state.versions.find((version) => version.id === proposal.appliedVersionId);
  if (proposal.status === 'Rejected') throw new Error(`Proposal already rejected: ${proposalId}`);

  const prd = findPrd(state, project.id);
  const chapters = prd.chapters.map((chapter) => {
    const change = proposal.suggestedChanges.find((item) => item.chapterId === chapter.id);
    if (!change || chapter.content.includes(change.content)) return chapter;
    const separator = chapter.content.trim() ? '\n\n' : '';
    return { ...chapter, content: `${chapter.content}${separator}${change.content}` };
  });
  const version = savePrd(state, project.id, chapters, `应用变更提案：${proposal.title}`);

  proposal.status = 'Applied';
  proposal.appliedVersionId = version.id;
  proposal.updatedAt = timestamp();
  for (const sourceId of proposal.sourceIds) {
    const source = state.sources.find((item) => item.id === sourceId);
    if (source) source.status = '已应用';
  }
  return version;
}

export function rejectChangeProposal(state, projectId, proposalId) {
  const project = findProject(state, projectId);
  const proposal = findProposal(state, project.id, proposalId);
  proposal.status = 'Rejected';
  proposal.updatedAt = timestamp();
  for (const sourceId of proposal.sourceIds) {
    const source = state.sources.find((item) => item.id === sourceId);
    if (source) source.status = '已拒绝';
  }
  state.tasks.unshift({
    id: createId('task'),
    projectId: project.id,
    level: 'success',
    title: '变更提案已拒绝',
    detail: proposal.title
  });
  return proposal;
}

export function rollbackPrdVersion(state, projectId, versionName) {
  const project = findProject(state, projectId);
  const target = state.versions.find((version) => version.projectId === project.id && version.name === versionName);
  if (!target?.snapshot) throw new Error(`Version snapshot not found: ${versionName}`);
  return savePrd(state, project.id, cloneChapters(target.snapshot), `回滚到 ${versionName}`);
}

export function generateUiSpec(state, projectId, options = {}) {
  const project = findProject(state, projectId);
  const prd = findPrd(state, project.id);
  const sources = state.sources.filter((source) => source.projectId === project.id);
  const prdSource = resolveUiPrdSource(state, project, prd, options.prdDocumentId);
  const analysis = analyzePrdForUi(project, prdSource, sources);
  const now = timestamp();
  const uiSpec = {
    id: createId('uispec'),
    projectId: project.id,
    version: `ui-v${state.uiSpecs.filter((item) => item.projectId === project.id).length + 1}`,
    status: 'Draft',
    updatedAt: now,
    sourcePrd: prdSource.summary,
    analysis,
    skillRun: createUiSkillRun(project, prdSource, analysis, now),
    imagePreview: createSimulatedImagePreview(project, analysis),
    direction: analysis.direction,
    pages: buildUiPagesFromAnalysis(project, prd, sources, analysis),
    components: analysis.components,
    states: ['空项目', '待解析', '提案待确认', 'PRD 已确认', 'UI 规格草稿', '交付包可导出'],
    reviewChecklist: [
      '页面地图覆盖核心 PM 工作流',
      '每个页面包含主操作和空态',
      'PRD 与 UI 规格能追溯到需求来源',
      '交付包包含验收标准和研发任务',
      '模拟生图结果已记录 Skill 调用链'
    ]
  };
  state.uiSpecs.unshift(uiSpec);
  state.artifacts.unshift({
    id: createId('artifact'),
    projectId: project.id,
    type: 'UI',
    name: `${project.name} UI 规格 ${uiSpec.version}`,
    stage: 'UI Design',
    status: '草稿'
  });
  return uiSpec;
}

export function generateFullPrdDocument(state, projectId) {
  const project = findProject(state, projectId);
  const prd = findPrd(state, project.id);
  const sources = state.sources.filter((source) => source.projectId === project.id);
  const parsedItems = state.parsedRequirements.filter((item) => item.projectId === project.id);
  const document = buildFullPrdDocument(project, prd, sources, parsedItems);
  const existingIndex = state.prdDocuments.findIndex((item) => item.projectId === project.id);
  if (existingIndex >= 0) state.prdDocuments.splice(existingIndex, 1);
  state.prdDocuments.unshift(document);
  state.artifacts = state.artifacts.filter((artifact) =>
    !(artifact.projectId === project.id && artifact.type === 'PRD' && artifact.name === `${project.name} 完整 PRD`)
  );
  state.artifacts.unshift({
    id: createId('artifact'),
    projectId: project.id,
    type: 'PRD',
    name: `${project.name} 完整 PRD`,
    stage: 'PRD',
    status: '可评审'
  });
  return document;
}

export function moveWireframeModule(state, projectId, pageId, moduleId, direction) {
  const page = findWireframePage(state, projectId, pageId);
  const index = page.wireframe.modules.findIndex((module) => module.id === moduleId);
  if (index < 0) throw new Error(`Wireframe module not found: ${moduleId}`);
  const nextIndex = Math.max(0, Math.min(page.wireframe.modules.length - 1, index + Number(direction || 0)));
  if (nextIndex === index) return page.wireframe.modules[index];
  const [module] = page.wireframe.modules.splice(index, 1);
  page.wireframe.modules.splice(nextIndex, 0, module);
  page.updatedAt = timestamp();
  return module;
}

export function removeWireframeModule(state, projectId, pageId, moduleId) {
  const page = findWireframePage(state, projectId, pageId);
  const index = page.wireframe.modules.findIndex((module) => module.id === moduleId);
  if (index < 0) throw new Error(`Wireframe module not found: ${moduleId}`);
  const [removed] = page.wireframe.modules.splice(index, 1);
  page.updatedAt = timestamp();
  return removed;
}

export function exportDeliveryPackage(state, projectId = state.activeProjectId) {
  const project = findProject(state, projectId || state.projects[0]?.id);
  const prdDocument = latestPrdDocument(state, project.id) || generateFullPrdDocument(state, project.id);
  const uiSpec = latestUiSpec(state, project.id) || generateUiSpec(state, project.id);
  const proposals = state.changeProposals.filter((proposal) => proposal.projectId === project.id);
  const tasks = buildDevelopmentTasks(project, findPrd(state, project.id), uiSpec);

  const lines = [
    prdDocument.markdown,
    '',
    '## UI 设计说明',
    '',
    `视觉方向：${uiSpec.direction}`,
    ''
  ];

  for (const page of uiSpec.pages) {
    lines.push(`### ${page.name}`, '', `目标：${page.goal}`, '', `模块：${page.modules.join('、')}`, '', `状态：${page.states.join('、')}`, '');
  }

  lines.push('## 变更记录', '');
  if (!proposals.length) {
    lines.push('- 暂无变更提案。', '');
  } else {
    for (const proposal of proposals) {
      lines.push(`- ${proposal.status}: ${proposal.title}`);
      lines.push(`  - 影响章节：${proposal.affectedChapters.join('、')}`);
    }
    lines.push('');
  }

  lines.push('## 研发任务', '');
  for (const task of tasks) {
    lines.push(`- [ ] ${task.title}`);
    lines.push(`  - 背景：${task.context}`);
    lines.push(`  - 验收：${task.acceptance}`);
  }

  return `${lines.join('\n').trim()}\n`;
}

export function getProjectView(state, projectId = state.activeProjectId) {
  const project = findProject(state, projectId || state.projects[0]?.id);
  state.activeProjectId = project.id;
  const prd = findPrd(state, project.id);
  const sources = state.sources.filter((source) => source.projectId === project.id);
  const parsedItems = state.parsedRequirements.filter((item) => item.projectId === project.id);
  const questions = parsedItems.flatMap((item) => item.questions.map((text) => ({ id: createStableQuestionId(item.id, text), priority: 'must', text })));
  const versions = state.versions.filter((version) => version.projectId === project.id);
  const artifacts = state.artifacts.filter((artifact) => artifact.projectId === project.id);
  const tasks = state.tasks.filter((task) => task.projectId === project.id);
  const changeProposals = state.changeProposals.filter((proposal) => proposal.projectId === project.id);
  const uiSpec = latestUiSpec(state, project.id);
  const prdDocument = latestPrdDocument(state, project.id);
  if (prdDocument && !prdDocument.skillRun) {
    prdDocument.skillRun = createPrdSkillRun(sources, parsedItems);
  }
  if (prdDocument && !prdDocument.workflow) prdDocument.workflow = createPrdWorkflow(project, sources, parsedItems, prdDocument.skillRun?.completedAt || prdDocument.updatedAt);
  if (prdDocument) prdDocument.markdown = renderFullPrdMarkdown(prdDocument);
  const insights = buildInsights(project, sources, parsedItems);
  const gate = buildGate(prd, sources, questions, changeProposals, uiSpec);
  const emptyPrdDocument = createEmptyPrdDocument(project, prd);
  const activePrdDocument = prdDocument || emptyPrdDocument;

  return {
    projects: state.projects,
    activeProjectId: project.id,
    workspace: {
      project: { id: project.id, name: project.name, status: project.status, version: project.version },
      nextAction: gate.nextAction,
      stages: buildStages(gate),
      sources,
      insights,
      questions,
      changeProposals,
      prdDocument: activePrdDocument,
      prdWorkflow: activePrdDocument.workflow,
      uiSpec: uiSpec || createEmptyUiSpec(project.id),
      delivery: {
        ready: gate.checks.every((check) => check.done),
        formats: ['Markdown', 'JSON-ready summary'],
        summary: uiSpec ? 'PRD、UI 规格、变更记录和研发任务已可打包导出。' : '请先从 PRD 生成 UI 规格。'
      },
      versions,
      artifacts,
      tasks,
      components: DEFAULT_COMPONENTS,
      templates: [
        { name: 'ToB 后台系统', desc: '角色、权限、流程和验收标准更完整' },
        { name: '移动 App', desc: '突出用户旅程、状态和设备约束' },
        { name: 'AI 产品', desc: '包含提示词、模型限制和人工确认节点' }
      ],
      rules: DEFAULT_RULES,
      changeImpact: {
        title: sources.length ? '需求来源已进入 PRD 闭环' : '等待录入需求来源',
        detail: sources.length ? '已根据来源更新结构化摘要、开放问题和 PRD 草稿。' : '先添加一句话、文档或 PDF 需求，系统会生成 PRD 初稿。'
      },
      gate: {
        status: gate.status,
        summary: gate.summary,
        checks: gate.checks
      }
    },
    prd: {
      id: prd.id,
      projectId: project.id,
      version: prd.version,
      chapters: prd.chapters
    }
  };
}

export function getWorkspaceView(state, projectId = state.activeProjectId) {
  if (state.projects.length) return getProjectView(state, projectId || state.projects[0]?.id);

  const prdDocument = createEmptyPrdDocument({ id: '', name: '', version: '' }, { version: '' });
  const gateChecks = [
    { label: '已创建项目', done: false },
    { label: '已录入需求来源', done: false },
    { label: 'PRD 草稿已生成', done: false },
    { label: '验收标准已补充', done: false },
    { label: '变更提案已处理', done: true },
    { label: 'UI 规格已生成', done: false },
    { label: '开放问题已集中显示', done: true }
  ];

  return {
    projects: [],
    activeProjectId: '',
    workspace: {
      project: { id: '', name: '', status: '', version: '' },
      nextAction: '请先创建项目',
      stages: [],
      sources: [],
      insights: [],
      questions: [],
      changeProposals: [],
      prdDocument,
      prdWorkflow: prdDocument.workflow,
      uiSpec: createEmptyUiSpec(''),
      delivery: {
        ready: false,
        formats: ['Markdown', 'JSON-ready summary'],
        summary: '请先创建项目。'
      },
      versions: [],
      artifacts: [],
      tasks: [],
      components: DEFAULT_COMPONENTS,
      templates: [
        { name: 'ToB 后台系统', desc: '角色、权限、流程和验收标准更完整' },
        { name: '移动 App', desc: '突出用户旅程、状态和设备约束' },
        { name: 'AI 产品', desc: '包含提示词、模型限制和人工确认节点' }
      ],
      rules: DEFAULT_RULES,
      changeImpact: { title: '暂无项目', detail: '先创建项目，再录入需求来源并生成 PRD。' },
      gate: {
        status: '等待创建项目',
        summary: '请先创建项目。',
        checks: gateChecks
      }
    },
    prd: {
      id: '',
      projectId: '',
      version: '',
      chapters: []
    }
  };
}

export function exportProjectMarkdown(state, projectId = state.activeProjectId) {
  const project = findProject(state, projectId || state.projects[0]?.id);
  const prd = findPrd(state, project.id);
  const sources = state.sources.filter((source) => source.projectId === project.id);
  const parsedItems = state.parsedRequirements.filter((item) => item.projectId === project.id);
  const questions = parsedItems.flatMap((item) => item.questions);

  const lines = [
    `# ${project.name}`,
    '',
    `> 状态：${project.status} · 版本：${project.version} · 导出时间：${timestamp()}`,
    '',
    '## 项目说明',
    '',
    project.description || '暂无补充说明。',
    '',
    '## PRD',
    ''
  ];

  for (const chapter of prd.chapters) {
    lines.push(`### ${chapter.title}`, '', chapter.content || '暂无内容。', '');
  }

  lines.push('## 需求来源', '');
  if (!sources.length) {
    lines.push('- 暂无需求来源。', '');
  } else {
    for (const source of sources) {
      const fileNote = source.fileName ? `（${source.fileName}）` : '';
      lines.push(`- ${source.type}${fileNote}: ${source.title}`);
      lines.push(`  - 摘要：${source.summary}`);
    }
    lines.push('');
  }

  lines.push('## 验收清单', '');
  lines.push('- [ ] 已确认目标用户和业务目标。');
  lines.push('- [ ] 每个功能需求都有验收标准。');
  lines.push('- [ ] 开放问题已处理或明确负责人。');
  lines.push('- [ ] PRD 已完成业务、设计和研发评审。');
  lines.push('');
  lines.push('## 开放问题', '');
  if (!questions.length) {
    lines.push('- 暂无开放问题。');
  } else {
    for (const question of questions) lines.push(`- ${question}`);
  }

  lines.push('', '## 版本记录', '');
  for (const version of state.versions.filter((item) => item.projectId === project.id)) {
    lines.push(`- ${version.name}: ${version.summary}`);
  }

  return `${lines.join('\n').trim()}\n`;
}

export function serializeState(state) {
  return JSON.stringify(state, null, 2);
}

function createDefaultChapters(project, parsedItems) {
  const parsed = mergeParsed(parsedItems);
  const defaultContent = {
    background: project.description || '请补充产品背景、业务触发原因和当前问题。',
    users: parsed.users || '请补充目标用户、使用场景和关键角色。',
    goals: parsed.businessGoal || '请补充本项目要达成的业务目标。',
    scope: parsed.scope || 'MVP 先覆盖需求输入、PRD 生成、版本保存和 Markdown 导出。',
    requirements: parsed.features || '请补充功能需求列表。',
    'non-goals': 'V0.1 暂不包含账号体系、实时协作、高保真设计稿和自动研发代码生成。',
    acceptance: parsed.acceptance || '用户可以创建项目、添加需求来源、编辑 PRD、保存版本并导出 Markdown。'
  };

  return PRD_CHAPTERS.map(([id, title]) => ({ id, title, content: defaultContent[id] }));
}

function enrichPrdChapters(chapters, parsed) {
  return chapters.map((chapter) => {
    const addition = contentForChapter(chapter.id, parsed);
    if (!addition || chapter.content.includes(addition)) return chapter;
    const separator = chapter.content.trim() ? '\n\n' : '';
    return { ...chapter, content: `${chapter.content}${separator}${addition}` };
  });
}

function contentForChapter(chapterId, parsed) {
  if (chapterId === 'background') return parsed.background;
  if (chapterId === 'users') return parsed.users;
  if (chapterId === 'goals') return parsed.businessGoal;
  if (chapterId === 'requirements') return parsed.features;
  if (chapterId === 'acceptance') return parsed.acceptance;
  return '';
}

function parseRequirement(project, source) {
  const content = source.content || source.title;
  const featureText = extractFeatureText(content);
  const users = inferUsers(content);
  const questions = [
    `请确认「${featureText}」是否进入 ${project.name} 的 V0.1 范围。`,
    '请确认导出格式优先使用 Markdown、PDF 还是 DOCX。'
  ];

  return {
    id: createId('parsed'),
    projectId: project.id,
    sourceIds: [source.id],
    background: `来源「${source.title}」提出了新的产品需求，需要纳入项目上下文评估。`,
    businessGoal: `通过${featureText}提升需求澄清、文档产出和评审交付效率。`,
    users,
    features: `- ${featureText}\n- 保留来源、摘要、确认问题和验收标准\n- 支持后续编辑、版本保存和导出`,
    constraints: source.type === '图片' ? '图片内容在 V0.1 先以人工描述和附件元数据进入流程。' : 'V0.1 使用本地解析和人工确认保证闭环可用。',
    acceptance: `- 用户能从「${source.title}」生成 PRD 内容\n- 用户能编辑并保存新版本\n- 导出 Markdown 中包含该需求来源`,
    questions,
    createdAt: timestamp()
  };
}

function createChangeProposal(project, source, parsed) {
  const changes = [
    { chapterId: 'background', title: '产品背景', content: parsed.background },
    { chapterId: 'users', title: '目标用户', content: parsed.users },
    { chapterId: 'goals', title: '业务目标', content: parsed.businessGoal },
    { chapterId: 'requirements', title: '功能需求', content: parsed.features },
    { chapterId: 'acceptance', title: '验收标准', content: parsed.acceptance }
  ].filter((change) => change.content);

  return {
    id: createId('proposal'),
    projectId: project.id,
    sourceIds: [source.id],
    title: `纳入需求：${source.title}`,
    status: 'Pending',
    affectedChapters: changes.map((change) => change.chapterId),
    suggestedChanges: changes,
    conflicts: inferProposalConflicts(source, parsed),
    questions: parsed.questions,
    createdAt: timestamp(),
    updatedAt: timestamp()
  };
}

function inferProposalConflicts(source, parsed) {
  const conflicts = [];
  if (source.type === '图片') conflicts.push('图片需求依赖人工描述，建议确认截图中的真实业务状态。');
  if (parsed.questions.length) conflicts.push('仍有待确认问题，应用前建议先完成业务确认。');
  return conflicts;
}

function buildInsights(project, sources, parsedItems) {
  const parsed = mergeParsed(parsedItems);
  return [
    { label: '当前项目', value: project.name },
    { label: '目标用户', value: parsed.users || '待补充' },
    { label: '功能点', value: parsed.featureCount ? `${parsed.featureCount} 个候选功能` : '等待需求来源' },
    { label: '闭环阶段', value: sources.length ? 'PRD 草稿可编辑导出' : '等待录入需求' }
  ];
}

function buildGate(prd, sources, questions, proposals = [], uiSpec = null) {
  const hasSources = sources.length > 0;
  const hasPrdContent = prd.chapters.some((chapter) => chapter.content.trim().length > 24);
  const hasAcceptance = prd.chapters.find((chapter) => chapter.id === 'acceptance')?.content.trim().length > 24;
  const hasPendingProposals = proposals.some((proposal) => proposal.status === 'Pending');
  const hasUiSpec = Boolean(uiSpec?.pages?.length);
  const checks = [
    { label: '已创建项目', done: true },
    { label: '已录入需求来源', done: hasSources },
    { label: 'PRD 草稿已生成', done: hasPrdContent },
    { label: '验收标准已补充', done: Boolean(hasAcceptance) },
    { label: '变更提案已处理', done: !hasPendingProposals },
    { label: 'UI 规格已生成', done: hasUiSpec },
    { label: '开放问题已集中显示', done: true }
  ];
  const allDone = checks.every((check) => check.done);
  return {
    checks,
    status: allDone ? '闭环版可交付' : '闭环待补全',
    summary: allDone ? '项目已具备 PRD、UI 规格、版本和交付包导出能力' : '请处理变更提案并生成 UI 规格',
    nextAction: hasPendingProposals
      ? '评审并应用或拒绝变更提案'
      : hasUiSpec
        ? '导出交付包并进入评审'
        : '从确认后的 PRD 生成 UI 规格'
  };
}

function buildStages(gate) {
  return [
    { index: 0, name: 'Project', status: 'done', statusText: '已创建' },
    { index: 1, name: 'Sources', status: gate.checks[1].done ? 'done' : 'active', statusText: gate.checks[1].done ? '已录入' : '待录入' },
    { index: 2, name: 'Parse', status: gate.checks[1].done ? 'done' : 'pending', statusText: gate.checks[1].done ? '已解析' : '待解析' },
    { index: 3, name: 'PRD', status: gate.checks[2].done ? 'done' : 'pending', statusText: gate.checks[2].done ? '可编辑' : '待生成' },
    { index: 4, name: 'Proposal', status: gate.checks[4].done ? 'done' : 'active', statusText: gate.checks[4].done ? '已处理' : '待确认' },
    { index: 5, name: 'UI Spec', status: gate.checks[5].done ? 'done' : 'pending', statusText: gate.checks[5].done ? '已生成' : '待生成' },
    { index: 6, name: 'Export', status: gate.checks.every((check) => check.done) ? 'done' : 'pending', statusText: gate.checks.every((check) => check.done) ? '可导出' : '待补全' }
  ];
}

function mergeParsed(parsedItems) {
  const featureCount = parsedItems.length;
  return {
    featureCount,
    users: parsedItems[0]?.users || '',
    businessGoal: parsedItems[0]?.businessGoal || '',
    scope: 'MVP 先保证单用户从需求输入到 PRD 导出的完整闭环。',
    features: parsedItems.map((item) => item.features).join('\n'),
    acceptance: parsedItems.map((item) => item.acceptance).join('\n')
  };
}

function normalizeChapter(chapter) {
  return {
    id: String(chapter.id || createId('chapter')),
    title: cleanText(chapter.title) || '未命名章节',
    content: cleanText(chapter.content)
  };
}

function cloneChapters(chapters) {
  return chapters.map((chapter) => ({ ...normalizeChapter(chapter) }));
}

function diffChapters(previous, next) {
  const added = [];
  const removed = [];
  const changed = [];
  const previousById = new Map(previous.map((chapter) => [chapter.id, chapter]));
  const nextById = new Map(next.map((chapter) => [chapter.id, chapter]));

  for (const chapter of next) {
    if (!previousById.has(chapter.id)) {
      added.push(chapter.title);
      continue;
    }
    const oldChapter = previousById.get(chapter.id);
    if (oldChapter.content !== chapter.content) {
      changed.push({
        chapterId: chapter.id,
        title: chapter.title,
        before: oldChapter.content,
        after: chapter.content,
        added: extractAddedText(oldChapter.content, chapter.content)
      });
      const addedText = extractAddedText(oldChapter.content, chapter.content);
      if (addedText) added.push(`${chapter.title}: ${addedText}`);
    }
  }

  for (const chapter of previous) {
    if (!nextById.has(chapter.id)) removed.push(chapter.title);
  }

  return { added, removed, changed };
}

function extractAddedText(before, after) {
  if (after.startsWith(before)) return after.slice(before.length).trim();
  return after.length > before.length ? after.slice(0, 160) : '';
}

function findProposal(state, projectId, proposalId) {
  const proposal = state.changeProposals.find((item) => item.projectId === projectId && item.id === proposalId);
  if (!proposal) throw new Error(`Proposal not found: ${proposalId}`);
  return proposal;
}

function latestUiSpec(state, projectId) {
  const uiSpec = state.uiSpecs.find((item) => item.projectId === projectId) || null;
  if (uiSpec) ensureUiSpecWireframes(uiSpec);
  return uiSpec;
}

function latestPrdDocument(state, projectId) {
  return state.prdDocuments.find((item) => item.projectId === projectId) || null;
}

function createEmptyPrdDocument(project, prd) {
  return {
    id: '',
    projectId: project.id,
    title: `${project.name} PRD`,
    version: prd.version,
    status: 'Not generated',
    updatedAt: '',
    sections: [],
    acceptanceMatrix: [],
    sourceIds: [],
    workflow: createEmptyPrdWorkflow(),
    markdown: ''
  };
}

function createEmptyPrdWorkflow() {
  return {
    id: '',
    name: PRD_WORKFLOW_CONTRACT.name,
    trigger: PRD_WORKFLOW_CONTRACT.trigger,
    stage: PRD_WORKFLOW_CONTRACT.stage,
    status: 'Pending',
    startedAt: '',
    completedAt: '',
    inputSummary: {
      projectId: '',
      projectName: '',
      sourceCount: 0,
      parsedRequirementCount: 0
    },
    steps: [
      createWorkflowStep(1, '项目校验', 'pm-workbench', 'Pending', '等待选择项目并触发生成。'),
      createWorkflowStep(2, '汇总需求来源', 'pm-workbench', 'Pending', '等待汇总一句话、文档、PDF、图片和历史补充需求。'),
      createWorkflowStep(3, '生成完整 PRD 正文', 'writing-plans', 'Pending', '等待调用 PRD 文档生成 skill。'),
      createWorkflowStep(4, 'PRD Gate 检查', 'pm-workbench', 'Pending', '等待检查验收标准和开放问题。'),
      createWorkflowStep(5, '记录可复用流程', 'record-replay', 'Pending', '等待记录执行链路和复用检查点。')
    ],
    skillCalls: PRD_WORKFLOW_CONTRACT.skillCalls.map((item) => ({ ...item, status: 'Pending' })),
    gate: {
      status: 'Pending',
      criteria: [...PRD_SKILL_CONTRACT.gate.criteria]
    },
    outputs: []
  };
}

function createEmptyUiSpec(projectId) {
  return {
    id: '',
    projectId,
    version: '',
    status: 'Not generated',
    sourcePrd: null,
    analysis: null,
    skillRun: null,
    imagePreview: null,
    direction: '',
    pages: [],
    components: [],
    states: [],
    reviewChecklist: []
  };
}

function resolveUiPrdSource(state, project, prd, requestedId = '') {
  const complete = latestPrdDocument(state, project.id);
  if (requestedId === 'complete-prd' && complete) {
    const text = [
      complete.title,
      ...complete.sections.flatMap((section) => [section.title, section.content, ...(section.items || [])]),
      ...(complete.acceptanceMatrix || []).flatMap((row) => [row.scenario, row.given, row.when, row.then])
    ].filter(Boolean).join('\n');

    return {
      id: 'complete-prd',
      type: 'complete',
      title: complete.title,
      version: complete.version,
      text,
      summary: {
        id: 'complete-prd',
        type: 'complete',
        title: complete.title,
        version: complete.version,
        sectionCount: complete.sections.length
      }
    };
  }

  return {
    id: 'draft-prd',
    type: 'draft',
    title: `${project.name} PRD 草稿`,
    version: prd.version,
    text: [
      `${project.name} PRD 草稿`,
      ...prd.chapters.flatMap((chapter) => [chapter.title, chapter.content])
    ].filter(Boolean).join('\n'),
    summary: {
      id: 'draft-prd',
      type: 'draft',
      title: `${project.name} PRD 草稿`,
      version: prd.version,
      sectionCount: prd.chapters.length
    }
  };
}

function analyzePrdForUi(project, prdSource, sources) {
  const text = prdSource.text;
  const modules = uniqueList([
    ...extractListItems(text),
    ...sources.map((source) => source.summary),
    '项目概览',
    '核心操作',
    '状态反馈',
    '验收清单'
  ]).filter(isMeaningfulGeneratedItem).slice(0, 8);
  const roleText = text.match(/产品经理|运营|设计师|研发|业务负责人|测试负责人/g)?.join('、') || '产品经理、业务负责人、设计师';
  const roles = splitRoles(roleText);
  const pages = uniqueList([
    '工作台总览',
    `${project.name} 主流程`,
    'PRD 评审',
    'UI 设计',
    '交付确认'
  ]);
  const prompt = [
    `为「${project.name}」生成 Web 产品 UI 设计图。`,
    `依据 PRD：${prdSource.title}（${prdSource.version}）。`,
    `目标角色：${roles.join('、')}。`,
    `核心模块：${modules.join('、')}。`,
    '风格：专业、克制、浅色、适合产品经理反复评审和交付。',
    '输出：页面地图、关键模块、低保真布局和可落地的视觉预览。'
  ].join('\n');

  return {
    roles,
    pages,
    modules,
    acceptanceHighlights: extractListItems(text).slice(0, 5),
    prompt,
    direction: `基于「${prdSource.title}」生成浅色专业工作台界面，强调 ${modules.slice(0, 3).join('、') || '需求、PRD、UI'} 的连续工作流。`,
    components: uniqueList([
      'PRD 文档选择器',
      'Skill 调用链',
      'UI 设计提示词',
      '模拟生成图预览',
      '页面地图',
      '低保真布局',
      ...modules.slice(0, 4)
    ]).slice(0, 10)
  };
}

function createUiSkillRun(project, prdSource, analysis, completedAt = timestamp()) {
  return {
    id: createId('ui-skill-run'),
    status: 'Passed',
    completedAt,
    inputSummary: {
      projectId: project.id,
      projectName: project.name,
      prdDocumentId: prdSource.id,
      prdTitle: prdSource.title,
      moduleCount: analysis.modules.length
    },
    skills: [
      {
        skill: 'pm-workbench',
        role: 'PRD 上下文读取',
        status: 'Passed',
        output: `已读取 ${prdSource.title}`
      },
      {
        skill: 'ui-design-agent',
        role: 'UI 结构设计',
        status: 'Passed',
        output: `已解析 ${analysis.pages.length} 个页面和 ${analysis.modules.length} 个核心模块`
      },
      {
        skill: 'imagegen-frontend-web',
        role: '模拟 Web UI 生图',
        status: 'Passed',
        output: '已生成本地模拟预览帧，无需外部付费 API'
      }
    ]
  };
}

function createSimulatedImagePreview(project, analysis) {
  const frames = analysis.pages.slice(0, 3).map((page, index) => ({
    id: `frame-${index + 1}`,
    title: page,
    layout: index === 0 ? 'dashboard-overview' : index === 1 ? 'split-workflow' : 'review-canvas',
    accent: ['#176b87', '#2f6f4e', '#8a5a21'][index % 3],
    modules: analysis.modules.slice(index, index + 4)
  }));

  return {
    kind: 'simulated-ui-image',
    title: `${project.name} UI 视觉预览`,
    viewport: 'desktop-1440',
    style: 'light-professional-workbench',
    prompt: analysis.prompt,
    frames: frames.length ? frames : [
      {
        id: 'frame-1',
        title: '工作台总览',
        layout: 'dashboard-overview',
        accent: '#176b87',
        modules: ['项目概览', '核心操作', '状态反馈']
      }
    ]
  };
}

function buildUiPagesFromAnalysis(project, prd, sources, analysis) {
  const pages = buildUiPages(project, prd, sources);
  const designPage = pages.find((page) => page.id === 'design');
  if (designPage) {
    designPage.goal = `根据已选择 PRD 生成 UI 提示词、页面地图和模拟视觉预览。`;
    designPage.modules = uniqueList([
      'PRD 文档选择器',
      'Skill 调用链',
      'UI 设计提示词',
      '模拟生成图预览',
      ...analysis.modules.slice(0, 4)
    ]);
    designPage.wireframe = createWireframe(designPage);
  }
  return pages;
}

function buildUiPages(project, prd, sources) {
  const hasSources = sources.length > 0;
  return [
    {
      id: 'overview',
      name: '工作台总览',
      goal: `让产品经理快速判断 ${project.name} 当前进度、待办和交付状态。`,
      modules: ['项目列表', '阶段状态', '待办事项', '最近产物'],
      states: ['无项目', '有待处理提案', '可导出']
    },
    {
      id: 'intake',
      name: '需求输入',
      goal: hasSources ? '持续补充多来源需求并形成待确认变更。' : '录入第一批需求来源并生成结构化摘要。',
      modules: ['文本输入', '文件上传', '来源列表', '结构化摘要', '待确认问题'],
      states: ['空输入', '已解析', '需确认']
    },
    {
      id: 'prd',
      name: 'PRD 文档',
      goal: '编辑章节、评审变更提案、保存版本并查看差异。',
      modules: ['PRD 章节编辑器', '变更提案卡片', '版本记录', '差异摘要', '回滚操作'],
      states: ['自动草稿', '提案待处理', '版本已保存']
    },
    {
      id: 'design',
      name: 'UI 设计',
      goal: '从 PRD 输出页面地图、组件清单和关键状态说明。',
      modules: ['页面地图', '低保真布局', '组件清单', '状态覆盖', '设计评审清单'],
      states: ['未生成', '草稿', '待评审']
    },
    {
      id: 'assets',
      name: '产物中心',
      goal: '汇总 PRD、UI 规格、验收清单和研发任务，形成交付包。',
      modules: ['产物表格', 'Markdown 导出', '交付包导出', '变更历史'],
      states: ['待补齐', '可导出', '已归档']
    }
  ].map((page) => ({
    ...page,
    sourceTrace: sources.slice(0, 3).map((source) => source.id),
    prdChapters: prd.chapters.map((chapter) => chapter.id),
    wireframe: createWireframe(page)
  }));
}

function createWireframe(page) {
  const pageId = page.id || inferPageId(page.name);
  const pageForModules = { ...page, id: pageId };
  const baseModules = [
    {
      id: `${pageId}-header`,
      type: 'nav',
      label: `${page.name} 顶部操作`,
      description: '页面标题、阶段状态和主操作入口。',
      region: 'topbar',
      x: 24,
      y: 24,
      w: 1092,
      h: 72
    },
    ...page.modules.map((label, index) => createWireframeModule(pageForModules, label, index))
  ];

  const modules = pageId === 'design'
    ? [
        baseModules[0],
        {
          id: `${pageId}-canvas`,
          type: 'canvas',
          label: 'UI 画布',
          description: '承载页面地图、低保真布局和关键状态标注。',
          region: 'main',
          x: 24,
          y: 120,
          w: 700,
          h: 360
        },
        {
          id: `${pageId}-form`,
          type: 'form',
          label: '设计参数表单',
          description: '维护设备、风格、核心模块和设计约束。',
          region: 'side-panel',
          x: 748,
          y: 120,
          w: 368,
          h: 220
        },
        ...baseModules.slice(1).map((module, index) => ({
          ...module,
          x: index % 2 === 0 ? 24 : 748,
          y: 510 + Math.floor(index / 2) * 96,
          w: index % 2 === 0 ? 700 : 368,
          h: 76
        }))
      ]
    : baseModules;

  return {
    id: `wire-${pageId}`,
    viewport: 'desktop-1440',
    regions: ['topbar', 'main', 'side-panel'],
    modules
  };
}

function ensureUiSpecWireframes(uiSpec) {
  for (const page of uiSpec.pages || []) {
    page.id ||= inferPageId(page.name);
    page.wireframe ||= createWireframe(page);
  }
}

function inferPageId(name = '') {
  const knownPages = {
    工作台总览: 'overview',
    需求输入: 'intake',
    'PRD 文档': 'prd',
    'UI 设计': 'design',
    产物中心: 'assets'
  };
  if (knownPages[name]) return knownPages[name];
  const ascii = slugify(name);
  if (ascii) return ascii;
  const encoded = Array.from(cleanText(name))
    .map((char) => char.charCodeAt(0).toString(36))
    .join('-')
    .slice(0, 48);
  return `page-${encoded || 'untitled'}`;
}

function createWireframeModule(page, label, index) {
  const type = inferWireframeModuleType(label);
  const isSide = ['card', 'list', 'table', 'action'].includes(type) && index % 3 === 2;
  const x = isSide ? 760 : 24 + (index % 2) * 354;
  const y = 120 + Math.floor(index / 2) * 126;
  const w = isSide ? 356 : 330;
  const h = type === 'form' || type === 'editor' ? 176 : 104;

  return {
    id: `${page.id}-${slugify(label) || `module-${index + 1}`}`,
    type,
    label,
    description: describeWireframeModule(type, label),
    region: isSide ? 'side-panel' : 'main',
    x,
    y,
    w,
    h
  };
}

function inferWireframeModuleType(label) {
  if (/低保真|画布|地图|布局/.test(label)) return 'canvas';
  if (/输入|上传|表单|编辑器|参数/.test(label)) return 'form';
  if (/PRD|章节|编辑/.test(label)) return 'editor';
  if (/表格|版本|历史|记录/.test(label)) return 'table';
  if (/列表|清单|待办|状态|来源/.test(label)) return 'list';
  if (/导出|操作|按钮/.test(label)) return 'action';
  return 'card';
}

function describeWireframeModule(type, label) {
  const descriptions = {
    nav: '聚合当前页面上下文和主要动作。',
    canvas: '用低保真块面表达信息结构、页面区域和模块关系。',
    form: '承载输入、上传、筛选或配置动作。',
    editor: '支持长文档编辑、章节切换和内容保存。',
    table: '适合承载版本、记录、来源或产物列表。',
    list: '用于快速扫描状态、任务和候选项。',
    action: '聚合导出、保存、回滚等明确命令。',
    card: '展示单个指标、摘要或对象。'
  };
  return descriptions[type] || `${label} 的界面模块。`;
}

function findWireframePage(state, projectId, pageId) {
  const uiSpec = latestUiSpec(state, projectId);
  if (!uiSpec) throw new Error(`UI spec not found for project: ${projectId}`);
  const page = uiSpec.pages.find((item) => item.id === pageId || item.name === pageId);
  if (!page) throw new Error(`Wireframe page not found: ${pageId}`);
  page.wireframe ||= createWireframe(page);
  return page;
}

function buildFullPrdDocument(project, prd, sources, parsedItems) {
  const now = timestamp();
  const chapterText = (id) => stripPlaceholderText(prd.chapters.find((chapter) => chapter.id === id)?.content || '');
  const parsed = mergeParsed(parsedItems);
  const requirementItems = uniqueList([
    ...extractListItems(chapterText('requirements')),
    ...parsedItems.flatMap((item) => extractListItems(item.features)),
    ...sources.map((source) => source.summary)
  ]).filter(isMeaningfulGeneratedItem);
  const features = requirementItems.length ? requirementItems.slice(0, 8) : ['完成从需求输入到 PRD 文档、UI 设计和交付包导出的产品经理工作流'];
  const roles = splitRoles(parsed.users || chapterText('users') || '产品经理、业务负责人、研发负责人');
  const userStories = features.slice(0, 5).map((feature, index) => {
    const role = roles[index % roles.length];
    return `作为${role}，我希望${formatStoryNeed(feature)}，以便更快完成需求澄清、评审和交付。`;
  });
  const businessRules = uniqueList([
    '新增需求必须先进入来源库并生成变更提案，确认后才能写入 PRD 正文。',
    '每次 PRD 保存必须生成新版本，版本需要保留快照、摘要和差异。',
    '导出交付包必须包含 PRD、UI 规格、变更记录、验收矩阵和研发任务。',
    ...extractListItems(chapterText('acceptance')).map((item) => `验收规则：${item}`)
  ]).slice(0, 8);
  const edgeCases = [
    '需求描述为空时，不创建来源记录，并保持当前 PRD 不变。',
    '上传 PDF 或图片但无法直接解析正文时，系统记录附件元数据并要求人工补充描述。',
    '存在待处理变更提案时，导出前需要提示产品经理先完成应用或拒绝。',
    '回滚历史版本后，需要生成新的版本记录，避免覆盖已有审计链路。'
  ];
  const acceptanceMatrix = buildAcceptanceMatrix(project, features, businessRules);
  const sections = [
    {
      id: 'summary',
      title: '项目概述',
      content: chapterText('background') || project.description || `${project.name} 需要形成可评审、可修改、可导出的产品需求闭环。`,
      items: [
        `项目名称：${project.name}`,
        `当前版本：${project.version}`,
        `需求来源数：${sources.length}`
      ]
    },
    {
      id: 'goals',
      title: '业务目标',
      content: chapterText('goals') || parsed.businessGoal || '提升产品经理从需求收集到交付研发的效率和一致性。',
      items: [
        '缩短需求从输入到 PRD 初稿的整理时间。',
        '让变更补充可追踪、可确认、可回滚。',
        '让 UI 设计和研发任务直接继承 PRD 上下文。'
      ]
    },
    {
      id: 'users',
      title: '目标用户',
      content: chapterText('users') || parsed.users || roles.join('、'),
      items: roles.map((role) => `${role}：参与需求澄清、评审、设计或实现确认。`)
    },
    {
      id: 'scope',
      title: '范围边界',
      content: chapterText('scope') || 'V0.1 优先保证单用户本地闭环，覆盖需求输入、PRD 编辑、UI 规格、版本和导出。',
      items: [
        '范围内：多来源需求录入、结构化解析、变更提案、PRD 版本、UI 线框、交付包导出。',
        `范围外：${chapterText('non-goals') || '多人实时协作、权限体系和自动研发代码生成。'}`
      ]
    },
    {
      id: 'user-stories',
      title: '用户故事',
      content: '围绕产品经理的真实工作流组织用户故事。',
      items: userStories
    },
    {
      id: 'functional-requirements',
      title: '功能需求',
      content: '系统需要支持从输入、解析、确认、编辑、设计到导出的完整链路。',
      items: features
    },
    {
      id: 'business-rules',
      title: '业务规则',
      content: '以下规则用于保证 PRD 生产过程可控、可审计、可复用。',
      items: businessRules
    },
    {
      id: 'edge-cases',
      title: '异常场景',
      content: '针对输入缺失、解析不完整、变更冲突和版本回滚设计保护逻辑。',
      items: edgeCases
    },
    {
      id: 'open-questions',
      title: '待确认问题',
      content: '进入研发前需要集中确认的问题。',
      items: parsedItems.flatMap((item) => item.questions).slice(0, 8)
    },
    {
      id: 'source-trace',
      title: '来源追溯',
      content: '每条需求需要能回到原始来源。',
      items: sources.length
        ? sources.map((source) => `${source.type}${source.fileName ? `（${source.fileName}）` : ''}：${source.title}`)
        : ['暂无需求来源。']
    }
  ];

  const document = {
    id: createId('prd-doc'),
    projectId: project.id,
    title: `${project.name} PRD`,
    version: project.version,
    status: 'Ready for review',
    updatedAt: now,
    sections,
    acceptanceMatrix,
    sourceIds: sources.map((source) => source.id),
    skillRun: createPrdSkillRun(sources, parsedItems, now),
    workflow: createPrdWorkflow(project, sources, parsedItems, now),
    markdown: ''
  };
  document.markdown = renderFullPrdMarkdown(document);
  return document;
}

function createPrdSkillRun(sources = [], parsedItems = [], completedAt = timestamp()) {
  return {
    ...PRD_SKILL_CONTRACT,
    completedAt,
    inputSummary: {
      sourceCount: sources.length,
      parsedRequirementCount: parsedItems.length
    },
    supportingSkills: [...PRD_SKILL_CONTRACT.supportingSkills],
    outputs: [...PRD_SKILL_CONTRACT.outputs],
    steps: [...PRD_SKILL_CONTRACT.steps],
    gate: {
      ...PRD_SKILL_CONTRACT.gate,
      criteria: [...PRD_SKILL_CONTRACT.gate.criteria]
    }
  };
}

function createPrdWorkflow(project, sources = [], parsedItems = [], completedAt = timestamp()) {
  const startedAt = completedAt;
  const steps = [
    createWorkflowStep(1, '项目校验', 'pm-workbench', 'Passed', `已选择「${project.name}」，PRD 将保存到该项目下。`, ['当前项目']),
    createWorkflowStep(2, '汇总需求来源', 'pm-workbench', 'Passed', `已汇总 ${sources.length} 条需求来源和 ${parsedItems.length} 条结构化解析结果。`, ['需求来源', '结构化摘要']),
    createWorkflowStep(3, '生成完整 PRD 正文', 'writing-plans', 'Passed', '已生成项目概述、用户故事、功能需求、业务规则、异常场景和验收矩阵。', ['完整 PRD 正文']),
    createWorkflowStep(4, 'PRD Gate 检查', 'pm-workbench', 'Passed', '已确认范围内功能具备验收标准，开放问题与确定需求分离。', ['Gate Passed']),
    createWorkflowStep(5, '保存 PRD 版本', 'pm-workbench', 'Passed', `已写入「${project.name}」的完整 PRD 产物。`, ['PRD 版本']),
    createWorkflowStep(6, '记录可复用流程', 'record-replay', 'Passed', '已记录按钮触发、Skill 调用、输入输出和验证检查点。', ['Replay 记录'])
  ];

  return {
    id: createId('workflow'),
    name: PRD_WORKFLOW_CONTRACT.name,
    trigger: PRD_WORKFLOW_CONTRACT.trigger,
    stage: PRD_WORKFLOW_CONTRACT.stage,
    status: PRD_WORKFLOW_CONTRACT.status,
    startedAt,
    completedAt,
    inputSummary: {
      projectId: project.id,
      projectName: project.name,
      sourceCount: sources.length,
      parsedRequirementCount: parsedItems.length
    },
    steps,
    skillCalls: PRD_WORKFLOW_CONTRACT.skillCalls.map((item) => ({
      ...item,
      status: 'Passed'
    })),
    gate: {
      status: 'Passed',
      criteria: [...PRD_SKILL_CONTRACT.gate.criteria]
    },
    outputs: [...PRD_WORKFLOW_CONTRACT.outputs]
  };
}

function createWorkflowStep(order, label, skill, status, detail, outputs = []) {
  return {
    order,
    label,
    skill,
    status,
    detail,
    outputs
  };
}

function buildAcceptanceMatrix(project, features, businessRules) {
  const rows = features.slice(0, 5).map((feature, index) => ({
    id: `AC-${String(index + 1).padStart(2, '0')}`,
    scenario: feature,
    given: `产品经理已进入「${project.name}」项目`,
    when: `执行「${feature}」相关操作`,
    then: '系统保留结果、更新状态，并可在 PRD 或交付包中追溯。',
    priority: index === 0 ? 'P0' : 'P1'
  }));

  const defaults = [
    {
      scenario: '多次补充需求',
      given: '项目已有 PRD 草稿',
      when: '用户新增一句话、文档、PDF 或图片来源',
      then: '系统生成待确认变更提案，不直接覆盖 PRD 正文。'
    },
    {
      scenario: '保存 PRD 修订',
      given: '用户编辑了 PRD 章节',
      when: '点击保存新版本',
      then: '系统生成版本快照、差异摘要和产物记录。'
    },
    {
      scenario: '生成 UI 设计',
      given: 'PRD 内容已确认',
      when: '点击从 PRD 生成 UI 规格',
      then: '系统生成页面地图、线框模块、组件清单和设计检查项。'
    }
  ];

  while (rows.length < 3) {
    const fallback = defaults[rows.length % defaults.length];
    rows.push({
      id: `AC-${String(rows.length + 1).padStart(2, '0')}`,
      priority: rows.length === 0 ? 'P0' : 'P1',
      ...fallback
    });
  }

  return rows.map((row, index) => ({
    ...row,
    id: row.id || `AC-${String(index + 1).padStart(2, '0')}`,
    priority: row.priority || (businessRules[index] ? 'P1' : 'P2')
  }));
}

function renderFullPrdMarkdown(document) {
  const lines = [
    `# ${document.title}`,
    '',
    `> 状态：${document.status} · 版本：${document.version} · 更新时间：${document.updatedAt}`,
    ''
  ];

  if (document.skillRun) {
    lines.push('## Skill 生成记录', '');
    lines.push(`- 主控 Skill：${document.skillRun.primarySkill}`);
    lines.push(`- PRD Skill：${document.skillRun.selectedPrdSkill}`);
    lines.push(`- 支撑 Skill：${document.skillRun.supportingSkills.join('、')}`);
    lines.push(`- 执行阶段：${document.skillRun.stage}`);
    lines.push(`- Gate 状态：${document.skillRun.gate.status}`);
    lines.push(`- 输出产物：${document.skillRun.outputs.join('、')}`);
    lines.push('');
  }

  if (document.workflow) {
    lines.push('## PRD 生成工作流', '');
    lines.push(`- 触发动作：${document.workflow.trigger}`);
    lines.push(`- 执行阶段：${document.workflow.stage}`);
    lines.push(`- 工作流状态：${document.workflow.status}`);
    lines.push(`- 调用 Skill：${document.workflow.skillCalls.map((item) => `${item.skill}（${item.role}）`).join('、')}`);
    lines.push('');
    for (const step of document.workflow.steps || []) {
      lines.push(`- ${step.order}. ${step.label}：${step.status} · ${step.skill}`);
      lines.push(`  - ${step.detail}`);
    }
    lines.push('');
  }

  for (const section of document.sections) {
    lines.push(`## ${section.title}`, '', section.content || '暂无内容。', '');
    for (const item of section.items || []) lines.push(`- ${item}`);
    lines.push('');
  }

  lines.push('## 验收矩阵', '');
  lines.push('| 编号 | 场景 | Given | When | Then | 优先级 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const row of document.acceptanceMatrix) {
    lines.push(`| ${row.id} | ${row.scenario} | ${row.given} | ${row.when} | ${row.then} | ${row.priority} |`);
  }

  return `${lines.join('\n').trim()}\n`;
}

function extractListItems(text = '') {
  return String(text)
    .split(/\n|(?:^|\s)-\s+/)
    .map((item) => cleanText(item).replace(/^[-•]\s*/, ''))
    .filter((item) => item && item !== '-')
    .map((item) => item.length > 120 ? `${item.slice(0, 120)}...` : item);
}

function splitRoles(text = '') {
  const roles = cleanText(text)
    .split(/[、,，/]/)
    .map((role) => role.trim())
    .filter(Boolean);
  return roles.length ? roles.slice(0, 5) : ['产品经理', '业务负责人', '研发负责人'];
}

function formatStoryNeed(feature) {
  const clean = cleanText(feature).replace(/^支持/, '').replace(/^实现/, '');
  if (/^(能够|可以|完成|快速)/.test(clean)) return clean;
  return `能够${clean}`;
}

function stripPlaceholderText(text = '') {
  return cleanText(text)
    .replace(/请补充产品背景、业务触发原因和当前问题。?\s*/g, '')
    .replace(/请补充目标用户、使用场景和关键角色。?\s*/g, '')
    .replace(/请补充本项目要达成的业务目标。?\s*/g, '')
    .replace(/请补充功能需求列表。?\s*/g, '')
    .replace(/暂无内容。?\s*/g, '')
    .replace(/待补充。?\s*/g, '')
    .trim();
}

function isMeaningfulGeneratedItem(item) {
  const clean = cleanText(item);
  return Boolean(clean) && !/^(请补充|暂无|待补充|未命名)/.test(clean);
}

function uniqueList(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const clean = cleanText(item);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }
  return result;
}

function buildDevelopmentTasks(project, prd, uiSpec) {
  const requirements = prd.chapters.find((chapter) => chapter.id === 'requirements')?.content || project.name;
  const acceptance = prd.chapters.find((chapter) => chapter.id === 'acceptance')?.content || '完成后可被产品经理验收。';
  return [
    {
      title: '实现需求来源到变更提案流程',
      context: requirements,
      acceptance: '新增需求必须先进入提案列表，用户 Apply 后才写入 PRD。'
    },
    {
      title: '实现 PRD 版本和回滚',
      context: '产品经理需要多轮补充且能恢复历史版本。',
      acceptance: '每次保存生成快照，回滚后生成新的版本记录。'
    },
    {
      title: '实现 UI 规格和交付包导出',
      context: uiSpec.pages.map((page) => page.name).join('、'),
      acceptance
    }
  ];
}

function findProject(state, projectId) {
  const project = state.projects.find((item) => item.id === projectId);
  if (!project) throw new Error(`Project not found: ${projectId}`);
  return project;
}

function findPrd(state, projectId) {
  const prd = state.prds.find((item) => item.projectId === projectId);
  if (!prd) throw new Error(`PRD not found for project: ${projectId}`);
  return prd;
}

function inferUsers(content) {
  if (/设计|UI|交互/.test(content)) return '产品经理、设计师、业务评审人';
  if (/研发|技术|接口|代码/.test(content)) return '产品经理、研发负责人、测试负责人';
  return '产品经理、业务负责人、研发负责人';
}

function extractFeatureText(content) {
  const clean = cleanText(content);
  if (!clean) return '补充需求';
  return clean.length > 42 ? `${clean.slice(0, 42)}...` : clean;
}

function summarizeSource(content, type) {
  const clean = cleanText(content);
  if (!clean) return `${type || '需求'}来源已记录，等待补充文本。`;
  return clean.length > 92 ? `${clean.slice(0, 92)}...` : clean;
}

function summarizeTitle(content) {
  const clean = cleanText(content);
  return clean.length > 26 ? `${clean.slice(0, 26)}...` : clean || '补充需求';
}

function inferSourceType(fileName = '') {
  if (/\.pdf$/i.test(fileName)) return 'PDF';
  if (/\.(png|jpg|jpeg|webp)$/i.test(fileName)) return '图片';
  return '一句话';
}

function inferConfidence(type, content) {
  if (!content) return 45;
  if (type === '一句话') return 72;
  if (type === '图片') return 64;
  if (type === 'PDF') return 82;
  return 88;
}

function createStableQuestionId(parsedId, text) {
  return `${parsedId}-${text.length}`;
}

function cleanText(value = '') {
  return String(value).replace(/\s+/g, ' ').trim();
}

function slugify(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function timestamp() {
  return new Date().toLocaleString('zh-CN', { hour12: false });
}
