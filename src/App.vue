<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand-block">
        <div class="brand-mark">PM</div>
        <div>
          <h1>PM Workbench</h1>
          <p>需求到 UI 的产品工作台</p>
        </div>
      </div>

      <nav class="nav-list">
        <button
          v-for="item in navItems"
          :key="item.id"
          :class="['nav-item', { active: activeView === item.id }]"
          type="button"
          @click="activeView = item.id"
        >
          <span>{{ item.icon }}</span>
          {{ item.label }}
        </button>
      </nav>

    </aside>

    <main class="main">
      <section v-if="activeView === 'overview'" class="overview-grid">
        <div class="hero-panel">
          <div>
            <h3 class="hero-title-gradient">让产品经理从需求输入到 PRD、UI 设计和交付包评审形成闭环</h3>
            <p>
              把零散需求沉淀为可追溯、可迭代、可交付的产品资产。
            </p>
          </div>
        </div>

        <div class="metric-card" v-for="metric in metrics" :key="metric.label">
          <p>{{ metric.label }}</p>
          <strong>{{ metric.value }}</strong>
          <span>{{ metric.note }}</span>
        </div>

        <div class="panel project-panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">项目库</p>
              <h3>创建和切换项目</h3>
            </div>
          </div>
          <form class="project-create" @submit.prevent="createNewProject">
            <input
              ref="projectNameInput"
              v-model="newProject.name"
              placeholder="新项目名称"
              @input="newProject.name = $event.target.value"
            />
            <input
              ref="projectDescriptionInput"
              v-model="newProject.description"
              placeholder="项目说明，可选"
              @input="newProject.description = $event.target.value"
            />
            <button class="primary-button" type="button" @click="createNewProject">新建项目</button>
          </form>
          <div class="project-list">
            <button
              v-for="project in projects"
              :key="project.id"
              :class="['project-item', { active: project.id === activeProjectId }]"
              type="button"
              @click="selectProject(project.id)"
            >
              <strong>{{ project.name }}</strong>
              <span>{{ project.status }} · {{ project.version }}</span>
            </button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">待处理</p>
              <h3>产品经理待办</h3>
            </div>
          </div>
          <ul class="task-list">
            <li v-for="task in workspace.tasks" :key="task.id">
              <span :class="['dot', task.level]"></span>
              <div>
                <strong>{{ task.title }}</strong>
                <small>{{ task.detail }}</small>
              </div>
            </li>
          </ul>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">最近产物</p>
              <h3>交付物</h3>
            </div>
          </div>
          <div class="artifact-list">
            <article v-for="artifact in workspace.artifacts" :key="artifact.id">
              <span>{{ artifact.type }}</span>
              <strong>{{ artifact.name }}</strong>
              <small>{{ artifact.status }}</small>
            </article>
          </div>
        </div>
      </section>

      <section v-if="activeView === 'prd'" class="prd-layout">
        <div class="panel prd-project-context">
          <div>
            <p class="eyebrow">当前项目</p>
            <h3>{{ activeProjectSummary.name }}</h3>
            <span>{{ activeProjectId ? 'PRD 将生成到该项目下' : '请先在工作台总览创建项目' }}</span>
          </div>
          <div class="project-picker">
            <button
              class="project-picker-trigger"
              type="button"
              :disabled="!projects.length"
              :aria-expanded="isProjectPickerOpen"
              aria-haspopup="listbox"
              @click="toggleProjectPicker"
            >
              <span>{{ activeProjectSummary.name }}</span>
              <strong>{{ activeProjectSummary.version }}</strong>
            </button>
            <div v-if="isProjectPickerOpen" class="project-picker-menu" role="listbox" aria-label="选择 PRD 关联项目">
              <button
                v-for="project in projects"
                :key="project.id"
                :class="['project-picker-option', { active: project.id === activeProjectId }]"
                type="button"
                role="option"
                :aria-selected="project.id === activeProjectId"
                @click="chooseProject(project.id)"
              >
                <span>{{ project.name }}</span>
                <strong>{{ project.version }}</strong>
              </button>
            </div>
          </div>
          <div class="project-context-meta">
            <article>
              <span>版本</span>
              <strong>{{ activeProjectSummary.version }}</strong>
            </article>
            <article>
              <span>需求源</span>
              <strong>{{ activeProjectSummary.sourceCount }}</strong>
            </article>
          </div>
        </div>

        <div class="panel intake-panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">多模态需求输入</p>
              <h3>新建或补充需求</h3>
            </div>
          </div>
          <textarea v-model="newSource.content" placeholder="输入一句话、粘贴访谈记录，或描述上传文档/PDF/图片中的需求..."></textarea>
          <label class="upload-drop">
            <input
              ref="fileInput"
              type="file"
              accept=".txt,.md,.doc,.docx,.pdf,image/*"
              @change="handleFileSelect"
            />
            <span>上传文档 / PDF / 图片</span>
            <strong>{{ selectedFileLabel }}</strong>
          </label>
        </div>

        <div class="panel prd-document-panel">
          <div class="prd-generate-action">
            <button class="primary-button prd-generate-button" type="button" :disabled="!activeProjectId" @click="generateFullPrd">生成完整 PRD</button>
            <p class="prd-generation-hint">{{ lastPrdGeneration || '点击后开始生成并显示结果' }}</p>
          </div>

          <div v-if="workspace.prdDocument.sections.length" class="prd-document-shell">
            <nav class="prd-document-toc" aria-label="PRD 目录">
              <a v-for="section in workspace.prdDocument.sections" :key="section.id" :href="`#prd-${section.id}`">
                {{ section.title }}
              </a>
            </nav>

            <article class="prd-document-body">
              <section
                v-for="section in workspace.prdDocument.sections"
                :key="section.id"
                :id="`prd-${section.id}`"
                class="prd-document-section"
              >
                <p class="section-label">{{ section.id }}</p>
                <h4>{{ section.title }}</h4>
                <p class="section-copy">{{ section.content }}</p>
                <ul v-if="section.items.length">
                  <li v-for="item in section.items" :key="item">{{ item }}</li>
                </ul>
              </section>

              <section v-if="workspace.prdDocument.acceptanceMatrix.length" class="prd-document-section prd-document-acceptance">
                <p class="section-label">acceptance matrix</p>
                <h4>验收矩阵</h4>
                <div class="acceptance-table">
                  <div class="acceptance-row head">
                    <span>编号</span>
                    <span>场景</span>
                    <span>验收结果</span>
                    <span>优先级</span>
                  </div>
                  <div v-for="row in workspace.prdDocument.acceptanceMatrix" :key="row.id" class="acceptance-row">
                    <strong>{{ row.id }}</strong>
                    <span>{{ row.scenario }}</span>
                    <span>{{ row.then }}</span>
                    <span>{{ row.priority }}</span>
                  </div>
                </div>
              </section>
            </article>
          </div>
          <article v-else class="empty-note">
            当前只有章节草稿。生成后会形成用户故事、业务规则、异常场景、来源追溯和验收矩阵。
          </article>
        </div>

      </section>

      <section v-if="activeView === 'design'" class="design-grid">
        <div class="panel canvas-panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">UI 规格生成</p>
              <h3>页面地图与低保真方案</h3>
            </div>
          </div>
          <div class="design-prd-toolbar">
            <label class="design-prd-selector">
              <select
                v-model="selectedPrdDocumentId"
                aria-label="选择用于生成 UI 的 PRD 文档"
                :disabled="!activeProjectId"
              >
                <option
                  v-for="option in prdDocumentOptions"
                  :key="option.id"
                  :value="option.id"
                  :disabled="option.disabled"
                >
                  {{ option.label }}
                </option>
              </select>
              <span class="design-prd-chevron">⌄</span>
            </label>
            <button class="primary-button" type="button" :disabled="!activeProjectId" @click="generateDesign">生成 UI</button>
          </div>
          <div v-if="workspace.uiSpec.sourcePrd" class="ui-generation-context">
            <article>
              <span>PRD 来源</span>
              <strong>{{ workspace.uiSpec.sourcePrd.title }}</strong>
              <small>{{ workspace.uiSpec.sourcePrd.type === 'complete' ? '完整 PRD' : '草稿 PRD' }} · {{ workspace.uiSpec.sourcePrd.version }}</small>
            </article>
            <article v-if="workspace.uiSpec.skillRun.skills.length" class="ui-skill-chain">
              <span>Skill 调用链</span>
              <div>
                <strong v-for="skill in workspace.uiSpec.skillRun.skills" :key="skill.skill">{{ skill.skill }}</strong>
              </div>
            </article>
          </div>
          <div v-if="workspace.uiSpec.analysis.prompt" class="ui-prompt-preview">
            {{ workspace.uiSpec.analysis.prompt }}
          </div>
          <div v-if="workspace.uiSpec.imagePreview.frames.length" class="simulated-image-preview">
            <article
              v-for="frame in workspace.uiSpec.imagePreview.frames"
              :key="frame.id"
              class="simulated-preview-frame"
              :style="{ '--frame-accent': frame.accent }"
            >
              <header>
                <span>{{ frame.layout }}</span>
                <strong>{{ frame.title }}</strong>
              </header>
              <div class="simulated-preview-screen">
                <div class="simulated-preview-nav"></div>
                <div class="simulated-preview-main">
                  <span v-for="module in frame.modules" :key="module">{{ module }}</span>
                </div>
              </div>
            </article>
          </div>
          <div v-if="workspace.uiSpec.pages.length" class="wireframe-stack">
            <article v-for="page in workspace.uiSpec.pages" :key="page.id || page.name" class="wireframe-page">
              <div class="wireframe-page-header">
                <div>
                  <span>{{ page.name }}</span>
                  <strong>{{ page.goal }}</strong>
                </div>
                <small>状态：{{ page.states.join('、') }}</small>
              </div>

              <div class="wireframe-board" :style="wireframeBoardStyle(page)">
                <div
                  v-for="module in wireframeModules(page)"
                  :key="module.id"
                  :class="['wireframe-module', module.type]"
                  :style="wireframeModuleStyle(module)"
                >
                  <div>
                    <span>{{ moduleTypeLabel(module.type) }}</span>
                    <strong>{{ module.label }}</strong>
                    <small>{{ module.description }}</small>
                  </div>
                  <div class="wireframe-actions">
                    <button type="button" title="上移模块" @click="moveModule(page.id || page.name, module.id, -1)">↑</button>
                    <button type="button" title="下移模块" @click="moveModule(page.id || page.name, module.id, 1)">↓</button>
                    <button type="button" title="删除模块" @click="removeModule(page.id || page.name, module.id)">×</button>
                  </div>
                </div>
              </div>
            </article>
          </div>
          <div v-else class="mock-browser">
            <div class="mock-top"></div>
            <div class="mock-body">
              <div class="mock-nav"></div>
              <div class="mock-main">
                <div class="mock-card large"></div>
                <div class="mock-row">
                  <div class="mock-card"></div>
                  <div class="mock-card"></div>
                  <div class="mock-card"></div>
                </div>
                <div class="mock-editor"></div>
              </div>
              <div class="mock-side"></div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">组件清单</p>
              <h3>设计系统候选</h3>
            </div>
          </div>
          <div class="component-list">
            <article v-for="component in designComponents" :key="component">
              {{ component }}
            </article>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">Gate 检查</p>
              <h3>进入实现前</h3>
            </div>
          </div>
          <ul class="check-list">
            <li v-for="check in designChecklist" :key="check.label || check">
              <template v-if="typeof check === 'string'">
                <span class="check pending">!</span>
                {{ check }}
              </template>
              <template v-else>
              <span :class="['check', check.done ? 'done' : 'pending']">{{ check.done ? '✓' : '!' }}</span>
              {{ check.label }}
              </template>
            </li>
          </ul>
        </div>
      </section>

      <section v-if="activeView === 'assets'" class="asset-grid">
        <div class="panel wide">
          <div class="panel-header">
            <div>
              <p class="eyebrow">产物中心</p>
              <h3>文档、设计、来源与导出</h3>
            </div>
          </div>
          <div class="asset-table">
            <div class="asset-row head">
              <span>类型</span>
              <span>名称</span>
              <span>阶段</span>
              <span>状态</span>
            </div>
            <div v-for="artifact in workspace.artifacts" :key="artifact.id" class="asset-row">
              <span>{{ artifact.type }}</span>
              <strong>{{ artifact.name }}</strong>
              <span>{{ artifact.stage }}</span>
              <span>{{ artifact.status }}</span>
            </div>
          </div>
          <div class="editor-actions">
            <button class="primary-button" type="button" @click="exportMarkdown">导出当前项目 Markdown</button>
            <button class="ghost-button" type="button" @click="exportDelivery">导出交付包 Markdown</button>
          </div>
        </div>

        <div class="panel wide">
          <div class="panel-header">
            <div>
              <p class="eyebrow">交付包状态</p>
              <h3>{{ workspace.delivery.ready ? '可交付' : '待补齐' }}</h3>
            </div>
            <span class="status-pill">{{ workspace.delivery.formats.join(' / ') }}</span>
          </div>
          <p class="delivery-summary">{{ workspace.delivery.summary }}</p>
          <div class="delivery-grid">
            <article>
              <span>PRD</span>
              <strong>{{ prdDraft.chapters.length }} 个章节</strong>
            </article>
            <article>
              <span>UI 规格</span>
              <strong>{{ workspace.uiSpec.pages.length }} 个页面</strong>
            </article>
            <article>
              <span>变更提案</span>
              <strong>{{ workspace.changeProposals.length }} 条记录</strong>
            </article>
          </div>
        </div>
      </section>

      <section v-if="activeView === 'settings'" class="settings-grid">
        <div class="panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">模板</p>
              <h3>PRD 模板</h3>
            </div>
          </div>
          <div class="template-grid">
            <article v-for="template in workspace.templates" :key="template.name">
              <strong>{{ template.name }}</strong>
              <span>{{ template.desc }}</span>
            </article>
          </div>
        </div>
        <div class="panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">流程配置</p>
              <h3>Gate 规则</h3>
            </div>
          </div>
          <label v-for="rule in workspace.rules" :key="rule">
            <input type="checkbox" checked />
            {{ rule }}
          </label>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';

