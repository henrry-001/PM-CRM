import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  addRequirementSource,
  applyChangeProposal,
  createProject,
  exportDeliveryPackage,
  exportProjectMarkdown,
  generateChangeProposal,
  generateFullPrdDocument,
  generateUiSpec,
  getProjectView,
  getWorkspaceView,
  moveWireframeModule,
  rejectChangeProposal,
  removeWireframeModule,
  rollbackPrdVersion,
  savePrd
} from './domain.js';
import { createJsonStore } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const dataFile = path.join(dataDir, 'workspace.json');
const publicDir = path.join(rootDir, 'dist');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const store = createJsonStore({ dataDir, dataFile });

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

await store.ensure();

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    await serveStatic(url.pathname, res);
  } catch (error) {
    console.error(error);
    sendJson(res, 500, { error: error.message || 'Internal server error' });
  }
});

server.listen(port, host, () => {
  console.log(`PM Workbench test server: http://${host}:${port}`);
});

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/workspace') {
    const state = await store.read();
    const projectId = url.searchParams.get('projectId') || state.activeProjectId;
    sendJson(res, 200, getWorkspaceView(state, projectId));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/projects') {
    const body = await readBody(req);
    const state = await store.read();
    const project = createProject(state, body);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, project.id));
    return;
  }

  const sourceMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/sources$/);
  if (req.method === 'POST' && sourceMatch) {
    const body = await readBody(req);
    const state = await store.read();
    addRequirementSource(state, sourceMatch[1], body);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, sourceMatch[1]));
    return;
  }

  const prdMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/prd$/);
  if (req.method === 'PUT' && prdMatch) {
    const body = await readBody(req);
    const state = await store.read();
    savePrd(state, prdMatch[1], body.chapters, body.summary || '保存 PRD 修订');
    await store.write(state);
    sendJson(res, 200, getProjectView(state, prdMatch[1]));
    return;
  }

  const rollbackMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/prd\/rollback$/);
  if (req.method === 'POST' && rollbackMatch) {
    const body = await readBody(req);
    const state = await store.read();
    rollbackPrdVersion(state, rollbackMatch[1], body.versionName);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, rollbackMatch[1]));
    return;
  }

  const fullPrdMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/prd-document$/);
  if (req.method === 'POST' && fullPrdMatch) {
    const state = await store.read();
    generateFullPrdDocument(state, fullPrdMatch[1]);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, fullPrdMatch[1]));
    return;
  }

  const exportMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/export\.md$/);
  if (req.method === 'GET' && exportMatch) {
    const state = await store.read();
    const markdown = exportProjectMarkdown(state, exportMatch[1]);
    res.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="prd-export.md"',
      'Cache-Control': 'no-store'
    });
    res.end(markdown);
    return;
  }

  const deliveryMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/delivery\.md$/);
  if (req.method === 'GET' && deliveryMatch) {
    const state = await store.read();
    const markdown = exportDeliveryPackage(state, deliveryMatch[1]);
    await store.write(state);
    res.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="pm-delivery-package.md"',
      'Cache-Control': 'no-store'
    });
    res.end(markdown);
    return;
  }

  const proposalMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/proposals$/);
  if (req.method === 'POST' && proposalMatch) {
    const body = await readBody(req);
    const state = await store.read();
    const proposal = generateChangeProposal(state, proposalMatch[1], body.sourceId);
    await store.write(state);
    sendJson(res, 200, { proposal, ...getProjectView(state, proposalMatch[1]) });
    return;
  }

  const proposalActionMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/proposals\/([^/]+)\/(apply|reject)$/);
  if (req.method === 'POST' && proposalActionMatch) {
    const state = await store.read();
    if (proposalActionMatch[3] === 'apply') applyChangeProposal(state, proposalActionMatch[1], proposalActionMatch[2]);
    if (proposalActionMatch[3] === 'reject') rejectChangeProposal(state, proposalActionMatch[1], proposalActionMatch[2]);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, proposalActionMatch[1]));
    return;
  }

  const uiSpecMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/ui-spec$/);
  if (req.method === 'POST' && uiSpecMatch) {
    const body = await readBody(req);
    const state = await store.read();
    generateUiSpec(state, uiSpecMatch[1], { prdDocumentId: body.prdDocumentId });
    await store.write(state);
    sendJson(res, 200, getProjectView(state, uiSpecMatch[1]));
    return;
  }

  const wireframeMoveMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/wireframes\/([^/]+)\/modules\/([^/]+)\/move$/);
  if (req.method === 'POST' && wireframeMoveMatch) {
    const body = await readBody(req);
    const state = await store.read();
    moveWireframeModule(state, wireframeMoveMatch[1], wireframeMoveMatch[2], wireframeMoveMatch[3], body.direction);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, wireframeMoveMatch[1]));
    return;
  }

  const wireframeRemoveMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/wireframes\/([^/]+)\/modules\/([^/]+)\/remove$/);
  if (req.method === 'POST' && wireframeRemoveMatch) {
    const state = await store.read();
    removeWireframeModule(state, wireframeRemoveMatch[1], wireframeRemoveMatch[2], wireframeRemoveMatch[3]);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, wireframeRemoveMatch[1]));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/sources') {
    const body = await readBody(req);
    const state = await ensureUsableState();
    addRequirementSource(state, state.activeProjectId, body);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, state.activeProjectId));
    return;
  }

  if (req.method === 'PUT' && url.pathname === '/api/prd') {
    const body = await readBody(req);
    const state = await ensureUsableState();
    savePrd(state, state.activeProjectId, body.chapters, body.summary || '保存 PRD 修订');
    await store.write(state);
    sendJson(res, 200, getProjectView(state, state.activeProjectId));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/proposals') {
    const state = await ensureUsableState();
    const sourceId = state.sources.find((source) => source.projectId === state.activeProjectId)?.id;
    if (sourceId) generateChangeProposal(state, state.activeProjectId, sourceId);
    await store.write(state);
    sendJson(res, 200, getProjectView(state, state.activeProjectId));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/design') {
    const body = await readBody(req);
    const state = await ensureUsableState();
    generateUiSpec(state, state.activeProjectId, { prdDocumentId: body.prdDocumentId });
    await store.write(state);
    sendJson(res, 200, getProjectView(state, state.activeProjectId));
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
}

async function ensureUsableState() {
  const state = await store.read();
  if (!state.projects.length) {
    createProject(state, {
      name: '产品经理工作台 Web 系统',
      description: 'V0.1 默认项目，可从一句话、文档和 PDF 生成可编辑 PRD。'
    });
    await store.write(state);
  }
  return state;
}

async function serveStatic(pathname, res) {
  const normalized = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.normalize(path.join(publicDir, normalized));

  if (!filePath.startsWith(publicDir)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error('Not a file');
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    createReadStream(filePath).pipe(res);
  } catch {
    if (path.extname(filePath)) {
      sendJson(res, 404, { error: 'Static asset not found' });
      return;
    }
    const fallback = path.join(publicDir, 'index.html');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    createReadStream(fallback).pipe(res);
  }
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}
