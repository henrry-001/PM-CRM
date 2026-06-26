# Render Deployment

## Target

- Domain: `spiritmatee.com`
- Platform: Render Web Service Free
- Runtime: Node.js
- App entry: `server/index.js`
- Static output: `dist/`
- Data file: `data/workspace.json`

## Why Render Web Service

This project serves a Vue build and a Node API from the same process. It also writes workspace data to `data/workspace.json`, so a plain static host is not enough.

The current deployment target is Render's free Web Service plan. This is suitable for public preview and domain testing, but runtime data is not durable. Workspace changes can be lost after service restarts, redeploys, or free-plan sleep/wake cycles.

## Render Setup

1. Push this project to a GitHub repository.
2. In Render, create a new Blueprint from that repository.
3. Select the root `render.yaml`.
4. Confirm the service named `pm-workbench-web-system`.
5. Use the free plan. The checked-in Blueprint uses `free`.
6. Wait for the first deploy to finish.
7. Open the generated `https://<service>.onrender.com` URL and confirm the page loads.

## DNS Setup In Alibaba Cloud

In Alibaba Cloud DNS for `spiritmatee.com`, keep the current nameservers:

- `dns23.hichina.com`
- `dns24.hichina.com`

Add or update these records:

| Host | Type | Value |
| --- | --- | --- |
| `@` | `A` | `216.24.57.1` |
| `www` | `CNAME` | Render-generated host, for example `<service>.onrender.com` |

Remove or pause conflicting `A`, `AAAA`, or `CNAME` records for `@` and `www`.

## Validation

After DNS verification in Render:

1. Open `https://spiritmatee.com/`.
2. Confirm the app shell loads.
3. Create or select a project.
4. Add a requirement source.
5. Generate a full PRD.
6. Refresh the page and verify the current session still renders. Do not treat free-plan data as persistent after restarts.

## Notes

- Render injects `PORT` automatically. The app reads `process.env.PORT`.
- `HOST=0.0.0.0` is required so Render can route traffic into the service.
- The service keeps the Render subdomain enabled for fallback access.
- Upgrade to a paid Render plan with Persistent Disk, or move `data/workspace.json` to a database, before treating this as a durable production system.
