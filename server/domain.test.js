import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addRequirementSource,
  applyChangeProposal,
  createInitialState,
  createProject,
  generateFullPrdDocument,
  exportDeliveryPackage,
  exportProjectMarkdown,
  generateChangeProposal,
  generateUiSpec,
  getWorkspaceView,
  getProjectView,
  moveWireframeModule,
  removeWireframeModule,
  rejectChangeProposal,
  rollbackPrdVersion,
  normalizeProjectInput,
  savePrd
} from './domain.js';

test('empty workspace view does not create a default project', () => {
  const state = createInitialState();
  const view = getWorkspaceView(state);

  assert.deepEqual(view.projects, []);
  assert.equal(view.activeProjectId, '');
  assert.equal(view.workspace.project.id, '');
  assert.equal(view.workspace.project.name, '');
  assert.equal(view.workspace.sources.length, 0);
  assert.equal(view.workspace.artifacts.length, 0);
  assert.equal(view.prd.chapters.length, 0);
  assert.equal(state.projects.length, 0);
});

test('normalizes project create payload from form-like values', () => {
  const payload = normalizeProjectInput({
    name: '  移动端需求工作台  ',
    description: '  支持一句话和 PDF 输入  '
  });

  assert.deepEqual(payload, {
    name: '移动端需求工作台',
    description: '支持一句话和 PDF 输入'
  });
});

test('creates a project with default PRD chapters and active workspace view', () => {
  const state = createInitialState();
  const project = createProject(state, {
    name: '验证码登录改版',
    description: 'App 端验证码登录体验优化'
  });

  assert.equal(project.name, '验证码登录改版');
  assert.equal(state.projects.length, 1);
  assert.equal(state.activeProjectId, project.id);

  const view = getProjectView(state, project.id);
  assert.equal(view.workspace.project.name, '验证码登录改版');
  assert.equal(view.prd.chapters.length, 7);
  assert.equal(view.workspace.sources.length, 0);
});

test('adds a requirement source and parses structured PM insights', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '风险看板' });

  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '为产品经理设计项目风险看板，自动汇总需求变更风险、设计阻塞和研发依赖。',
    fileName: ''
  });

  assert.equal(source.status, '已解析');
  assert.equal(state.sources.length, 1);

  const view = getProjectView(state, project.id);
  assert.equal(view.workspace.sources[0].title.includes('项目风险看板'), true);
  assert.equal(view.workspace.insights.some((item) => item.label === '功能点'), true);
  assert.equal(view.workspace.questions.length > 0, true);
  assert.equal(view.workspace.tasks[0].title, '评审变更提案');
});

test('saving PRD creates a new version and updates project version', () => {
  const state = createInitialState();
  const project = createProject(state, { name: 'PRD 版本验证' });
  const initialView = getProjectView(state, project.id);
  const chapters = initialView.prd.chapters.map((chapter) =>
    chapter.id === 'scope' ? { ...chapter, content: 'MVP 包含项目创建、需求录入、PRD 编辑和 Markdown 导出。' } : chapter
  );

  const version = savePrd(state, project.id, chapters);

  assert.equal(version.name, 'v0.2');
  assert.equal(state.projects[0].version, 'v0.2');

  const view = getProjectView(state, project.id);
  assert.equal(view.workspace.versions[0].name, 'v0.2');
  assert.equal(view.prd.chapters.find((chapter) => chapter.id === 'scope').content.includes('Markdown 导出'), true);
});

test('exports a standalone markdown PRD package', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '导出测试' });
  addRequirementSource(state, project.id, {
    type: '文档',
    content: '目标用户是产品经理，需要快速生成可评审的需求文档。',
    fileName: 'brief.md'
  });

  const markdown = exportProjectMarkdown(state, project.id);

  assert.match(markdown, /^# 导出测试/m);
  assert.match(markdown, /## PRD/);
  assert.match(markdown, /## 需求来源/);
  assert.match(markdown, /brief.md/);
  assert.match(markdown, /## 验收清单/);
});

test('new requirement supplements create a proposal before changing the PRD', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '变更提案验证' });
  const initialPrd = getProjectView(state, project.id).prd.chapters;

  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '补充移动端审批流，需要展示待审批、已审批和驳回状态。'
  });
  const proposal = generateChangeProposal(state, project.id, source.id);
  const afterProposal = getProjectView(state, project.id);

  assert.equal(afterProposal.prd.chapters.find((chapter) => chapter.id === 'requirements').content, initialPrd.find((chapter) => chapter.id === 'requirements').content);
  assert.equal(proposal.status, 'Pending');
  assert.equal(proposal.affectedChapters.includes('requirements'), true);
  assert.match(proposal.suggestedChanges.find((change) => change.chapterId === 'requirements').content, /移动端审批流/);
  assert.equal(afterProposal.workspace.changeProposals.length, 1);
});