const navItems = [
  { id: 'overview', label: '工作台总览', icon: '◼' },
  { id: 'prd', label: 'PRD 文档', icon: '¶' },
  { id: 'design', label: 'UI 设计', icon: '◎' },
  { id: 'assets', label: '产物中心', icon: '▣' },
  { id: 'settings', label: '模板设置', icon: '⚙' }
];

const activeView = ref('overview');
const fileInput = ref(null);
const projectNameInput = ref(null);
const projectDescriptionInput = ref(null);
const activeProjectId = ref('');
const isProjectPickerOpen = ref(false);
const projects = ref([]);
const workspace = reactive(createEmptyWorkspace());
const lastPrdGeneration = ref('');
const prdDraft = reactive({ chapters: [] });
const newSource = reactive({ type: '一句话', content: '', fileName: '', fileSize: 0 });
const newProject = reactive({ name: '', description: '' });
const selectedPrdDocumentId = ref('');

const selectedFileLabel = computed(() => newSource.fileName ? `${newSource.fileName} · ${formatFileSize(newSource.fileSize)}` : '选择文件后自动识别来源类型');

const metrics = computed(() => [
  { label: '需求来源', value: workspace.sources.length, note: '文本 / 文档 / PDF / 图片' },
  { label: 'PRD 版本', value: workspace.versions.length, note: '支持多轮补充' },
  { label: '待确认项', value: workspace.changeProposals.filter((proposal) => proposal.status === 'Pending').length, note: '提案先确认再入正文' },
  { label: '产物', value: workspace.artifacts.length, note: '文档与设计统一归档' }
]);

