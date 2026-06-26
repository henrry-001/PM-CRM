# UI Design PRD Picker Simulated Image Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a PRD selector on the UI Design page and generate a free-tier local simulated UI image workflow from the selected PRD.

**Architecture:** The backend stays deterministic and local-first: `generateUiSpec(state, projectId, options)` resolves a selected PRD source, parses it into UI design intent, and stores enriched UI spec metadata. The frontend adds a capsule selector and renders the selected source, skill chain, prompt, visual direction, wireframes, and local preview data returned in `workspace.uiSpec`.

**Tech Stack:** Vue 3 single-file app, Node.js HTTP server, local JSON state, Node test runner, Vite.

## Global Constraints

- No real image generation API integration in this iteration.
- No persistent binary image uploads.
- No account or team permission model.
- No cross-project PRD selection.
- Keep the implementation free-tier friendly: no external AI image API, no API key, no async queue.
- Store generated design output in the existing `uiSpecs` collection.
- Existing tests and production build must pass.

---

## File Structure

- Modify `server/domain.js`: extend `generateUiSpec` with selected PRD source resolution, deterministic PRD parsing, simulated skill chain, and image preview metadata.
- Modify `server/index.js`: read JSON body for `POST /api/projects/:projectId/ui-spec` and pass `prdDocumentId` into `generateUiSpec`.
- Modify `server/domain.test.js`: add backend behavior tests for complete PRD, draft fallback, skill run, prompt, and image preview.
- Modify `server/ui-structure.test.js`: add frontend structure tests for PRD selector, selected PRD request body, skill chain, and simulated image preview rendering.
- Modify `src/App.vue`: add selector state/options, request payload, and design-page UI.
- Modify `src/styles.css`: add compact capsule selector and preview card styles.

---

### Task 1: Backend Selected-PRD UI Spec Generation

**Files:**
- Modify: `server/domain.js`
- Modify: `server/index.js`
- Test: `server/domain.test.js`

**Interfaces:**
- Consumes: existing `generateUiSpec(state, projectId)` callers.
- Produces: `generateUiSpec(state, projectId, options = {})`, where `options.prdDocumentId` is `"complete-prd"` or `"draft-prd"`.
- Produces in `uiSpec`: `sourcePrd`, `analysis`, `skillRun`, `imagePreview`.

- [ ] **Step 1: Write failing backend tests**

Add these tests to `server/domain.test.js` after the existing complete PRD generation tests:

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
/Users/edy/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
```

Expected: FAIL because `generateUiSpec` does not yet accept `options`, and `uiSpec.sourcePrd`, `uiSpec.analysis`, `uiSpec.skillRun`, and `uiSpec.imagePreview` are missing.

- [ ] **Step 3: Implement selected PRD source resolution**

In `server/domain.js`, change the function signature and add helpers:

```js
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
```

Add helper functions near the existing UI helper functions:

```js
function resolveUiPrdSource(state, project, prd, requestedId = '') {
  const complete = latestPrdDocument(state, project.id);
  if (requestedId === 'complete-prd' && complete) {
    return {
      id: 'complete-prd',
      type: 'complete',
      title: complete.title,
      version: complete.version,
      text: [
        complete.title,
        ...complete.sections.flatMap((section) => [section.title, section.content, ...(section.items || [])]),
        ...(complete.acceptanceMatrix || []).flatMap((row) => [row.scenario, row.then])
      ].filter(Boolean).join('\n'),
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
  const roles = splitRoles(text.match(/产品经理|运营|设计师|研发|业务负责人/g)?.join('、') || '产品经理、业务负责人、设计师');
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
        output: `已读取「${prdSource.title}」。`
      },
      {
        skill: 'ui-design-agent',
        role: 'UI 结构与视觉方向',
        status: 'Passed',
        output: `已生成 ${analysis.pages.length} 个页面方向和 ${analysis.components.length} 个组件候选。`
      },
      {
        skill: 'imagegen-frontend-web',
        role: '模拟 UI 生图',
        status: 'Passed',
        output: '已生成本地模拟图预览数据，未调用外部图片 API。'
      }
    ]
  };
}