test('applying or rejecting a proposal controls whether PRD receives the supplement', () => {
  const state = createInitialState();
  const project = createProject(state, { name: 'Apply Reject 验证' });
  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '增加风险标记功能，支持高风险需求在 PRD 中标红。'
  });
  const proposal = generateChangeProposal(state, project.id, source.id);

  rejectChangeProposal(state, project.id, proposal.id);
  let view = getProjectView(state, project.id);
  assert.equal(view.workspace.changeProposals[0].status, 'Rejected');
  assert.equal(view.prd.chapters.find((chapter) => chapter.id === 'requirements').content.includes('风险标记'), false);

  const secondProposal = generateChangeProposal(state, project.id, source.id);
  const version = applyChangeProposal(state, project.id, secondProposal.id);
  view = getProjectView(state, project.id);

  assert.equal(version.name, 'v0.2');
  assert.equal(view.workspace.changeProposals[0].status, 'Applied');
  assert.equal(view.prd.chapters.find((chapter) => chapter.id === 'requirements').content.includes('风险标记'), true);
  assert.equal(view.workspace.versions[0].diff.added.length > 0, true);
});

test('rolling back to a saved version restores the PRD chapters and records a new version', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '回滚验证' });
  const original = getProjectView(state, project.id).prd.chapters;
  const changed = original.map((chapter) =>
    chapter.id === 'scope' ? { ...chapter, content: '修改后的范围：仅验证回滚。' } : chapter
  );

  savePrd(state, project.id, changed, '保存错误范围');
  const rollback = rollbackPrdVersion(state, project.id, 'v0.1');
  const view = getProjectView(state, project.id);

  assert.equal(rollback.name, 'v0.3');
  assert.equal(view.prd.chapters.find((chapter) => chapter.id === 'scope').content, original.find((chapter) => chapter.id === 'scope').content);
  assert.match(view.workspace.versions[0].summary, /回滚到 v0.1/);
});

test('generates editable UI spec and delivery package from confirmed PRD', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '交付包验证' });
  const source = addRequirementSource(state, project.id, {
    type: '文档',
    content: '产品经理需要一个需求评审看板，包含需求来源、PRD 章节、UI 设计方案和交付包导出。',
    fileName: 'brief.md'
  });
  const proposal = getProjectView(state, project.id).workspace.changeProposals.find((item) => item.sourceIds.includes(source.id));
  applyChangeProposal(state, project.id, proposal.id);
  savePrd(state, project.id, getProjectView(state, project.id).prd.chapters, '确认 PRD 初稿');

  const uiSpec = generateUiSpec(state, project.id);
  const delivery = exportDeliveryPackage(state, project.id);
  const view = getProjectView(state, project.id);

  assert.equal(uiSpec.status, 'Draft');
  assert.equal(uiSpec.pages.some((page) => page.name === '需求输入'), true);
  assert.equal(uiSpec.pages.some((page) => page.modules.includes('PRD 章节编辑器')), true);
  assert.match(delivery, /## UI 设计说明/);
  assert.match(delivery, /## 研发任务/);
  assert.match(delivery, /需求评审看板/);
  assert.equal(view.workspace.uiSpec.pages.length > 0, true);
  assert.equal(view.workspace.delivery.ready, true);
});

