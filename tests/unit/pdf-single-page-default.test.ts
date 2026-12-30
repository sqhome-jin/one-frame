import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/shared/types';

/**
 * PDF export defaults to one page sized to the image. Stored settings persist
 * the whole object, so an install that ever wrote the old defaults holds
 * `pdfPageSize: 'a4'` and `pdfMultiPage: true`; the one-shot migration flips
 * only those untouched defaults and never overrides a user's choice.
 */

const SETTINGS_KEY = 'openscreenshot:settings';
const MIGRATED_KEY = 'openscreenshot:pdf-single-page-default-migrated';

function makeStorageStub() {
  const store = new Map<string, unknown>();
  return {
    store,
    local: {
      get: vi.fn(async (keys: string | string[]) => {
        const list = Array.isArray(keys) ? keys : [keys];
        const out: Record<string, unknown> = {};
        for (const k of list) if (store.has(k)) out[k] = store.get(k);
        return out;
      }),
      set: vi.fn(async (items: Record<string, unknown>) => {
        for (const [k, v] of Object.entries(items)) store.set(k, v);
      }),
    },
  };
}

let store: Map<string, unknown>;

beforeEach(() => {
  const stub = makeStorageStub();
  store = stub.store;
  vi.stubGlobal('chrome', { storage: { local: stub.local } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function storage() {
  return import('../../src/shared/storage');
}

describe('PDF single-page default', () => {
  it('is single page sized to the image for a fresh install', () => {
    expect(DEFAULT_SETTINGS.pdfPageSize).toBe('full');
    expect(DEFAULT_SETTINGS.pdfMultiPage).toBe(false);
  });
});

describe('migratePdfSinglePageDefault', () => {
  it('fresh install: writes only the flag, leaving stored settings empty', async () => {
    const { migratePdfSinglePageDefault } = await storage();
    await migratePdfSinglePageDefault('install');
    expect(store.get(MIGRATED_KEY)).toBe(true);
    expect(store.has(SETTINGS_KEY)).toBe(false);
  });

  it('update with the old A4/multi-page defaults flips to single page', async () => {
    store.set(SETTINGS_KEY, {
      ...DEFAULT_SETTINGS,
      pdfPageSize: 'a4',
      pdfMultiPage: true,
      quality: 0.5,
    });
    const { migratePdfSinglePageDefault, getSettings } = await storage();
    await migratePdfSinglePageDefault('update');
    const settings = await getSettings();
    expect(settings.pdfPageSize).toBe('full');
    expect(settings.pdfMultiPage).toBe(false);
    expect(settings.quality).toBe(0.5);
  });

  it('update keeps a custom page size or split choice', async () => {
    store.set(SETTINGS_KEY, { ...DEFAULT_SETTINGS, pdfPageSize: 'letter', pdfMultiPage: true });
    const { migratePdfSinglePageDefault, getSettings } = await storage();
    await migratePdfSinglePageDefault('update');
    expect((await getSettings()).pdfPageSize).toBe('letter');
    expect((await getSettings()).pdfMultiPage).toBe(true);
  });

  it('runs once: a later update does not undo the user switching to multi-page', async () => {
    store.set(SETTINGS_KEY, { ...DEFAULT_SETTINGS, pdfPageSize: 'a4', pdfMultiPage: true });
    const { migratePdfSinglePageDefault, setSettings, getSettings } = await storage();
    await migratePdfSinglePageDefault('update');
    await setSettings({ pdfPageSize: 'a4', pdfMultiPage: true }); // user opts into multi-page
    await migratePdfSinglePageDefault('update'); // next extension update
    expect((await getSettings()).pdfMultiPage).toBe(true);
  });
});
