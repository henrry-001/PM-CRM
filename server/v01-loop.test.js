import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addRequirementSource,
  applyChangeProposal,
  createInitialState,
  createProject,
  exportDeliveryPackage,
  exportProjectMarkdown,
  generateUiSpec,
  getProjectView,
  savePrd
} from './domain.js';

test('V0.1 loop creates project, source, PRD version, and markdown export', () => {
  const state = createInitialState();
  const project = createProject(state, {
    name: 'V0.1 闭环验证项目',
    description: '验证从需求输入到 PRD 导出的最短闭环。'
  });

  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '产品经理需要输入一段业务想法，自动生成可编辑 PRD，并能导出 Markdown 给研发评审。'
  });
  const proposed = getProjectView(state, project.id);
  applyChangeProposal(state, project.id, proposed.workspace.changeProposals.find((proposal) => proposal.sourceIds.includes(source.id)).id);

  const sourced = getProjectView(state, project.id);
  const chapters = sourced.prd.chapters.map((chapter) =>
    chapter.id === 'acceptance' ? { ...chapter, content: `${chapter.content}\n- 导出的 Markdown 可以独立阅读。` } : chapter
  );
  savePrd(state, project.id, chapters, '验证 V0.1 PRD 保存闭环');
  const saved = getProjectView(state, project.id);
  const markdown = exportProjectMarkdown(state, project.id);

  assert.equal(saved.workspace.project.name, 'V0.1 闭环验证项目');
  assert.equal(saved.workspace.sources.length, 1);
  assert.equal(saved.workspace.project.version, 'v0.3');
  assert.match(saved.workspace.gate.status, /待补全/);
  assert.match(markdown, /^# V0\.1 闭环验证项目/m);
  assert.match(markdown, /## PRD/);
  assert.match(markdown, /## 需求来源/);
  assert.match(markdown, /导出的 Markdown 可以独立阅读/);
});

test('closed loop exposes proposals, UI spec, rollback, and delivery package in project view', () => {
  const state = createInitialState();
  const project = createProject(state, { name: '闭环能力视图验证' });
  const source = addRequirementSource(state, project.id, {
    type: '一句话',
    content: '实现一个产品经理交付中心，可以导出 PRD、UI 规格、验收清单和研发任务。'
  });
  let view = getProjectView(state, project.id);
  const proposal = view.workspace.changeProposals.find((item) => item.sourceIds.includes(source.id));

  assert.equal(proposal.status, 'Pending');
  assert.equal(view.workspace.delivery.ready, false);

  applyChangeProposal(state, project.id, proposal.id);
  savePrd(state, project.id, getProjectView(state, project.id).prd.chapters, '确认 PRD');
  const uiSpec = generateUiSpec(state, project.id);
  view = getProjectView(state, project.id);
  const delivery = exportDeliveryPackage(state, project.id);

  assert.equal(uiSpec.pages.length > 0, true);
  assert.equal(view.workspace.delivery.ready, true);
  assert.match(delivery, /# 闭环能力视图验证/);
  assert.match(delivery, /## UI 设计说明/);
  assert.match(delivery, /## 研发任务/);
});
