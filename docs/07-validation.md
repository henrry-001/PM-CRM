# Validation

## Fresh Checks

- 2026-06-25 PRD workflow panel removal validation: Node test runner passed, 29/29 tests.
- 2026-06-25 frontend build after PRD workflow panel removal: Vite build passed.
- PRD document cleanup validation: removed the visible `PRD 生成工作流` panel from the page while keeping the button-triggered workflow, PRD正文, and skill record generation intact.
- Browser validation: PRD Document no longer rendered `.prd-workflow-panel` or `.workflow-skill-list`; the `生成完整 PRD` button, PRD body, and acceptance matrix remained visible with no console errors or horizontal overflow.
- 2026-06-25 PRD generation workflow validation: Node test runner passed, 29/29 tests.
- 2026-06-25 frontend build after PRD workflow implementation: Vite build passed.
- Button workflow validation: `生成完整 PRD` now executes a gated PRD generation workflow with project validation, source aggregation, `writing-plans` PRD document generation, PRD Gate check, version/artifact save, and `record-replay` workflow capture.
- Browser validation: clicking `生成完整 PRD` displayed `PRD 生成工作流` as `Passed`, showed all 6 steps as passed, listed `pm-workbench`, `writing-plans`, and `record-replay`, retained the complete PRD body and acceptance matrix, and produced no console errors or horizontal overflow.
- 2026-06-25 PRD project picker UI validation: Node test runner passed, 27/27 tests.
- 2026-06-25 frontend build after PRD project picker refinement: Vite build passed.
- PRD project picker validation: replaced the native project select with a custom Apple-style project picker trigger and listbox, while preserving selected-project binding for requirement intake and complete PRD generation.
- Browser validation: PRD Document opened the custom project picker with 9 projects, highlighted the active project, switching projects updated the project name, version, and source count, no native select remained, and no console errors or horizontal overflow were detected.
- 2026-06-25 PRD project association validation: Node test runner passed, 27/27 tests.
- 2026-06-25 frontend build after PRD project selector addition: Vite build passed.
- Project association validation: added a `当前项目` selector at the top of the PRD page, before requirement intake, so requirement input and complete PRD generation are explicitly bound to the selected project.
- Backend isolation validation: two-project test confirmed a generated full PRD is created under the selected project only and does not appear in another project's PRD document or artifacts.
- Browser validation: PRD Document rendered the project selector, selected project name, version, source count, input panel, generate button, PRD directory, and document body with no horizontal overflow.
- 2026-06-25 PRD bottom review module cleanup validation: Node test runner passed, 25/25 tests.
- 2026-06-25 frontend build after PRD bottom module cleanup: Vite build passed.
- PRD page visual cleanup validation: removed the full bottom review row containing `补充需求评审`, `修订记录`, and `变更影响` while preserving requirement input, full PRD generation, PRD directory, and readable document body.
- Browser validation: PRD Document no longer rendered `.prd-bottom-row`, `.version-panel`, `.revision-panel`, `.impact-panel`, `补充需求评审`, `修订记录`, or `变更影响`; the PRD input, `生成完整 PRD`, directory, and document body remained visible with no horizontal overflow.
- 2026-06-25 PRD summary/skill record cleanup validation: Node test runner passed, 25/25 tests.
- 2026-06-25 frontend build after PRD summary/skill cleanup: Vite build passed.
- PRD page visual cleanup validation: removed the PRD title summary block and the Skill generation record card while preserving the centered `生成完整 PRD` action, document directory, and readable PRD body.
- Browser validation: PRD Document no longer rendered the title summary block or `.skill-run-card`; `生成完整 PRD`, PRD directory, and document body remained visible with no horizontal overflow.
- 2026-06-25 PRD hero cleanup validation: Node test runner passed, 24/24 tests.
- 2026-06-25 frontend build after PRD hero cleanup: Vite build passed.
- PRD page visual cleanup validation: removed the large PRD document hero/meta block and moved `生成完整 PRD` into a centered standalone action area with a larger button.
- Browser validation: PRD Document no longer rendered `.prd-document-hero`, `.prd-document-heading`, or `.prd-document-meta`; the `生成完整 PRD` button rendered at 58px height, centered in the PRD panel, with no horizontal overflow.
- 2026-06-25 PRD/navigation merge validation: Node test runner passed, 23/23 tests.
- 2026-06-25 frontend build after PRD/navigation merge: Vite build passed.
- Navigation cleanup validation: merged the former `需求输入` navigation item into `PRD 文档`, leaving one PRD document entry in the main navigation.
- Browser validation: clicking `PRD 文档` showed the requirement input/upload panel above the full PRD document area; the separate `需求输入` nav item was absent and no horizontal overflow was detected.
- 2026-06-25 intake bottom strip removal validation: Node test runner passed, 22/22 tests.
- 2026-06-25 frontend build after intake bottom strip cleanup: Vite build passed.
- Intake page bottom cleanup validation: removed the bottom source type selector, submit button, and existing source history cards while preserving the text requirement area and document/PDF/image upload entry.
- Browser validation: Demand Intake no longer rendered `.input-row`, `.source-grid`, the source-type select, `加入需求源并解析`, or `可信度`; the textarea and upload drop remained visible with no horizontal overflow.
- 2026-06-25 intake summary panel removal validation: Node test runner passed, 21/21 tests.
- 2026-06-25 frontend build after intake cleanup: Vite build passed.
- Intake page cleanup validation: removed the non-actionable AI parsing summary side panel, including insight cards and pending-question list; the requirement input panel now spans the full work grid row.
- Browser validation: Demand Intake showed the input title and full-width panel, did not render `.parse-panel`, `.insight-list`, `.question-list`, `AI 解析`, `结构化需求摘要`, or `待确认问题`, and no horizontal overflow was detected.
- 2026-06-25 PRD editor removal validation: Node test runner passed, 20/20 tests.
- 2026-06-25 frontend build after PRD editor removal: Vite build passed.
- PRD page cleanup validation: removed the draft chapter sidebar and PRD document editor block; the generated full PRD document, skill record, acceptance matrix, proposal review, revision history, and impact modules remain available.
- Browser validation: PRD page no longer rendered `.chapter-list` or `.editor-panel`; full PRD document remained visible and no horizontal overflow was detected.
- 2026-06-25 full PRD reading view validation: Node test runner passed, 19/19 tests.
- 2026-06-25 frontend build: Vite build passed.
- Full PRD UI validation: replaced the summary-card PRD area with a readable full document shell, including document metadata, table of contents, continuous PRD sections, complete bullet lists, and the acceptance matrix.
- Browser validation: PRD Document showed 11 readable sections with user stories, business rules, edge cases, source traceability, and acceptance matrix; the old PRD card grid was absent and desktop/mobile horizontal overflow was not detected.
- 2026-06-25 PRD skill-generation validation: Node test runner passed, 19/19 tests.
- Skill output validation: generated PRD documents now include `pm-workbench` as the primary orchestrator, `writing-plans` as the selected PRD skill, Stage 3 PRD, Gate Passed, outputs, and the same Skill record in exported Markdown.
- Browser/API validation: PRD Document visibly showed `pm-workbench -> writing-plans`, and `/api/workspace` returned the same skill-run metadata without horizontal overflow.
- 2026-06-24 PRD/UI completion validation: Node test runner passed, 13/13 tests.
- 2026-06-24 frontend build: Vite build passed.
- Full PRD generation validation: generated user stories, business rules, edge cases, source traceability, and at least three acceptance-matrix rows from a confirmed requirement.
- UI wireframe validation: generated page-level wireframes with topbar/main/side-panel regions, canvas/form modules, and move/remove module editing operations.
- Final browser validation: PRD view showed the complete PRD artifact with user stories and no placeholder copy; UI Design view showed wireframe boards and modules; no console errors or desktop/mobile horizontal overflow were detected.
- Overview cleanup validation: removed the non-actionable product workflow timeline; browser verification confirmed project switching, task list, and artifacts remain visible with no console errors or horizontal overflow.
- Hero positioning validation: replaced the overview hero next-action copy with product positioning and vision text, removed the redundant right-side CTA, and browser verification confirmed the updated hero renders without layout issues.
- 2026-06-23 closed-loop validation: Node test runner passed, 11/11 tests.
- 2026-06-23 frontend build: Vite build passed.
- `GET /`: returned `200 OK`, `Cache-Control: no-store`, and stable assets `/assets/app.js` plus `/assets/index.css`.
- `GET /assets/app.js`: returned `200 OK`.
- `GET /api/workspace`: returned workspace and PRD JSON.
- Browser verification through the in-app browser: Vue mounted successfully and no console errors were captured.
- Requirement intake flow: added a new one-sentence requirement through the UI and confirmed it persisted in the source list.
- Apple-style redesign verification: Vue mounted successfully, navigation to PRD worked, requirement intake still persisted data, no horizontal overflow was detected at the tested desktop viewport, and no console errors were captured.
- V0.1 API verification: created a project, added a requirement source, saved a PRD version, and confirmed Markdown export contains project, PRD, sources, and acceptance sections.
- V0.1 browser verification: created `V0.1 浏览器最终验收 1782127366642`, added a one-sentence requirement source, saved PRD `v0.2`, confirmed no console errors and no desktop horizontal overflow.
- Markdown export verification for the browser-created project: export contained the active project name, `## PRD`, `## 需求来源`, `## 验收清单`, and the browser-entered requirement text.
- Closed-loop API verification: created `闭环验收 1782193000780`, added a requirement source, applied the Pending proposal, generated UI spec with 5 pages, and confirmed delivery package Markdown includes UI design notes, engineering tasks, and project name.
- Closed-loop browser verification: PRD page shows proposal review, Apply/Applied state, version diff, and rollback; UI Design page shows page map and UI spec generation; Asset Center shows delivery package export. No console errors or desktop horizontal overflow were detected.