const designComponents = computed(() => workspace.uiSpec.components.length ? workspace.uiSpec.components : workspace.components);
const designChecklist = computed(() => workspace.uiSpec.reviewChecklist.length ? workspace.uiSpec.reviewChecklist : workspace.gate.checks);
const prdDocumentOptions = computed(() => [
  {
    id: 'complete-prd',
    label: workspace.prdDocument.sections.length ? `${workspace.prdDocument.title} ${workspace.prdDocument.version}` : '完整 PRD 暂未生成',
    disabled: !workspace.prdDocument.sections.length
  },
  {
    id: 'draft-prd',
    label: `${activeProjectSummary.value.name} PRD 草稿`,
    disabled: !activeProjectId.value
  }
]);
const activeProjectSummary = computed(() => {
  const activeProject = projects.value.find((project) => project.id === activeProjectId.value) || workspace.project;
  return {
    name: activeProject?.name || '未选择项目',
    version: activeProject?.version || '-',
    sourceCount: workspace.sources.length
  };
});

onMounted(refreshWorkspace);

async function refreshWorkspace() {
  const query = activeProjectId.value ? `?projectId=${encodeURIComponent(activeProjectId.value)}` : '';
  const response = await fetch(`/api/workspace${query}`);
  const data = await response.json();
  applyWorkspaceData(data);
}

