import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const appVue = readFileSync(new URL('../src/App.vue', import.meta.url), 'utf8');
const stylesCss = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

function getPrdBlock() {
  const prdStart = appVue.indexOf('<section v-if="activeView === \'prd\'" class="prd-layout">');
  const designStart = appVue.indexOf('<section v-if="activeView === \'design\'"', prdStart);

  if (prdStart === -1 || designStart === -1) {
    return '';
  }

  return appVue.slice(prdStart, designStart);
}

function getPrdDocumentPanelBlock() {
  const prdBlock = getPrdBlock();
  const panelStart = prdBlock.indexOf('<div class="panel prd-document-panel">');
  const bottomRowStart = prdBlock.indexOf('<div class="prd-bottom-row">', panelStart);

  if (panelStart === -1) {
    return '';
  }

  return prdBlock.slice(panelStart, bottomRowStart === -1 ? prdBlock.length : bottomRowStart);
}

function getDesignBlock() {
  const designStart = appVue.indexOf('<section v-if="activeView === \'design\'" class="design-grid">');
  const assetsStart = appVue.indexOf('<section v-if="activeView === \'assets\'"', designStart);

  if (designStart === -1 || assetsStart === -1) {
    return '';
  }

  return appVue.slice(designStart, assetsStart);
}

test('overview removes non-actionable product workflow timeline', () => {
  assert.equal(appVue.includes('产品工作流'), false);
  assert.equal(appVue.includes('stage-timeline'), false);
  assert.equal(appVue.includes('workspace.stages'), false);
  assert.equal(appVue.includes('创建和切换项目'), true);
  assert.equal(appVue.includes('产品经理待办'), true);
  assert.equal(appVue.includes('交付物'), true);
});

test('overview hero communicates product positioning instead of next action', () => {
  const overviewBlock = appVue.match(/<section v-if="activeView === 'overview'" class="overview-grid">([\s\S]*?)<section v-if="activeView === 'prd'"/)?.[1] || '';

  assert.equal(appVue.includes('产品定位'), false);
  assert.equal(appVue.includes('让产品经理从需求输入到 PRD、UI 设计和交付包评审形成闭环'), true);
  assert.equal(appVue.includes('把零散需求沉淀为可追溯、可迭代、可交付的产品资产。'), true);
  assert.equal(appVue.includes('workspace.nextAction'), false);
  assert.equal(overviewBlock.includes('继续补充需求'), false);
});