test('generates a complete PRD document with stories, rules, edge cases, and acceptance matrix', () => {
  const state = createInitialState();
  const project = createProject(state, {
    name: '完整 PRD 验证',
    description: '验证从一句话需求生成可评审的完整 PRD。'
  });
  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '为产品经理提供需求文档生成器，支持输入需求后产出用户故事、业务规则、异常场景和验收标准。'
  });
  const proposal = getProjectView(state, project.id).workspace.changeProposals.find((item) => item.sourceIds.includes(source.id));
  applyChangeProposal(state, project.id, proposal.id);

  const document = generateFullPrdDocument(state, project.id);
  generateFullPrdDocument(state, project.id);
  const view = getProjectView(state, project.id);
  const prdArtifacts = view.workspace.artifacts.filter((artifact) => artifact.name === '完整 PRD 验证 完整 PRD');

  assert.equal(document.title, '完整 PRD 验证 PRD');
  assert.equal(document.sections.some((section) => section.id === 'user-stories'), true);
  assert.equal(document.sections.some((section) => section.id === 'business-rules'), true);
  assert.equal(document.sections.some((section) => section.id === 'edge-cases'), true);
  assert.equal(document.acceptanceMatrix.length >= 3, true);
  assert.equal(document.skillRun.primarySkill, 'pm-workbench');
  assert.equal(document.skillRun.stage, 'Stage 3 PRD');
  assert.equal(document.skillRun.supportingSkills.includes('writing-plans'), true);
  assert.equal(document.skillRun.gate.status, 'Passed');
  assert.equal(document.skillRun.outputs.includes('验收标准'), true);
  assert.equal(document.sections.find((section) => section.id === 'functional-requirements').items.some((item) => item.includes('请补充')), false);
  assert.match(document.markdown, /## Skill 生成记录/);
  assert.match(document.markdown, /主控 Skill：pm-workbench/);
  assert.match(document.markdown, /支撑 Skill：writing-plans/);
  assert.match(document.markdown, /## 用户故事/);
  assert.match(document.markdown, /## 业务规则/);
  assert.match(document.markdown, /## 异常场景/);
  assert.match(document.markdown, /需求文档生成器/);
  assert.doesNotMatch(document.markdown, /请补充/);
  assert.equal(view.workspace.prdDocument.sections.length, document.sections.length);
  assert.equal(view.workspace.prdDocument.skillRun.primarySkill, 'pm-workbench');
  assert.equal(prdArtifacts.length, 1);
});

test('generates complete PRD documents under the selected project only', () => {
  const state = createInitialState();
  const firstProject = createProject(state, { name: '项目 A 登录' });
  const secondProject = createProject(state, { name: '项目 B 报表' });
  addRequirementSource(state, firstProject.id, {
    type: '一句话',
    content: '项目 A 需要验证码登录，支持手机号输入和错误提示。'
  });
  addRequirementSource(state, secondProject.id, {
    type: '一句话',
    content: '项目 B 需要经营报表，支持导出和趋势分析。'
  });

  const secondDocument = generateFullPrdDocument(state, secondProject.id);
  const firstViewBeforeGeneration = getProjectView(state, firstProject.id);
  const secondView = getProjectView(state, secondProject.id);

  assert.equal(secondDocument.projectId, secondProject.id);
  assert.equal(secondDocument.title, '项目 B 报表 PRD');
  assert.equal(secondView.workspace.project.id, secondProject.id);
  assert.equal(secondView.workspace.prdDocument.title, '项目 B 报表 PRD');
  assert.equal(secondView.workspace.artifacts.some((artifact) => artifact.name === '项目 B 报表 完整 PRD'), true);
  assert.equal(firstViewBeforeGeneration.workspace.project.id, firstProject.id);
  assert.equal(firstViewBeforeGeneration.workspace.prdDocument.sections.length, 0);
  assert.equal(firstViewBeforeGeneration.workspace.artifacts.some((artifact) => artifact.name === '项目 B 报表 完整 PRD'), false);
});

test('generate full PRD updates the project view with a visible generation timestamp', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '生成反馈验证' });
  addRequirementSource(state, project.id, {
    type: '一句话',
    content: '生成 PRD 后页面要给出明确的可见反馈。'
  });

  const document = generateFullPrdDocument(state, project.id);
  const view = getProjectView(state, project.id);

  assert.equal(document.updatedAt, view.workspace.prdDocument.updatedAt);
  assert.equal(view.workspace.prdDocument.updatedAt.length > 0, true);
  assert.equal(view.workspace.prdWorkflow.status, 'Passed');
  assert.equal(view.workspace.prdWorkflow.completedAt.length > 0, true);
});

test('full PRD generation exposes a visible completion signal in the document payload', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '按钮反馈验证' });
  addRequirementSource(state, project.id, {
    type: '一句话',
    content: '点击生成按钮后需要有清晰可见的完成信号。'
  });

  const document = generateFullPrdDocument(state, project.id);

  assert.equal(document.updatedAt.length > 0, true);
  assert.equal(document.workflow.status, 'Passed');
  assert.equal(document.markdown.includes(document.updatedAt), true);
});

