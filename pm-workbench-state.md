# PM Workbench State

## Metadata

- Project: PM Workbench Web System
- Owner: edy
- Created: 2026-06-22
- Updated: 2026-06-25
- Mode: Run
- Current Stage: 9 Validation / Acceptance
- Status: PRD generation workflow panel removed, button workflow preserved

## Completed Stages

- [x] 0 Intake
- [x] 1 Research
- [x] 2 Product Definition
- [x] 3 PRD
- [x] 4 Information Architecture
- [x] 5 UI Specification
- [x] 6 Figma / Visual Design
- [x] 7 Design Review
- [x] 8 Development Plan
- [x] 9 Validation / Acceptance
- [ ] 10 Delivery / Replay Capture

## Current Inputs

- Raw request: Create a PM workbench Web system that accepts requirements via one sentence, documents, PDFs, images, and similar sources, then outputs editable requirement documents and UI design. User approved starting code with Vue frontend, backend data storage, and frontend-backend data interaction.
- Existing docs:
  - `docs/00-intake.md`
  - `docs/01-product-definition.md`
  - `docs/02-prd-lite.md`
  - `docs/03-information-architecture.md`
  - `docs/04-ui-spec.md`
  - `docs/05-module-function-design.md`
  - `docs/06-development-plan.md`
  - `docs/07-validation.md`
  - `docs/08-iteration-roadmap.md`
- Existing designs:
  - `artifacts/pm-workbench-ui-concept.svg`
  - `artifacts/pm-workbench-module-designs.svg`
- Existing codebase:
  - `src/App.vue`
  - `src/main.js`
  - `src/styles.css`
  - `server/index.js`
  - `server/domain.js`
  - `server/store.js`
  - `vite.config.js`
  - `package.json`
- Constraints:
  - User approved code after UI design output.
  - Requirements document must support multiple edits and supplements.
  - UI should be a professional product workbench, not a landing page.

## Artifacts

- Intake: `docs/00-intake.md`
- Research: Included as product/design assumptions in `docs/01-product-definition.md`
- Product definition: `docs/01-product-definition.md`
- PRD: `docs/02-prd-lite.md`
- Information architecture: `docs/03-information-architecture.md`
- UI specification: `docs/04-ui-spec.md`
- Figma / visual design: `artifacts/pm-workbench-ui-concept.svg`
- Module-level visual design: `artifacts/pm-workbench-module-designs.svg`
- Design review: User approved proceeding to implementation after UI design output.
- Development plan: `docs/06-development-plan.md`
- Validation: `docs/07-validation.md`
- Iteration roadmap: `docs/08-iteration-roadmap.md`
- Delivery:

## Assumptions

- Confirmed:
  - UI approval was required before code and has been given.
  - Web system is the target.
  - Multi-modal input and multi-round PRD revision are core.
  - Frontend uses Vue.
  - Backend stores data and exposes API interaction.
- Unconfirmed:
  - Whether Figma integration is required in the first implementation.
  - Whether documents should be exported as PDF, DOCX, Markdown, or all three.
  - Whether user accounts/team collaboration are required in MVP.

## Gate Status

- Current gate: Stage 9 Validation / Acceptance
- Missing items:
  - User acceptance after reviewing the running test environment.
- Approved to advance: Yes

## Allowed Next Skills

- `verification-before-completion`
- `record-replay`
- `requesting-code-review`

## Decisions