function createSimulatedImagePreview(project, analysis) {
  return {
    kind: 'simulated-ui-image',
    title: `${project.name} UI 概念图`,
    subtitle: analysis.direction,
    palette: ['#f5f7fb', '#ffffff', '#1d1d1f', '#0066cc', '#34c759'],
    frames: analysis.pages.slice(0, 4).map((page, index) => ({
      label: page,
      modules: analysis.modules.slice(index, index + 4)
    }))
  };
}

function buildUiPagesFromAnalysis(project, prd, sources, analysis) {
  const basePages = buildUiPages(project, prd, sources);
  return basePages.map((page, index) => ({
    ...page,
    goal: analysis.pages[index] ? `${analysis.pages[index]}：${page.goal}` : page.goal,
    modules: uniqueList([...(page.modules || []), ...analysis.modules.slice(index, index + 3)]).slice(0, 8),
    wireframe: createWireframe({
      ...page,
      modules: uniqueList([...(page.modules || []), ...analysis.modules.slice(index, index + 3)]).slice(0, 8)
    })
  }));
}
```

- [ ] **Step 4: Pass request body into `generateUiSpec`**

In `server/index.js`, update the UI spec route:

```js
const uiSpecMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/ui-spec$/);
if (req.method === 'POST' && uiSpecMatch) {
  const body = await readBody(req);
  const state = await store.read();
  generateUiSpec(state, uiSpecMatch[1], { prdDocumentId: body.prdDocumentId });
  await store.write(state);
  sendJson(res, 200, getProjectView(state, uiSpecMatch[1]));
  return;
}
```

- [ ] **Step 5: Run tests to verify backend passes**

Run:

```bash
/Users/edy/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
```

Expected: PASS, including the two new selected-PRD UI generation tests.

- [ ] **Step 6: Commit backend task**

Run:

```bash
git add server/domain.js server/index.js server/domain.test.js
git commit -m "feat: generate UI spec from selected PRD"
```

---

### Task 2: Frontend PRD Selector And Simulated Image Preview

**Files:**
- Modify: `src/App.vue`
- Modify: `src/styles.css`
- Test: `server/ui-structure.test.js`

**Interfaces:**
- Consumes: `workspace.uiSpec.sourcePrd`, `workspace.uiSpec.analysis`, `workspace.uiSpec.skillRun`, `workspace.uiSpec.imagePreview`.
- Produces: request body `{ prdDocumentId: selectedPrdDocumentId.value }` for `POST /api/projects/:projectId/ui-spec`.

- [ ] **Step 1: Write failing frontend structure tests**

Add this test to `server/ui-structure.test.js`:

```js
test('UI design page selects a PRD and displays simulated image generation metadata', () => {
  const designBlock = appVue.match(/<section v-if="activeView === 'design'" class="design-grid">([\s\S]*?)<section v-if="activeView === 'assets'"/)?.[1] || '';

  assert.match(designBlock, /class="design-prd-selector"/);
  assert.match(designBlock, /v-model="selectedPrdDocumentId"/);
  assert.match(designBlock, /v-for="option in prdDocumentOptions"/);
  assert.match(designBlock, /生成 UI 设计/);
  assert.match(appVue, /const selectedPrdDocumentId = ref/);
  assert.match(appVue, /const prdDocumentOptions = computed/);
  assert.match(appVue, /prdDocumentId:\s*selectedPrdDocumentId\.value/);
  assert.match(designBlock, /workspace\.uiSpec\.skillRun/);
  assert.match(designBlock, /workspace\.uiSpec\.analysis\.prompt/);
  assert.match(designBlock, /workspace\.uiSpec\.imagePreview/);
  assert.match(stylesCss, /\.design-prd-selector\s*\{/);
  assert.match(stylesCss, /\.simulated-image-preview\s*\{/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run:

```bash
/Users/edy/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
```

Expected: FAIL because the design page does not have the selector or simulated image metadata blocks.

- [ ] **Step 3: Add selector state and request payload**

In `src/App.vue`, add:

```js
const selectedPrdDocumentId = ref('');

const prdDocumentOptions = computed(() => {
  const options = [];
  if (workspace.prdDocument.sections.length) {
    options.push({
      id: 'complete-prd',
      label: workspace.prdDocument.title || `${activeProjectSummary.value.name} 完整 PRD`,
      version: workspace.prdDocument.version || activeProjectSummary.value.version
    });
  }
  if (prdDraft.chapters.length) {
    options.push({
      id: 'draft-prd',
      label: `${activeProjectSummary.value.name} PRD 草稿`,
      version: activeProjectSummary.value.version
    });
  }
  return options;
});
```

Update `applyWorkspaceData(data)` after `prdDraft.chapters.splice(...)`:

```js
const optionIds = prdDocumentOptions.value.map((option) => option.id);
if (!optionIds.includes(selectedPrdDocumentId.value)) {
  selectedPrdDocumentId.value = optionIds[0] || '';
}
```

Update `generateDesign()`:

```js
async function generateDesign() {
  if (!activeProjectId.value || !selectedPrdDocumentId.value) return;
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/ui-spec`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prdDocumentId: selectedPrdDocumentId.value })
  });
  const data = await response.json();
  applyWorkspaceData(data);
  activeView.value = 'design';
}
```

- [ ] **Step 4: Add design-page selector and metadata UI**

Replace the current design header block in `src/App.vue` with:

```vue
<div class="design-toolbar">
  <div class="design-prd-selector">
    <label for="design-prd-select">PRD 文档</label>
    <select id="design-prd-select" v-model="selectedPrdDocumentId" :disabled="!prdDocumentOptions.length">
      <option v-for="option in prdDocumentOptions" :key="option.id" :value="option.id">
        {{ option.label }} · {{ option.version }}
      </option>
    </select>
  </div>
  <button class="primary-button" type="button" :disabled="!activeProjectId || !selectedPrdDocumentId" @click="generateDesign">生成 UI 设计</button>
