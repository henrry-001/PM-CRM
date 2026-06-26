# PM Workbench Iteration Roadmap

## 1. Current Reality

当前版本是视觉原型加少量本地 API 验证，还不能作为真实产品经理工作台使用。主要缺口：

- 输入源只是演示级：一句话可录入，文件只保留元数据，没有稳定的文档/PDF/图片内容抽取。
- AI 流程没有产品化：没有任务队列、提示词模板、模型返回结构校验、失败重试和人工确认节点。
- PRD 编辑只是文本编辑：缺少章节级状态、变更提案、差异对比、应用/拒绝、历史版本回滚。
- UI 设计只是静态预览：没有从 PRD 生成页面地图、组件清单、交互状态、设计规范和可导出的 UI 方案。
- 数据模型过轻：当前本地 JSON 适合原型，不适合多项目、多版本、多来源追踪。
- 缺少交付闭环：不能把 PRD、UI、验收标准、研发任务和变更记录打包输出。

## 2. Product Closed Loop

系统要快速可用，必须先闭合一条最短但完整的产品工作链路：

```text
创建项目
→ 录入需求来源（一句话 / 文档 / PDF / 图片说明）
→ 解析为结构化需求
→ 生成待确认问题
→ 生成功能范围和 PRD 初稿
→ 人工编辑补充
→ 生成变更提案和版本记录
→ 生成页面地图、UI 规格和设计草图
→ 导出 PRD / UI 说明 / 验收清单
→ 新需求回流到同一项目继续迭代
```

闭环原则：

- 每个输出都必须追溯到输入来源。
- 每次补充都不能直接覆盖正文，必须先形成变更提案。
- 每个功能必须有验收标准。
- 每个 Gate 需要显示通过、阻塞、缺失项。
- AI 只负责生成候选内容，最终状态由用户确认。

## 3. Version Plan

### V0.1 - Usable Alpha: Single-user PRD closed loop

Goal: 让单个产品经理能从原始需求生成可编辑、可导出的 PRD。

Core deliverables:

- Project workspace:
  - 新建项目、项目列表、项目详情。
  - 项目状态：Draft、Reviewing、Ready for UI、Archived。
- Requirement source library:
  - 支持一句话、粘贴文本、上传 `.txt` / `.md` / `.pdf`。
  - 图片先支持上传、预览和人工描述，不强依赖 OCR。
  - 每个来源保留类型、文件名、内容摘要、可信度、关联章节。
- Requirement parser:
  - 输出结构化 JSON：背景、目标用户、业务目标、功能点、约束、待确认问题。
  - 没有模型 Key 时使用规则解析兜底；有模型 Key 时使用 AI 解析。
- PRD editor:
  - 固定章节：背景、目标用户、范围、功能需求、非目标、验收标准、开放问题。
  - 支持章节级保存。
  - 支持版本记录。
- Export:
  - 导出 Markdown。
  - 复制 PRD 全文。

Acceptance criteria:

- 用户能创建一个项目。
- 用户能输入一句话需求并生成 PRD 草稿。
- 用户能上传 PDF 或 Markdown 并生成摘要。
- 用户能编辑 PRD 并保存新版本。
- 用户能导出 Markdown。
- 刷新页面后项目、来源、PRD、版本仍存在。

Recommended timeline: 2-4 天。

### V0.2 - Change-safe PRD: Multi-round revision closed loop

Goal: 让 PRD 能承受多轮补充，而不是每次重新生成。

Core deliverables:

- Change proposal engine:
  - 新增需求不直接写入 PRD。
  - 生成变更提案：影响章节、建议新增内容、可能冲突、需要确认的问题。
  - 支持 Apply / Reject。
- Diff and versioning:
  - 展示当前版本与上一版本差异。
  - 支持回滚到历史版本。
- Requirement traceability:
  - PRD 每个关键段落关联来源 ID。
  - 来源列表显示已使用、未使用、冲突、待确认。
- Gate checker:
  - PRD Gate：功能是否有验收标准、开放问题是否处理、范围是否明确。
  - UI Gate：页面地图是否完整、关键状态是否覆盖。

Acceptance criteria:

- 用户新增补充需求后，系统先显示变更提案。
- 用户 Apply 后生成新 PRD 版本。
- 用户 Reject 后 PRD 不被污染。
- 用户可以查看某段 PRD 来自哪些输入源。
- Gate 能列出缺失项，不只是显示状态文字。

Recommended timeline: 3-5 天。

### V0.3 - UI Spec and Wireframe: From PRD to design package

Goal: 从确认后的 PRD 生成可评审的 UI 设计说明和低保真页面方案。

Core deliverables:

- Page map generator:
  - 从 PRD 生成页面列表、模块结构、用户路径。
  - 标记 MVP 页面和后续页面。
- UI specification generator:
  - 生成页面目标、核心组件、状态、空态、错误态、权限/角色差异。
  - 输出设计约束：设备、风格、布局、组件规范。
- Wireframe canvas:
  - 每个页面生成低保真布局，不追求最终视觉。
  - 支持用户手动调整模块顺序、删除模块、补充模块说明。
- Design review checklist:
  - 信息层级、完整性、状态覆盖、可实现性评分。

Acceptance criteria:

- 用户能从 PRD 生成页面地图。
- 用户能看到每个页面的模块和状态。
- 用户能编辑 UI 规格并保存版本。
- 用户能导出 UI 说明 Markdown。
- UI Gate 能指出未覆盖的关键状态。

Recommended timeline: 4-6 天。

### V0.4 - Delivery Package: Product-to-dev handoff

Goal: 让产物能交给设计或研发继续执行。

Core deliverables:

- Delivery center:
  - 汇总 PRD、UI 规格、页面地图、验收清单、开放问题、变更历史。
- Export formats:
  - Markdown package。
  - PDF package。
  - JSON package for downstream automation。
- Task handoff:
  - 从功能需求生成研发任务列表。
  - 每个任务包含背景、需求、验收标准、依赖、风险。
- Review mode:
  - 只读预览。
  - 标记待确认问题。

Acceptance criteria:

- 用户能一键生成交付包。
- 交付包包含 PRD、UI 说明、验收标准和任务列表。
- 导出的内容不依赖前端页面才能理解。
- 新增需求后交付包能重新生成并保留历史。

Recommended timeline: 3-5 天。

### V0.5 - Real file and model robustness

Goal: 提升真实输入环境下的稳定性。

Core deliverables:

- File processing:
  - PDF 文本提取。
  - DOCX 文本提取。
  - 图片 OCR 或视觉模型解析。
  - 大文件分段解析。
- AI job system:
  - 任务状态：Queued、Running、Succeeded、Failed。
  - 失败重试。
  - 模型返回 JSON schema 校验。
  - Token 和费用估算。
- Prompt template management:
  - 需求解析模板。
  - PRD 生成模板。
  - UI 规格模板。
  - 评审模板。

Acceptance criteria:

- 用户上传 PDF/DOCX 后能看到提取文本和摘要。
- 图片能生成可编辑的文字描述。
- AI 失败时用户看到原因和重试入口。
- 模型输出不合法时不会污染 PRD。

Recommended timeline: 5-8 天。

### V1.0 - Team-ready PM Workbench

Goal: 从单机工具升级为团队可试用的产品系统。

Core deliverables:

- Accounts and roles:
  - Owner、Editor、Reviewer。
  - 项目级权限。
- Collaboration:
  - 评论、确认项负责人、状态流转。
  - 审批记录。
- Project templates:
  - ToB 后台、移动 App、AI 产品、数据产品。
- Search and knowledge reuse:
  - 搜索历史项目、PRD、需求来源。
  - 复用旧项目模板和章节。
- Audit trail:
  - 谁在什么时间改了什么。

Acceptance criteria:

- 团队成员可以协作评审同一项目。
- 关键确认项有负责人和状态。
- 管理者能查看交付包和变更历史。
- 权限不足的用户不能修改项目。

Recommended timeline: 2-4 周。

## 4. Data Model Needed For V0.1-V0.3

最小数据模型：

- `Project`
  - `id`
  - `name`
  - `status`
  - `createdAt`
  - `updatedAt`
- `RequirementSource`
  - `id`
  - `projectId`
  - `type`
  - `fileName`
  - `rawText`
  - `summary`
  - `confidence`
  - `status`
- `ParsedRequirement`
  - `id`
  - `projectId`
  - `sourceIds`
  - `businessGoal`
  - `users`
  - `features`
  - `constraints`
  - `questions`
- `PrdDocument`
  - `id`
  - `projectId`
  - `version`
  - `chapters`
  - `status`
- `ChangeProposal`
  - `id`
  - `projectId`
  - `sourceIds`
  - `affectedChapters`
  - `suggestedPatch`
  - `risks`
  - `status`
- `UiSpec`
  - `id`
  - `projectId`
  - `version`
  - `pageMap`
  - `components`
  - `states`
  - `reviewScore`
- `DeliveryPackage`
  - `id`
  - `projectId`
  - `prdVersion`
  - `uiSpecVersion`
  - `exportPaths`

## 5. Recommended Build Order

优先级不是按页面，而是按闭环：

1. Replace JSON prototype with structured storage.
2. Add project CRUD and source library.
3. Add parser adapter with mock fallback and AI provider interface.
4. Add PRD document model and chapter editor.
5. Add versioning and Markdown export.
6. Add change proposal Apply / Reject.
7. Add traceability from PRD content to sources.
8. Add UI spec generation.
9. Add delivery package export.
10. Add robust file extraction and model job queue.

## 6. Quick Application Strategy

为了最快投入真实使用，先选择“单用户、本地优先、人工确认”的路线：

- 不先做账号体系。
- 不先做实时协作。
- 不先做复杂 Figma 写入。
- 不先做漂亮高保真 UI 生成。
- 先确保 PRD 能从真实输入生成、编辑、补充、导出。

这条路线最快让产品经理在真实项目中使用，同时不牺牲后续扩展能力。

## 7. Next Implementation Milestone

建议下一步直接做 V0.1。

V0.1 的完成定义：

- 一个真实项目能从输入需求到导出 PRD 完成闭环。
- 数据能刷新后保留。
- 文档/PDF 至少能进入解析流程并形成摘要。
- PRD 能多次保存版本。
- 导出内容可以直接发给业务或研发评审。

V0.1 不解决：

- 团队权限。
- 实时协作。
- 高保真设计稿。
- 完整 OCR。
- 自动生成研发代码。