async function createNewProject(event) {
  const form = event?.currentTarget?.closest?.('form') || projectNameInput.value?.closest?.('form');
  const nameField = form?.querySelector('input[placeholder="新项目名称"]') || projectNameInput.value;
  const descriptionField = form?.querySelector('input[placeholder="项目说明，可选"]') || projectDescriptionInput.value;
  const name = nameField?.value?.trim() || newProject.name.trim();
  const description = descriptionField?.value?.trim() || newProject.description.trim();
  if (!name) return;
  const response = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description })
  });
  const data = await response.json();
  applyWorkspaceData(data);
  newProject.name = '';
  newProject.description = '';
  if (projectNameInput.value) projectNameInput.value.value = '';
  if (projectDescriptionInput.value) projectDescriptionInput.value.value = '';
  activeView.value = 'prd';
}

async function selectProject(projectId) {
  if (!projectId) return;
  activeProjectId.value = projectId;
  await refreshWorkspace();
}

function toggleProjectPicker() {
  if (!projects.value.length) return;
  isProjectPickerOpen.value = !isProjectPickerOpen.value;
}

async function chooseProject(projectId) {
  isProjectPickerOpen.value = false;
  await selectProject(projectId);
}

async function addRequirementSource() {
  if (!activeProjectId.value || !newSource.content.trim()) return;
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newSource)
  });
  const data = await response.json();
  applyWorkspaceData(data);
  newSource.content = '';
  newSource.fileName = '';
  newSource.fileSize = 0;
  if (fileInput.value) fileInput.value.value = '';
  activeView.value = 'prd';
}

