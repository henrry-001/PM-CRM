# UI Design PRD Picker And Simulated Image Generation Design

## Goal

Add a PRD document selector to the UI Design page. When the user clicks generate, the system reads the selected PRD, parses its content into UI design intent, records the simulated skill call chain, and produces a local visual preview without calling a paid image generation API.

## Scope

- Add a capsule-style PRD document selector at the top of the UI Design page.
- Let the selector use the current project's complete PRD document when available.
- Fall back to the current PRD draft when no complete PRD document exists.
- Replace the generic "from PRD generate UI spec" action with a selected-PRD-driven generation action.
- Keep the implementation free-tier friendly: no external AI image API, no API key, no async queue.
- Store generated design output in the existing `uiSpecs` collection.

## Non-Goals

- No real image generation API integration in this iteration.
- No persistent binary image uploads.
- No account or team permission model.
- No cross-project PRD selection.

## User Experience

The UI Design page starts with a compact selector that visually matches the provided capsule dropdown reference. The default option is the current project's generated complete PRD. If the complete PRD has not been generated, the selector shows the draft PRD option.

The primary action is `生成 UI 设计`. It is disabled until there is an active project and a selected PRD option. After generation, the page shows:

- The selected PRD document title and version.
- A skill chain showing `pm-workbench`, `ui-design-agent`, and `imagegen-frontend-web`.
- A UI design prompt generated from the PRD.
- A visual direction summary.
- The existing page map and wireframe boards.
- A simulated generated image preview rendered with local SVG/CSS data.

## Backend Design

Add a selected-PRD-aware UI generation function:

- It accepts `projectId` and `prdDocumentId`.
- It resolves the PRD source:
  - `prdDocumentId === "complete-prd"` uses the latest complete PRD document.
  - `prdDocumentId === "draft-prd"` uses the current PRD draft chapters.
- It parses the selected PRD source into:
  - primary user roles
  - page goals
  - module candidates
  - acceptance highlights
  - visual prompt text
- It creates a UI spec object that extends the current shape with:
  - `sourcePrd`
  - `analysis`
  - `skillRun`
  - `imagePreview`

The `imagePreview` is not a binary image. It is structured data that the frontend renders as a deterministic preview card.

## Frontend Design

Add state for `selectedPrdDocumentId`. Build selector options from `workspace.prdDocument` and `prdDraft`.

UI behavior:

- When project data loads, default to `complete-prd` if `workspace.prdDocument.sections.length > 0`.
- Otherwise default to `draft-prd` if `prdDraft.chapters.length > 0`.
- The generate action posts to `/api/projects/:projectId/ui-spec` with `{ prdDocumentId }`.
- The design page displays the new metadata when present.

## API Contract

`POST /api/projects/:projectId/ui-spec`

Request:

```json
{
  "prdDocumentId": "complete-prd"
}
```

Response: existing project view shape, with enriched `workspace.uiSpec`.

## Testing

Add backend tests for:

- UI generation from a complete PRD records `sourcePrd`.
- UI generation records the simulated skill chain.
- UI generation produces `imagePreview` and a prompt from PRD content.
- UI generation falls back to draft PRD when no complete PRD exists.

Add structure tests for:

- The design page has a PRD selector.
- The generate action sends `selectedPrdDocumentId`.
- The design page displays skill chain and simulated image preview.

## Acceptance Criteria

- A user can choose a PRD option on the UI Design page.
- Clicking generate uses the selected PRD, not just the current project implicitly.
- The generated UI spec visibly records the selected PRD source.
- The generated UI spec visibly records the simulated skill chain.
- A simulated generated image preview appears without external API calls.
- Existing tests and production build pass.