</div>
```

Below the toolbar and before `wireframe-stack`, add:

```vue
<div v-if="workspace.uiSpec.sourcePrd" class="design-generation-summary">
  <article>
    <span>选中 PRD</span>
    <strong>{{ workspace.uiSpec.sourcePrd.title }}</strong>
    <small>{{ workspace.uiSpec.sourcePrd.type }} · {{ workspace.uiSpec.sourcePrd.version }}</small>
  </article>
  <article>
    <span>Skill 调用链</span>
    <div class="skill-chain">
      <b v-for="skill in workspace.uiSpec.skillRun.skills" :key="skill.skill">{{ skill.skill }}</b>
    </div>
  </article>
  <article class="prompt-card">
    <span>UI 设计提示词</span>
    <p>{{ workspace.uiSpec.analysis.prompt }}</p>
  </article>
</div>

<div v-if="workspace.uiSpec.imagePreview" class="simulated-image-preview">
  <div>
    <span>模拟生成图</span>
    <h4>{{ workspace.uiSpec.imagePreview.title }}</h4>
    <p>{{ workspace.uiSpec.imagePreview.subtitle }}</p>
  </div>
  <div class="simulated-image-canvas">
    <article v-for="frame in workspace.uiSpec.imagePreview.frames" :key="frame.label">
      <strong>{{ frame.label }}</strong>
      <i v-for="module in frame.modules" :key="module">{{ module }}</i>
    </article>
  </div>
</div>
```

- [ ] **Step 5: Extend empty workspace defaults**

In `createEmptyWorkspace()`, update `uiSpec` to include:

```js
uiSpec: {
  sourcePrd: null,
  analysis: { prompt: '', direction: '', modules: [], pages: [], roles: [], acceptanceHighlights: [] },
  skillRun: { status: '', skills: [] },
  imagePreview: null,
  pages: [],
  components: [],
  states: [],
  reviewChecklist: []
}
```

- [ ] **Step 6: Add CSS**

Add to `src/styles.css`:

```css
.design-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.design-prd-selector {
  min-width: min(100%, 430px);
  min-height: 58px;
  border-radius: 999px;
  padding: 6px 18px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(245, 245, 247, 0.92));
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08), 0 16px 34px rgba(0, 0, 0, 0.08);
}

.design-prd-selector label {
  color: #6e6e73;
  font-size: 13px;
  font-weight: 650;
}