async function applyProposal(proposalId) {
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/proposals/${encodeURIComponent(proposalId)}/apply`, {
    method: 'POST'
  });
  const data = await response.json();
  applyWorkspaceData(data);
}

async function rejectProposal(proposalId) {
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/proposals/${encodeURIComponent(proposalId)}/reject`, {
    method: 'POST'
  });
  const data = await response.json();
  applyWorkspaceData(data);
}

async function rollbackVersion(versionName) {
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/prd/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ versionName })
  });
  const data = await response.json();
  applyWorkspaceData(data);
}

async function generateFullPrd() {
  if (!activeProjectId.value) return;
  lastPrdGeneration.value = '正在生成…';
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/prd-document`, {
    method: 'POST'
  });
  const data = await response.json();
  applyWorkspaceData(data);
  lastPrdGeneration.value = workspace.prdDocument.updatedAt ? `已生成 · ${workspace.prdDocument.updatedAt}` : '已生成';
  activeView.value = 'prd';
}

async function generateDesign() {
  if (!activeProjectId.value) return;
  syncSelectedPrdDocument();
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/ui-spec`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prdDocumentId: selectedPrdDocumentId.value })
  });
  const data = await response.json();
  applyWorkspaceData(data);
  activeView.value = 'design';
}

async function moveModule(pageId, moduleId, direction) {
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/wireframes/${encodeURIComponent(pageId)}/modules/${encodeURIComponent(moduleId)}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction })
  });
  const data = await response.json();
  applyWorkspaceData(data);
}

async function removeModule(pageId, moduleId) {
  const response = await fetch(`/api/projects/${encodeURIComponent(activeProjectId.value)}/wireframes/${encodeURIComponent(pageId)}/modules/${encodeURIComponent(moduleId)}/remove`, {
    method: 'POST'
  });
  const data = await response.json();
  applyWorkspaceData(data);
}

function exportMarkdown() {
  if (!activeProjectId.value) return;
  window.location.href = `/api/projects/${encodeURIComponent(activeProjectId.value)}/export.md`;
}

function exportDelivery() {
  if (!activeProjectId.value) return;
  window.location.href = `/api/projects/${encodeURIComponent(activeProjectId.value)}/delivery.md`;
}

function applyWorkspaceData(data) {
  projects.value = data.projects || [];
  activeProjectId.value = data.activeProjectId || data.workspace?.project?.id || projects.value[0]?.id || '';
  Object.assign(workspace, normalizeWorkspace(data.workspace));
  if (data.workspace?.prdDocument?.updatedAt) {
    lastPrdGeneration.value = `已生成 · ${data.workspace.prdDocument.updatedAt}`;
  }
  prdDraft.chapters.splice(0, prdDraft.chapters.length, ...(data.prd?.chapters || []));
  syncSelectedPrdDocument();
}

