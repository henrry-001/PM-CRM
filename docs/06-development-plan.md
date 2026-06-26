# Development Plan

## Stack

- Frontend: Vue 3 + Vite single page application.
- Backend: Node.js native HTTP server.
- Storage: local JSON file at `data/workspace.json`.

## Implemented Modules

- Workspace overview with project switching, task list, artifacts, and gate status.
- Requirement intake with text input, source type selection, and file metadata intake for documents, PDFs, and images.
- PRD editor with chapter navigation and version save API.
- Change proposal review for PRD supplements: new sources create Pending proposals, and users can Apply or Reject before PRD content changes.
- PRD version snapshots with diff summaries and rollback to a previous saved version.
- Full PRD generator that expands confirmed requirements into user stories, functional requirements, business rules, edge cases, source traceability, and an acceptance matrix.
- UI specification generator that creates page map, visual wireframes, editable modules, states, component inventory, and review checklist from the confirmed PRD.
- Artifact center with PRD Markdown export and delivery-package Markdown export.
- Template and gate settings views.

## API Surface

- `GET /api/workspace`
- `POST /api/projects`
- `POST /api/projects/:projectId/sources`
- `POST /api/projects/:projectId/proposals`
- `POST /api/projects/:projectId/proposals/:proposalId/apply`
- `POST /api/projects/:projectId/proposals/:proposalId/reject`
- `PUT /api/projects/:projectId/prd`
- `POST /api/projects/:projectId/prd/rollback`
- `POST /api/projects/:projectId/prd-document`
- `POST /api/projects/:projectId/ui-spec`
- `POST /api/projects/:projectId/wireframes/:pageId/modules/:moduleId/move`
- `POST /api/projects/:projectId/wireframes/:pageId/modules/:moduleId/remove`
- `GET /api/projects/:projectId/export.md`
- `GET /api/projects/:projectId/delivery.md`
- `POST /api/sources`
- `PUT /api/prd`
- `POST /api/proposals`
- `POST /api/design`

## Local Run

Build first, then start the Node server:

```bash
pnpm build
node server/index.js
```

The test environment runs at `http://127.0.0.1:4173/`.