- Output UI design image first.
- Keep PRD and UI specification in editable Markdown files.
- Use a dense, professional Web app workbench layout.
- Add module-level functional design before coding.
- Ensure functions match product manager habits: source traceability, PRD chapters, version diffs, pending confirmations, acceptance criteria, and gate checks.
- Use Vue for the frontend and Node local JSON storage for the backend.
- Bind the test server to `127.0.0.1:4173`.
- Use stable production asset filenames and `Cache-Control: no-store` to avoid stale blank-page loads.
- Keep functionality unchanged while restyling the UI toward an Apple.com-inspired light, spacious, glass-navigation visual language.
- Implement V0.1 as a local-first, single-user usable alpha before adding collaboration, account system, Figma write-back, or high-fidelity AI design generation.
- 2026-06-23: User approved implementing the full usable closed loop across V0.2-V0.4 scope without adding account collaboration or real OCR/model queues.
- New requirement supplements must create a Pending change proposal first; PRD changes are applied only after user confirmation.
- UI design output is implemented as editable UI specification, page map, modules, states, and review checklist rather than high-fidelity Figma output.
- Delivery package exports PRD, UI specification, change history, acceptance checklist, and engineering tasks as Markdown.
- 2026-06-24: Complete PRD generation now produces user stories, functional requirements, business rules, edge cases, source traceability, and acceptance matrix.
- 2026-06-24: UI design output now includes visual wireframes with editable modules, including move and remove operations.
- 2026-06-24: Overview hero now communicates the product positioning and vision, with the redundant right-side CTA removed from the hero block.
- 2026-06-25: Complete PRD output now renders as a readable full document with metadata, table of contents, continuous sections, complete bullet lists, and acceptance matrix instead of summary cards.
- 2026-06-25: Complete PRD generation now records the responsible skills: `pm-workbench` as the primary orchestrator and `writing-plans` as the selected PRD skill, then outputs that record in both the UI and Markdown.
- 2026-06-25: Removed the PRD page draft chapter sidebar/editor block from the UI because the page now centers on the generated full PRD document output.
- 2026-06-25: Removed the Demand Intake page AI parsing summary side panel because it had no direct interaction role; the requirement input panel now occupies the full row.
- 2026-06-25: Removed the Demand Intake bottom source submission/history strip from the UI while preserving the text input and document/PDF/image upload entry.
- 2026-06-25: Merged the former Demand Intake view into the PRD Document page and removed the separate `需求输入` navigation entry.
- 2026-06-25: Removed the large PRD document hero/meta block and changed `生成完整 PRD` into a centered large action button.
- 2026-06-25: Removed the PRD document title summary block and Skill generation record card from the page while preserving the centered generate action and readable PRD body.
- 2026-06-25: Removed the PRD page bottom review row containing change proposal review, revision history, and change impact modules.
- 2026-06-25: Added a PRD page `当前项目` selector before requirement intake so requirement entry and complete PRD generation are clearly bound to the selected project.
- 2026-06-25: Replaced the PRD page native project select with a custom Apple-style project picker listbox while preserving selected-project PRD binding.
- 2026-06-25: Changed the `生成完整 PRD` button from a direct generation action into a gated workflow that records `pm-workbench`, `writing-plans`, and `record-replay` execution.
- 2026-06-25: Removed the visible `PRD 生成工作流` panel from the PRD page while keeping the button-triggered workflow and workflow records in the data model.

## Deviations

- Research was compressed into product/design assumptions because the user requested immediate UI design output before code.
- First implementation uses local JSON storage instead of a database service to keep the test environment self-contained.

## Latest Validation