test('overview hero title uses reverse background gradient text', () => {
  const heroTitleBlock = stylesCss.match(/\.hero-title-gradient\s*\{[\s\S]*?\}/)?.[0] || '';
  const heroHeadingBlocks = Array.from(stylesCss.matchAll(/\.hero-panel h3\s*\{[\s\S]*?\}/g), ([block]) => block).join('\n');

  assert.match(appVue, /<h3 class="hero-title-gradient">让产品经理从需求输入到 PRD、UI 设计和交付包评审形成闭环<\/h3>/);
  assert.match(heroHeadingBlocks, /max-width:\s*1040px;/);
  assert.match(heroTitleBlock, /linear-gradient\(108deg,\s*rgba\(255,\s*255,\s*255,\s*0\)\s*0%,\s*rgba\(255,\s*255,\s*255,\s*0\.95\)\s*18%,\s*rgba\(255,\s*255,\s*255,\s*0\)\s*36%\)/);
  assert.match(heroTitleBlock, /linear-gradient\(135deg,\s*#ffffff\s*0%,\s*#f5f5f7\s*46%,\s*#eef3fa\s*56%,\s*#2b2c30\s*70%,\s*#111113\s*100%\)/);
  assert.match(heroTitleBlock, /background-size:\s*220%\s*100%,\s*100%\s*100%;/);
  assert.match(heroTitleBlock, /-webkit-background-clip:\s*text;/);
  assert.match(heroTitleBlock, /color:\s*transparent;/);
  assert.match(heroTitleBlock, /filter:\s*drop-shadow\(0\s*1px\s*0\s*rgba\(255,\s*255,\s*255,\s*0\.28\)\)\s*drop-shadow\(0\s*18px\s*28px\s*rgba\(0,\s*0,\s*0,\s*0\.18\)\);/);
});

test('top header keeps brand and navigation aligned in one row', () => {
  const sidebarBlock = stylesCss.match(/\.sidebar\s*\{[\s\S]*?\}/)?.[0] || '';
  const navBlock = stylesCss.match(/\.nav-list\s*\{[\s\S]*?\}/)?.[0] || '';
  const tabletBlock = stylesCss.match(/@media \(max-width: 1180px\)\s*\{[\s\S]*?@media \(max-width: 760px\)/)?.[0] || '';

  assert.match(sidebarBlock, /grid-template-columns:\s*minmax\(260px,\s*auto\)\s*minmax\(0,\s*1fr\);/);
  assert.match(navBlock, /justify-self:\s*end;/);
  assert.match(navBlock, /justify-content:\s*flex-end;/);
  assert.equal(/\.sidebar\s*\{[\s\S]*?grid-template-columns:\s*1fr;[\s\S]*?justify-items:\s*center;/.test(tabletBlock), false);
});

test('PRD document merges requirement intake into the PRD page', () => {
  const prdBlock = getPrdBlock();
  const navItemsBlock = appVue.match(/const navItems = \[[\s\S]*?\];/)?.[0] || '';

  assert.notEqual(prdBlock, '');
  assert.match(navItemsBlock, /id:\s*'prd',\s*label:\s*'PRD 文档'/);
  assert.equal(navItemsBlock.includes("id: 'intake'"), false);
  assert.equal(navItemsBlock.includes("label: '需求输入'"), false);
  assert.equal(appVue.includes("activeView === 'intake'"), false);
  assert.match(prdBlock, /class="panel intake-panel"/);
  assert.match(prdBlock, /多模态需求输入/);
  assert.match(prdBlock, /新建或补充需求/);
  assert.match(prdBlock, /v-model="newSource\.content"/);
  assert.match(prdBlock, /class="upload-drop"/);
  assert.match(prdBlock, /class="panel prd-document-panel"/);
  assert.ok(prdBlock.indexOf('class="panel intake-panel"') < prdBlock.indexOf('class="panel prd-document-panel"'));
  assert.match(stylesCss, /\.prd-layout \.intake-panel\s*\{[\s\S]*?grid-column:\s*1\s*\/\s*-1;[\s\S]*?\}/);
});

test('PRD page starts with a project context selector before requirement intake', () => {
  const prdBlock = getPrdBlock();
  const projectContextIndex = prdBlock.indexOf('class="panel prd-project-context"');
  const intakeIndex = prdBlock.indexOf('class="panel intake-panel"');
  const generateButton = prdBlock.match(/<button class="primary-button prd-generate-button"[\s\S]*?>/)?.[0] || '';

  assert.notEqual(prdBlock, '');
  assert.ok(projectContextIndex > -1);
  assert.ok(intakeIndex > -1);
  assert.ok(projectContextIndex < intakeIndex);
  assert.match(prdBlock, /当前项目/);
  assert.match(prdBlock, /PRD 将生成到该项目下/);
  assert.match(prdBlock, /class="project-picker"/);
  assert.match(prdBlock, /class="project-picker-trigger"/);
  assert.match(prdBlock, /class="project-picker-menu"/);
  assert.match(prdBlock, /role="listbox"/);
  assert.match(prdBlock, /role="option"/);
  assert.match(prdBlock, /@click="toggleProjectPicker"/);
  assert.match(prdBlock, /@click="chooseProject\(project\.id\)"/);
  assert.match(prdBlock, /v-for="project in projects"/);
  assert.match(prdBlock, /{{ activeProjectSummary\.version }}/);
  assert.match(prdBlock, /{{ activeProjectSummary\.sourceCount }}/);
  assert.match(prdBlock, /请先在工作台总览创建项目/);
  assert.match(appVue, /const activeProjectSummary = computed/);
  assert.match(appVue, /const isProjectPickerOpen = ref\(false\)/);
  assert.match(appVue, /function toggleProjectPicker/);
  assert.match(appVue, /async function chooseProject/);
  assert.match(generateButton, /:disabled="!activeProjectId"/);
  assert.equal(prdBlock.includes('<select'), false);
  assert.equal(prdBlock.includes('class="project-context-select"'), false);
  assert.match(stylesCss, /\.prd-project-context\s*\{[\s\S]*?grid-column:\s*1\s*\/\s*-1;[\s\S]*?\}/);
  assert.match(stylesCss, /\.project-picker-menu\s*\{[\s\S]*?position:\s*absolute;[\s\S]*?border-radius:\s*24px;[\s\S]*?\}/);
  assert.match(stylesCss, /\.project-picker-option\s*\{[\s\S]*?text-overflow:\s*ellipsis;[\s\S]*?\}/);
});

test('PRD document intake area removes the non-actionable AI parsing summary side panel', () => {
  const prdBlock = getPrdBlock();

  assert.notEqual(prdBlock, '');
  assert.match(prdBlock, /class="panel intake-panel"/);
  assert.equal(prdBlock.includes('class="panel parse-panel"'), false);
  assert.equal(prdBlock.includes('AI 解析'), false);
  assert.equal(prdBlock.includes('结构化需求摘要'), false);
  assert.equal(prdBlock.includes('class="insight-list"'), false);
  assert.equal(prdBlock.includes('class="question-list"'), false);
  assert.equal(appVue.includes('workspace.insights'), false);
  assert.equal(appVue.includes('workspace.questions'), false);
  assert.equal(stylesCss.includes('.parse-panel'), false);
  assert.equal(stylesCss.includes('.insight-list'), false);
  assert.equal(stylesCss.includes('.question-list'), false);
});

test('PRD document intake area removes the bottom source submission and history strip', () => {
  const prdBlock = getPrdBlock();

  assert.notEqual(prdBlock, '');
  assert.match(prdBlock, /class="panel intake-panel"/);
  assert.match(prdBlock, /class="upload-drop"/);
  assert.match(prdBlock, /上传文档 \/ PDF \/ 图片/);
  assert.equal(prdBlock.includes('class="input-row"'), false);
  assert.equal(prdBlock.includes('class="source-grid"'), false);
  assert.equal(prdBlock.includes('v-model="newSource.type"'), false);
  assert.equal(prdBlock.includes('加入需求源并解析'), false);
  assert.equal(prdBlock.includes('workspace.sources'), false);
  assert.equal(prdBlock.includes('可信度'), false);
  assert.equal(stylesCss.includes('.source-grid'), false);
  assert.equal(stylesCss.includes('.input-row'), false);
});

test('PRD page removes the bottom review modules', () => {
  const prdBlock = getPrdBlock();
  const prdLayoutBlock = stylesCss.match(/\.prd-layout\s*\{[\s\S]*?\}/)?.[0] || '';

  assert.notEqual(prdBlock, '');
  assert.equal(prdBlock.includes('class="prd-bottom-row"'), false);
  assert.equal(prdBlock.includes('class="panel version-panel"'), false);
  assert.equal(prdBlock.includes('class="panel revision-panel"'), false);
  assert.equal(prdBlock.includes('class="panel impact-panel"'), false);
  assert.equal(prdBlock.includes('补充需求评审'), false);
  assert.equal(prdBlock.includes('修订记录'), false);
  assert.equal(prdBlock.includes('变更影响'), false);
  assert.equal(stylesCss.includes('.prd-bottom-row'), false);
  assert.equal(stylesCss.includes('.version-panel'), false);
  assert.equal(stylesCss.includes('.revision-panel'), false);
  assert.equal(stylesCss.includes('.impact-panel'), false);
  assert.equal(stylesCss.includes('.proposal-card'), false);
  assert.equal(stylesCss.includes('.impact-box'), false);
  assert.match(prdLayoutBlock, /grid-template-columns:\s*minmax\(0,\s*1fr\);/);
});

test('PRD page removes the draft chapter editor block', () => {
  assert.equal(appVue.includes('class="chapter-list"'), false);
  assert.equal(appVue.includes('class="panel editor-panel"'), false);
  assert.equal(appVue.includes('PRD 文档编辑器'), false);
  assert.equal(appVue.includes('PRD 章节'), false);
  assert.equal(appVue.includes('自动草稿'), false);
  assert.equal(appVue.includes('保存新版本'), false);
  assert.equal(appVue.includes('根据补充生成变更提案'), false);
  assert.equal(appVue.includes('currentChapter'), false);
  assert.equal(appVue.includes('activeChapterId'), false);
  assert.equal(appVue.includes('saveCurrentPrd'), false);
  assert.equal(appVue.includes('proposeChange'), false);
  assert.equal(stylesCss.includes('.chapter-list'), false);
  assert.equal(stylesCss.includes('.editor-panel'), false);
});

test('complete PRD renders as a readable document instead of summary cards', () => {
  const prdPanel = getPrdDocumentPanelBlock();
  const shellBlock = stylesCss.match(/\.prd-document-shell\s*\{[\s\S]*?\}/)?.[0] || '';
  const bodyBlock = stylesCss.match(/\.prd-document-body\s*\{[\s\S]*?\}/)?.[0] || '';
  const sectionBlock = stylesCss.match(/\.prd-document-section\s*\{[\s\S]*?\}/)?.[0] || '';

  assert.match(prdPanel, /class="prd-document-shell"/);
  assert.match(prdPanel, /class="prd-document-toc"/);
  assert.match(prdPanel, /class="prd-document-body"/);
  assert.match(prdPanel, /class="prd-document-section"/);
  assert.match(prdPanel, /workspace\.prdDocument\.acceptanceMatrix/);
  assert.match(appVue, /normalizeWorkspace/);
  assert.match(appVue, /createEmptyWorkspace\(\)\.prdDocument/);
  assert.equal(prdPanel.includes('class="prd-document-grid"'), false);
  assert.equal(prdPanel.includes('class="document-section"'), false);
  assert.equal(prdPanel.includes('section.items.slice(0, 4)'), false);
  assert.equal(stylesCss.includes('.prd-document-grid'), false);
  assert.equal(stylesCss.includes('.document-section'), false);
  assert.match(shellBlock, /display:\s*grid;/);
  assert.match(bodyBlock, /max-width:\s*920px;/);
  assert.match(sectionBlock, /border-bottom:\s*1px solid rgba\(0,\s*0,\s*0,\s*0\.08\);/);
});

test('PRD document removes the oversized hero block and centers the generate action', () => {
  const prdPanel = getPrdDocumentPanelBlock();
  const actionBlock = stylesCss.match(/\.prd-generate-action\s*\{[\s\S]*?\}/)?.[0] || '';
  const buttonBlock = stylesCss.match(/\.prd-generate-button\s*\{[\s\S]*?\}/)?.[0] || '';

  assert.equal(prdPanel.includes('class="prd-document-hero"'), false);
  assert.equal(prdPanel.includes('class="prd-document-heading"'), false);
  assert.equal(prdPanel.includes('class="prd-document-meta"'), false);
  assert.equal(prdPanel.includes('class="prd-document-lead"'), false);
  assert.match(prdPanel, /class="prd-generate-action"/);
  assert.match(prdPanel, /class="primary-button prd-generate-button"/);
  assert.match(prdPanel, /class="prd-generation-hint"/);
  assert.ok(prdPanel.indexOf('class="prd-generate-action"') < prdPanel.indexOf('class="prd-document-shell"'));
  assert.equal(stylesCss.includes('.prd-document-hero'), false);
  assert.equal(stylesCss.includes('.prd-document-heading'), false);
  assert.equal(stylesCss.includes('.prd-document-meta'), false);
  assert.equal(stylesCss.includes('.prd-document-lead'), false);
  assert.equal(stylesCss.includes('.prd-generation-hint'), true);
  assert.match(actionBlock, /display:\s*flex;/);
  assert.match(actionBlock, /justify-content:\s*center;/);
  assert.match(buttonBlock, /min-height:\s*58px;/);
  assert.match(buttonBlock, /padding:\s*0\s*34px;/);
  assert.match(buttonBlock, /font-size:\s*16px;/);
});

test('PRD document removes the title summary block and skill generation record', () => {
  const prdPanel = getPrdDocumentPanelBlock();

  assert.equal(prdPanel.includes('完整 PRD 产物'), false);
  assert.equal(prdPanel.includes('可评审 PRD 文档'), false);
  assert.equal(prdPanel.includes('class="skill-run-card"'), false);
  assert.equal(prdPanel.includes('Skill 生成记录'), false);
  assert.equal(prdPanel.includes('workspace.prdDocument.skillRun.primarySkill'), false);
  assert.equal(prdPanel.includes('workspace.prdDocument.skillRun.supportingSkills'), false);
  assert.equal(stylesCss.includes('.skill-run-card'), false);
  assert.match(prdPanel, /class="prd-generate-action"/);
  assert.match(prdPanel, /class="prd-document-toc"/);
  assert.match(prdPanel, /class="prd-document-body"/);
});

test('PRD document hides the gated workflow panel while keeping the generate action', () => {
  const prdPanel = getPrdDocumentPanelBlock();

  assert.notEqual(prdPanel, '');
  assert.match(prdPanel, /@click="generateFullPrd"/);
  assert.match(prdPanel, /class="prd-generation-hint"/);
  assert.equal(prdPanel.includes('class="prd-workflow-panel"'), false);
  assert.equal(prdPanel.includes('PRD 生成工作流'), false);
  assert.equal(prdPanel.includes('workspace.prdWorkflow.steps'), false);
  assert.equal(prdPanel.includes('workspace.prdWorkflow.skillCalls'), false);
  assert.equal(prdPanel.includes('workflowStep.skill'), false);
  assert.equal(prdPanel.includes('workflowSkill.skill'), false);
  assert.equal(stylesCss.includes('.prd-workflow-panel'), false);
  assert.equal(stylesCss.includes('.workflow-step-list'), false);
  assert.equal(stylesCss.includes('.workflow-skill-list'), false);
});

test('UI design page selects a PRD document before generating UI', () => {
  const designBlock = getDesignBlock();

  assert.notEqual(designBlock, '');
  assert.match(designBlock, /class="design-prd-toolbar"/);
  assert.match(designBlock, /class="design-prd-selector"/);
  assert.match(designBlock, /aria-label="选择用于生成 UI 的 PRD 文档"/);
  assert.match(designBlock, /v-model="selectedPrdDocumentId"/);
  assert.match(designBlock, /v-for="option in prdDocumentOptions"/);
  assert.match(designBlock, /:disabled="option\.disabled"/);
  assert.match(designBlock, /class="design-prd-chevron"/);
  assert.match(appVue, /const selectedPrdDocumentId = ref\(''\)/);
  assert.match(appVue, /const prdDocumentOptions = computed/);
  assert.match(appVue, /function syncSelectedPrdDocument/);
  assert.match(appVue, /JSON\.stringify\(\{\s*prdDocumentId:\s*selectedPrdDocumentId\.value\s*\}\)/);
  assert.match(stylesCss, /\.design-prd-toolbar\s*\{[\s\S]*?justify-content:\s*center;[\s\S]*?\}/);
  assert.match(stylesCss, /\.design-prd-selector\s*\{[\s\S]*?border-radius:\s*999px;[\s\S]*?\}/);
});

test('UI design page renders simulated image preview and UI skill chain', () => {
  const designBlock = getDesignBlock();

  assert.notEqual(designBlock, '');
  assert.match(designBlock, /workspace\.uiSpec\.sourcePrd/);
  assert.match(designBlock, /workspace\.uiSpec\.skillRun\.skills/);
  assert.match(designBlock, /workspace\.uiSpec\.analysis\.prompt/);
  assert.match(designBlock, /workspace\.uiSpec\.imagePreview\.frames/);
  assert.match(designBlock, /class="ui-generation-context"/);
  assert.match(designBlock, /class="ui-skill-chain"/);
  assert.match(designBlock, /class="ui-prompt-preview"/);
  assert.match(designBlock, /class="simulated-image-preview"/);
  assert.match(designBlock, /class="simulated-preview-frame"/);
  assert.match(appVue, /sourcePrd:\s*null/);
  assert.match(appVue, /imagePreview:\s*\{/);
  assert.match(appVue, /frames:\s*\[\]/);
  assert.match(appVue, /const uiSpec = \{/);
  assert.match(stylesCss, /\.simulated-image-preview\s*\{[\s\S]*?display:\s*grid;[\s\S]*?\}/);
  assert.match(stylesCss, /\.simulated-preview-frame\s*\{[\s\S]*?border-radius:\s*22px;[\s\S]*?\}/);
});