function normalizeWorkspace(input = {}) {
  const defaults = createEmptyWorkspace();
  const defaultPrdDocument = createEmptyWorkspace().prdDocument;
  const defaultPrdWorkflow = createEmptyPrdWorkflow();
  const inputWorkflow = input.prdWorkflow || input.prdDocument?.workflow || {};
  const prdWorkflow = {
    ...defaultPrdWorkflow,
    ...inputWorkflow,
    inputSummary: {
      ...defaultPrdWorkflow.inputSummary,
      ...(inputWorkflow.inputSummary || {})
    },
    steps: inputWorkflow.steps || defaultPrdWorkflow.steps,
    skillCalls: inputWorkflow.skillCalls || defaultPrdWorkflow.skillCalls,
    gate: {
      ...defaultPrdWorkflow.gate,
      ...(inputWorkflow.gate || {})
    },
    outputs: inputWorkflow.outputs || defaultPrdWorkflow.outputs
  };
  const prdDocument = {
    ...defaultPrdDocument,
    ...(input.prdDocument || {}),
    workflow: prdWorkflow,
    skillRun: {
      ...defaultPrdDocument.skillRun,
      ...(input.prdDocument?.skillRun || {}),
      supportingSkills: input.prdDocument?.skillRun?.supportingSkills || defaultPrdDocument.skillRun.supportingSkills,
      outputs: input.prdDocument?.skillRun?.outputs || defaultPrdDocument.skillRun.outputs,
      gate: {
        ...defaultPrdDocument.skillRun.gate,
        ...(input.prdDocument?.skillRun?.gate || {})
      }
    }
  };
  const uiSpec = {
    ...defaults.uiSpec,
    ...(input.uiSpec || {}),
    sourcePrd: input.uiSpec?.sourcePrd || defaults.uiSpec.sourcePrd,
    analysis: {
      ...defaults.uiSpec.analysis,
      ...(input.uiSpec?.analysis || {})
    },
    skillRun: {
      ...defaults.uiSpec.skillRun,
      ...(input.uiSpec?.skillRun || {}),
      inputSummary: {
        ...defaults.uiSpec.skillRun.inputSummary,
        ...(input.uiSpec?.skillRun?.inputSummary || {})
      },
      skills: input.uiSpec?.skillRun?.skills || defaults.uiSpec.skillRun.skills
    },
    imagePreview: {
      ...defaults.uiSpec.imagePreview,
      ...(input.uiSpec?.imagePreview || {}),
      frames: input.uiSpec?.imagePreview?.frames || defaults.uiSpec.imagePreview.frames
    }
  };

  return {
    ...defaults,
    ...input,
    prdDocument,
    prdWorkflow,
    uiSpec
  };
}

function syncSelectedPrdDocument() {
  const hasCompletePrd = Boolean(workspace.prdDocument.sections.length);
  const validIds = prdDocumentOptions.value.filter((option) => !option.disabled).map((option) => option.id);
  if (selectedPrdDocumentId.value && validIds.includes(selectedPrdDocumentId.value)) return;
  selectedPrdDocumentId.value = hasCompletePrd ? 'complete-prd' : validIds[0] || '';
}

async function handleFileSelect(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  newSource.fileName = file.name;
  newSource.fileSize = file.size;
  newSource.type = inferSourceType(file);

  if (isTextLikeFile(file) && file.size < 250000) {
    newSource.content = await file.text();
    return;
  }

  newSource.content = `附件需求：${file.name}，文件类型 ${file.type || '未知'}，大小 ${formatFileSize(file.size)}。请结合该附件提取产品目标、用户场景、功能范围、验收标准和 UI 设计约束。`;
}

function inferSourceType(file) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'PDF';
  if (file.type.startsWith('image/')) return '图片';
  if (/\.(doc|docx|md|txt)$/i.test(file.name)) return '文档';
  return '文档';
}

function isTextLikeFile(file) {
  return file.type.startsWith('text/') || /\.(md|txt)$/i.test(file.name);
}