- 2026-06-22: Restyled the UI to an Apple-inspired visual direction without changing the Vue module structure or backend API.
- 2026-06-22: `pnpm build` passed after the redesign.
- 2026-06-22: In-app browser verification confirmed Vue mount, PRD navigation, requirement intake persistence, no desktop horizontal overflow, and no console errors.
- 2026-06-22: User identified the current system as prototype-only. Added a versioned roadmap to move from prototype to a usable closed-loop PM workbench.
- 2026-06-22: Implemented V0.1 usable alpha with project creation/selection, project-scoped source intake, deterministic requirement parsing, PRD version persistence, and Markdown export.
- 2026-06-22: `pnpm test` passed with 6/6 tests and `pnpm build` passed.
- 2026-06-22: API smoke test created a project, added a requirement source, saved PRD `v0.2`, and confirmed Markdown export sections.
- 2026-06-22: Browser acceptance created `V0.1 浏览器最终验收 1782127366642`, added a requirement source, saved PRD `v0.2`, confirmed Markdown export, no console errors, and no desktop horizontal overflow.
- 2026-06-22: Fixed project creation form hit target after discovering the button was overlapped by the next dashboard section.
- 2026-06-23: Added TDD coverage for change proposal Apply/Reject, PRD rollback, UI specification generation, and delivery package export.
- 2026-06-23: Node test runner passed 11/11 tests and Vite build passed.
- 2026-06-23: API validation created `闭环验收 1782193000780`, applied a change proposal, generated a 5-page UI spec, and exported a delivery package containing UI design notes and engineering tasks.
- 2026-06-23: Browser validation confirmed proposal review, version diff/rollback UI, UI spec page map, delivery package export controls, no console errors, and no desktop horizontal overflow.
- 2026-06-24: Added TDD coverage for full PRD document generation and UI wireframe module editing.
- 2026-06-24: Node test runner passed 13/13 tests and Vite build passed.
- 2026-06-24: Browser validation confirmed complete PRD artifact, user stories, clean generated copy without placeholder text, wireframe boards/modules, no console errors, and no desktop/mobile horizontal overflow.
- 2026-06-24: Removed the overview product workflow timeline because it had no direct interaction or workflow-control role; validation confirmed the actionable overview modules remain visible.
- 2026-06-25: Node test runner passed 19/19 tests and Vite build passed after replacing PRD summary cards with the full readable PRD document view.
- 2026-06-25: Browser validation confirmed PRD Document shows a full document shell with 11 readable sections, table of contents, user stories, business rules, edge cases, acceptance matrix, no old card grid, and no desktop/mobile horizontal overflow.
- 2026-06-25: Node test runner passed 19/19 tests and Vite build passed after adding skill-run records to PRD generation.
- 2026-06-25: Browser/API validation confirmed generated PRD output shows `pm-workbench -> writing-plans`, Stage 3 PRD, Gate Passed, skill outputs, Markdown Skill record, and no horizontal overflow.
- 2026-06-25: Node test runner passed 20/20 tests and Vite build passed after removing the PRD draft chapter editor UI.
- 2026-06-25: Browser validation confirmed the PRD page no longer renders `.chapter-list` or `.editor-panel`, while the full PRD document remains visible with no horizontal overflow.
- 2026-06-25: Node test runner passed 21/21 tests and Vite build passed after removing the Demand Intake AI parsing summary panel.
- 2026-06-25: Browser validation confirmed Demand Intake no longer renders `.parse-panel`, `.insight-list`, `.question-list`, `AI 解析`, `结构化需求摘要`, or `待确认问题`; the input panel remains visible at full row width with no horizontal overflow.
- 2026-06-25: Node test runner passed 22/22 tests and Vite build passed after removing the Demand Intake bottom source submission/history strip.
- 2026-06-25: Browser validation confirmed Demand Intake no longer renders `.input-row`, `.source-grid`, source-type select, `加入需求源并解析`, or `可信度`; the textarea and upload drop remain visible with no horizontal overflow.
- 2026-06-25: Node test runner passed 23/23 tests and Vite build passed after merging Demand Intake into PRD Document navigation.
- 2026-06-25: Browser validation confirmed navigation no longer shows `需求输入`; clicking `PRD 文档` shows the requirement input/upload panel above the PRD document panel with no horizontal overflow.
- 2026-06-25: Node test runner passed 24/24 tests and Vite build passed after removing the PRD document hero/meta block.
- 2026-06-25: Browser validation confirmed PRD Document no longer renders `.prd-document-hero`, `.prd-document-heading`, or `.prd-document-meta`; `生成完整 PRD` is centered at 58px height with no horizontal overflow.
- 2026-06-25: Node test runner passed 25/25 tests and Vite build passed after removing the PRD document title summary block and Skill generation record card from the page.
- 2026-06-25: Browser validation confirmed PRD Document no longer renders the title summary block or `.skill-run-card`; `生成完整 PRD`, the PRD directory, and document body remain visible with no horizontal overflow.
- 2026-06-25: Node test runner passed 25/25 tests and Vite build passed after removing the PRD bottom review row.
- 2026-06-25: Browser validation confirmed PRD Document no longer renders `.prd-bottom-row`, `.version-panel`, `.revision-panel`, `.impact-panel`, `补充需求评审`, `修订记录`, or `变更影响`; the input area, generate button, PRD directory, and document body remain visible with no horizontal overflow.
- 2026-06-25: Node test runner passed 27/27 tests and Vite build passed after adding the PRD project selector and selected-project PRD generation coverage.
- 2026-06-25: Browser validation confirmed PRD Document renders the `当前项目` selector before intake, shows selected project version and source count, keeps `生成完整 PRD` available for selected projects, and maintains no horizontal overflow.
- 2026-06-25: Node test runner passed 27/27 tests and Vite build passed after replacing the native PRD project select with a custom project picker.
- 2026-06-25: Browser validation confirmed the custom project picker opens an Apple-style listbox, highlights the active project, switches the selected project, updates version/source count, leaves no native select, and has no console errors or horizontal overflow.
- 2026-06-25: Node test runner passed 29/29 tests and Vite build passed after implementing the PRD generation button workflow.
- 2026-06-25: Browser validation confirmed clicking `生成完整 PRD` displays `PRD 生成工作流` as Passed, all 6 workflow steps render as passed, `pm-workbench`, `writing-plans`, and `record-replay` appear in the Skill call chain, the complete PRD body and acceptance matrix remain visible, and no console errors or horizontal overflow were detected.
- 2026-06-25: Node test runner passed 29/29 tests and Vite build passed after removing the visible PRD workflow panel.
- 2026-06-25: Browser validation confirmed the PRD page no longer renders `.prd-workflow-panel` or `.workflow-skill-list`; the `生成完整 PRD` button, PRD body, and acceptance matrix remain visible with no console errors or horizontal overflow.

## Next Action

- User reviews the upgraded PRD document and UI wireframe flows at `http://127.0.0.1:4173/`.