.design-prd-selector select {
  min-width: 0;
  border: 0;
  outline: 0;
  color: #1d1d1f;
  background: transparent;
  font: inherit;
  font-size: 15px;
  font-weight: 650;
}

.design-generation-summary {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) minmax(220px, 1fr) minmax(280px, 1.5fr);
  gap: 12px;
  margin-bottom: 18px;
}

.design-generation-summary article,
.simulated-image-preview {
  border-radius: 24px;
  padding: 18px;
  background: #f5f5f7;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.06);
}

.design-generation-summary span,
.simulated-image-preview span {
  display: block;
  margin-bottom: 8px;
  color: #6e6e73;
  font-size: 12px;
  font-weight: 650;
}

.design-generation-summary strong {
  display: block;
  color: #1d1d1f;
  font-size: 16px;
}

.design-generation-summary small,
.design-generation-summary p,
.simulated-image-preview p {
  color: #6e6e73;
  line-height: 1.55;
}

.skill-chain {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.skill-chain b {
  min-height: 30px;
  border-radius: 999px;
  padding: 7px 10px;
  background: #fff;
  color: #0066cc;
  font-size: 12px;
  font-weight: 700;
}

.prompt-card {
  grid-column: span 1;
}

.prompt-card p {
  max-height: 110px;
  overflow: auto;
  margin: 0;
  font-size: 13px;
}

.simulated-image-preview {
  margin-bottom: 18px;
  display: grid;
  grid-template-columns: minmax(220px, 0.8fr) minmax(320px, 1.2fr);
  gap: 18px;
}

.simulated-image-preview h4 {
  margin: 0 0 8px;
  color: #1d1d1f;
  font-size: 24px;
  letter-spacing: -0.02em;
}

.simulated-image-canvas {
  min-height: 240px;
  border-radius: 28px;
  padding: 14px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  background: linear-gradient(135deg, #f5f7fb, #ffffff);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.06);
}

.simulated-image-canvas article {
  min-height: 96px;
  border-radius: 18px;
  padding: 12px;
  display: grid;
  align-content: start;
  gap: 7px;
  background: #fff;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.07);
}

.simulated-image-canvas strong {
  color: #1d1d1f;
  font-size: 14px;
}

.simulated-image-canvas i {
  border-radius: 999px;
  padding: 5px 8px;
  color: #424245;
  background: #f5f5f7;
  font-size: 11px;
  font-style: normal;
}
```

Add responsive adjustment inside the existing mobile media query:

```css
.design-toolbar,
.simulated-image-preview {
  grid-template-columns: 1fr;
}

.design-generation-summary {
  grid-template-columns: 1fr;
}

.simulated-image-canvas {
  grid-template-columns: 1fr;
}
```

- [ ] **Step 7: Run tests and build**

Run:

```bash
/Users/edy/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
/Users/edy/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm build
```

Expected: both PASS.

- [ ] **Step 8: Commit frontend task**

Run:

```bash
git add src/App.vue src/styles.css server/ui-structure.test.js
git commit -m "feat: add PRD selector to UI design flow"
```

---

## Final Verification

- [ ] Run full tests:

```bash
/Users/edy/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
```

Expected: all tests pass.

- [ ] Run production build:

```bash
/Users/edy/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm build
```

Expected: Vite build succeeds and outputs `dist/index.html`, CSS, and JS.

- [ ] Push to GitHub and verify Render deploy:

```bash
git log --oneline -3
```

Expected: latest commits include:

```text
feat: add PRD selector to UI design flow
feat: generate UI spec from selected PRD
```

- [ ] Verify production API after Render deploy:

```bash
curl -s https://spiritmatee.com/api/workspace
```

Expected: JSON response renders, and after creating a project plus PRD, generated `workspace.uiSpec` includes `sourcePrd`, `skillRun`, `analysis`, and `imagePreview`.

## Self-Review

- Spec coverage: covered PRD selector, selected-PRD request, deterministic parsing, simulated skill chain, local preview data, no external AI, no persistence change, tests, and build.
- Placeholder scan: no placeholders or deferred implementation steps remain.
- Type consistency: `prdDocumentId`, `sourcePrd`, `analysis`, `skillRun`, and `imagePreview` are consistent across backend, frontend, and tests.