function formatFileSize(size) {
  if (!size) return '0 KB';
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function wireframeModules(page) {
  if (page.wireframe?.modules?.length) return page.wireframe.modules;
  return (page.modules || []).map((label, index) => ({
    id: `${page.name}-${index}`,
    type: 'card',
    label,
    description: '模块说明待生成。',
    x: 24 + (index % 2) * 360,
    y: 112 + Math.floor(index / 2) * 116,
    w: 332,
    h: 92
  }));
}

function wireframeBoardStyle(page) {
  const modules = wireframeModules(page);
  const maxY = Math.max(520, ...modules.map((module) => Number(module.y || 0) + Number(module.h || 96) + 28));
  return { '--wireframe-height': `${maxY}px` };
}

function wireframeModuleStyle(module) {
  return {
    left: `${((Number(module.x || 0) / 1140) * 100).toFixed(3)}%`,
    top: `${Number(module.y || 0)}px`,
    width: `${((Number(module.w || 280) / 1140) * 100).toFixed(3)}%`,
    minHeight: `${Number(module.h || 88)}px`
  };
}

function moduleTypeLabel(type) {
  const labels = {
    nav: '导航',
    canvas: '画布',
    form: '表单',
    editor: '编辑器',
    table: '表格',
    list: '列表',
    action: '操作',
    card: '卡片'
  };
  return labels[type] || '模块';
}

function createEmptyPrdWorkflow() {
  return {
    id: '',
    name: 'PRD 生成工作流',
    trigger: '生成完整 PRD',
    stage: 'Stage 3 PRD',
    status: 'Pending',
    inputSummary: {
      projectId: '',
      projectName: '',
      sourceCount: 0,
      parsedRequirementCount: 0
    },
    steps: [
      { order: 1, label: '项目校验', skill: 'pm-workbench', status: 'Pending', detail: '等待选择项目并触发生成。', outputs: [] },
      { order: 2, label: '汇总需求来源', skill: 'pm-workbench', status: 'Pending', detail: '等待汇总多来源需求。', outputs: [] },
      { order: 3, label: '生成完整 PRD 正文', skill: 'writing-plans', status: 'Pending', detail: '等待调用 PRD 文档生成 skill。', outputs: [] },
      { order: 4, label: 'PRD Gate 检查', skill: 'pm-workbench', status: 'Pending', detail: '等待执行 PRD Gate。', outputs: [] },
      { order: 5, label: '记录可复用流程', skill: 'record-replay', status: 'Pending', detail: '等待记录执行链路。', outputs: [] }
    ],
    skillCalls: [
      { skill: 'pm-workbench', role: '主控编排', status: 'Pending' },
      { skill: 'writing-plans', role: 'PRD 文档生成', status: 'Pending' },
      { skill: 'record-replay', role: '流程记录', status: 'Pending' }
    ],
    gate: { status: 'Pending', criteria: [] },
    outputs: []
  };
}

function createEmptyWorkspace() {
  return {
    project: { name: '', version: '' },
    nextAction: '',
    stages: [],
    sources: [],
    insights: [],
    questions: [],
    changeProposals: [],
    prdDocument: {
      title: '',
      version: '',
      status: '',
      updatedAt: '',
      sections: [],
      acceptanceMatrix: [],
      sourceIds: [],
      skillRun: {
        primarySkill: '',
        selectedPrdSkill: '',
        stage: '',
        supportingSkills: [],
        outputs: [],
        gate: { status: '' }
      },
      workflow: createEmptyPrdWorkflow(),
      markdown: ''
    },
    prdWorkflow: createEmptyPrdWorkflow(),
    uiSpec: {
      sourcePrd: null,
      analysis: {
        roles: [],
        pages: [],
        modules: [],
        acceptanceHighlights: [],
        prompt: '',
        direction: '',
        components: []
      },
      skillRun: {
        id: '',
        status: '',
        completedAt: '',
        inputSummary: {},
        skills: []
      },
      imagePreview: {
        kind: '',
        title: '',
        viewport: '',
        style: '',
        prompt: '',
        frames: []
      },
      pages: [],
      components: [],
      states: [],
      reviewChecklist: []
    },
    delivery: {
      ready: false,
      formats: [],
      summary: ''
    },
    versions: [],
    artifacts: [],
    tasks: [],
    components: [],
    templates: [],
    rules: [],
    changeImpact: { title: '', detail: '' },
    gate: { status: '', summary: '', checks: [] }
  };
}
</script>