## Closed-Loop Workbench Notes

- New requirement sources now create change proposals before PRD content changes.
- Applying a proposal appends the suggested changes to the correct PRD chapters and records a version diff.
- Rejecting a proposal leaves the PRD unchanged.
- Saved versions include PRD snapshots and can be rolled back by creating a new version.
- Full PRD generation creates a reviewable document with user stories, functional requirements, business rules, edge cases, source traceability, and acceptance matrix.
- UI spec generation creates page map, visual wireframes, editable modules, states, components, and review checklist from the PRD.
- Delivery package export combines the full PRD document, UI specification, change history, acceptance checklist, and engineering tasks.

## Fixes From Empty Page Report

- Rebuilt the latest Vue app after adding the upload intake UI.
- Changed production asset filenames to stable names to reduce stale-hash cache issues.
- Disabled local static response caching with `Cache-Control: no-store`.
- Changed missing static assets to return `404` instead of falling back to `index.html`.
- Added visible loading fallback in `index.html`.
- Added runtime error rendering in `src/main.js` so a future mount failure shows an error instead of a blank page.

## Apple-Style Redesign Notes

- Kept all existing modules, API calls, and data flow unchanged.
- Replaced the dark sidebar with a light Apple-style glass top navigation.
- Changed the main project header into a large product-style hero block.
- Reworked cards, panels, inputs, tables, mock browser, and buttons with Apple-inspired light surfaces, large radius, restrained blue CTAs, and generous spacing.

## V0.1 Usable Alpha Notes

- Added project-centered storage with project list, active project, sources, parsed requirements, PRDs, versions, artifacts, and tasks.
- Added project-scoped APIs for project creation, requirement source parsing, PRD saving, and Markdown export.
- Added a Vue project selector and project creation form.
- Added deterministic local parsing so a new requirement source updates insights, open questions, PRD draft content, and gate status.
- Fixed the project creation form hit target: the button was visually overlapped by the next dashboard section at the tested viewport, so clicks landed on the stage timeline instead of the button.