test('complete PRD generation records a gated workflow with PRD skill calls', () => {
  const state = createInitialState();
  const project = createProject(state, {
    name: '按钮工作流验证',
    description: '验证生成完整 PRD 按钮会执行可审计工作流。'
  });
  addRequirementSource(state, project.id, {
    type: '一句话',
    content: '生成完整 PRD 时必须调用 writing-plans，并记录 pm-workbench Gate 与 record-replay 过程。'
  });

  const document = generateFullPrdDocument(state, project.id);
  const view = getProjectView(state, project.id);
  const workflow = document.workflow;

  assert.equal(workflow.name, 'PRD 生成工作流');
  assert.equal(workflow.trigger, '生成完整 PRD');
  assert.equal(workflow.stage, 'Stage 3 PRD');
  assert.equal(workflow.status, 'Passed');
  assert.deepEqual(workflow.skillCalls.map((item) => item.skill), ['pm-workbench', 'writing-plans', 'record-replay']);
  assert.equal(workflow.steps[0].label, '项目校验');
  assert.equal(workflow.steps.some((step) => step.skill === 'writing-plans' && step.label === '生成完整 PRD 正文'), true);
  assert.equal(workflow.steps.some((step) => step.skill === 'record-replay' && step.label === '记录可复用流程'), true);
  assert.equal(workflow.steps.every((step) => step.status === 'Passed'), true);
  assert.equal(workflow.gate.status, 'Passed');
  assert.equal(workflow.outputs.includes('完整 PRD 正文'), true);
  assert.equal(view.workspace.prdWorkflow.id, workflow.id);
  assert.equal(view.workspace.prdWorkflow.steps.length, workflow.steps.length);
  assert.match(document.markdown, /## PRD 生成工作流/);
  assert.match(document.markdown, /writing-plans/);
  assert.match(document.markdown, /record-replay/);
});

test('UI spec includes visual wireframes and supports module editing', () => {
  const state = createInitialState();
  const project = createProject(state, { name: 'Wireframe 验证' });
  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '生成一个产品经理工作台 UI，包含需求输入、PRD 文档、UI 设计和产物中心。'
  });
  const proposal = getProjectView(state, project.id).workspace.changeProposals.find((item) => item.sourceIds.includes(source.id));
  applyChangeProposal(state, project.id, proposal.id);

  const uiSpec = generateUiSpec(state, project.id);
  const designPage = uiSpec.pages.find((page) => page.name === 'UI 设计');
  const originalModuleIds = designPage.wireframe.modules.map((module) => module.id);

  moveWireframeModule(state, project.id, designPage.id, originalModuleIds[1], -1);
  removeWireframeModule(state, project.id, designPage.id, originalModuleIds[0]);
  const view = getProjectView(state, project.id);
  const editedPage = view.workspace.uiSpec.pages.find((page) => page.name === 'UI 设计');

  assert.equal(designPage.wireframe.regions.includes('topbar'), true);
  assert.equal(designPage.wireframe.modules.some((module) => module.type === 'canvas'), true);
  assert.equal(designPage.wireframe.modules.some((module) => module.type === 'form'), true);
  assert.equal(editedPage.wireframe.modules.some((module) => module.id === originalModuleIds[0]), false);
  assert.equal(editedPage.wireframe.modules[0].id, originalModuleIds[1]);
});

test('generates UI spec from a selected complete PRD with simulated image skill run', () => {
  const state = createInitialState();
  const project = createProject(state, {
    name: '会员增长工作台',
    description: '为运营和产品经理生成会员增长策略工作台。'
  });
  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '产品经理需要会员增长工作台，支持用户分层、活动配置、转化漏斗和复盘报告。'
  });
  const proposal = getProjectView(state, project.id).workspace.changeProposals.find((item) => item.sourceIds.includes(source.id));
  applyChangeProposal(state, project.id, proposal.id);
  const prdDocument = generateFullPrdDocument(state, project.id);

  const uiSpec = generateUiSpec(state, project.id, { prdDocumentId: 'complete-prd' });

  assert.equal(uiSpec.sourcePrd.id, 'complete-prd');
  assert.equal(uiSpec.sourcePrd.title, prdDocument.title);
  assert.equal(uiSpec.sourcePrd.type, 'complete');
  assert.equal(uiSpec.skillRun.status, 'Passed');
  assert.deepEqual(uiSpec.skillRun.skills.map((item) => item.skill), ['pm-workbench', 'ui-design-agent', 'imagegen-frontend-web']);
  assert.match(uiSpec.analysis.prompt, /会员增长工作台/);
  assert.match(uiSpec.analysis.prompt, /用户分层|活动配置|转化漏斗|复盘报告/);
  assert.equal(uiSpec.imagePreview.kind, 'simulated-ui-image');
  assert.equal(uiSpec.imagePreview.frames.length >= 3, true);
  assert.equal(uiSpec.pages.length > 0, true);
});

test('generates UI spec from draft PRD when no complete PRD exists', () => {
  const state = createInitialState();
  const project = createProject(state, {
    name: '登录体验改造',
    description: '改造登录注册流程。'
  });

  const uiSpec = generateUiSpec(state, project.id, { prdDocumentId: 'draft-prd' });

  assert.equal(uiSpec.sourcePrd.id, 'draft-prd');
  assert.equal(uiSpec.sourcePrd.type, 'draft');
  assert.match(uiSpec.analysis.prompt, /登录体验改造/);
  assert.equal(uiSpec.skillRun.skills.some((item) => item.skill === 'imagegen-frontend-web'), true);
  assert.equal(uiSpec.imagePreview.title.includes('登录体验改造'), true);
});
