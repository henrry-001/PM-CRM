# V0.1 Usable Alpha Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first usable single-user PM Workbench loop: create/select a project, add real requirement sources, parse them into structured requirements, edit/save PRD versions, and export Markdown.

**Architecture:** Keep the current Vue + Node app, but replace the single demo workspace with a project-centered data store. Backend domain functions live in `server/domain.js`, persistence in `server/store.js`, HTTP routing in `server/index.js`, and the Vue app consumes stable API responses.

**Tech Stack:** Vue 3, Vite, Node.js native HTTP server, JSON file storage, Node built-in test runner.

## Global Constraints

- Preserve the current Apple-inspired visual direction.
- Keep the app single-user and local-first for V0.1.
- Do not add accounts, real-time collaboration, Figma write-back, or high-fidelity UI generation in V0.1.
- Every PRD save must create a version record.
- New requirement sources must be preserved and must contribute to structured requirement insights.
- Export must produce standalone Markdown that can be shared outside the app.

---

### Task 1: Backend domain model and tests

**Files:**
- Create: `server/domain.js`
- Create: `server/domain.test.js`
- Modify: `package.json`

**Interfaces:**
- Produces: `createInitialState()`, `createProject(state, input)`, `addRequirementSource(state, projectId, input)`, `savePrd(state, projectId, chapters)`, `exportProjectMarkdown(state, projectId)`, `getProjectView(state, projectId)`.
- Consumes: no previous task.

- [ ] Add a `test` script using Node's built-in test runner.
- [ ] Write failing tests for project creation, requirement parsing, PRD versioning, and Markdown export.
- [ ] Run `pnpm test` and confirm the tests fail because `server/domain.js` does not exist.
- [ ] Implement `server/domain.js` with deterministic local logic.
- [ ] Run `pnpm test` and confirm all tests pass.

### Task 2: Persistence and API routing

**Files:**
- Create: `server/store.js`
- Modify: `server/index.js`
- Test: `server/domain.test.js`

**Interfaces:**
- Consumes: domain functions from Task 1.
- Produces API endpoints:
  - `GET /api/workspace`
  - `POST /api/projects`
  - `POST /api/projects/:projectId/sources`
  - `PUT /api/projects/:projectId/prd`
  - `GET /api/projects/:projectId/export.md`

- [ ] Add tests for API-compatible state transitions through domain functions.
- [ ] Implement JSON persistence helpers.
- [ ] Replace demo-only API handlers with project-aware handlers.
- [ ] Preserve backwards compatibility for the current frontend shape while adding project lists and active project metadata.
- [ ] Run `pnpm test`.

### Task 3: Vue V0.1 closed-loop UI

**Files:**
- Modify: `src/App.vue`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: Task 2 API endpoints.
- Produces: project list, project create form, active project source intake, PRD editor, version list, Markdown export action.

- [ ] Add project selector and new project input to overview.
- [ ] Update source intake to call project-scoped source API.
- [ ] Update PRD save to call project-scoped PRD API.
- [ ] Add export Markdown action in the asset center and topbar.
- [ ] Keep existing views and visual style.
- [ ] Run `pnpm build`.

### Task 4: Verification and state update

**Files:**
- Modify: `docs/07-validation.md`
- Modify: `pm-workbench-state.md`

**Interfaces:**
- Consumes: working V0.1 app.
- Produces: evidence-backed validation record and updated PM Workbench state.

- [ ] Run `pnpm test`.
- [ ] Run `pnpm build`.
- [ ] Start or reuse the local server.
- [ ] Verify API with `curl`.
- [ ] Verify browser flow: create project, add source, save PRD, export Markdown.
- [ ] Update validation and state docs.
