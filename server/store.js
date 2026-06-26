import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { createInitialState, normalizeState, serializeState } from './domain.js';

export function createJsonStore({ dataDir, dataFile }) {
  return {
    async ensure() {
      await mkdir(dataDir, { recursive: true });
      try {
        await stat(dataFile);
      } catch {
        await writeFile(dataFile, serializeState(seedState()));
      }
    },
    async read() {
      await this.ensure();
      const raw = JSON.parse(await readFile(dataFile, 'utf8'));
      const state = normalizeState(raw);
      if (state !== raw || raw.schemaVersion !== 2) await this.write(state);
      return state;
    },
    async write(state) {
      await mkdir(path.dirname(dataFile), { recursive: true });
      await writeFile(dataFile, serializeState(state));
    }
  };
}

function seedState() {
  const state = createInitialState();
  return state;
}
