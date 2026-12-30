import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

/**
 * Guards the visual rebrand against drifting back to the upstream mark or
 * shipping off-spec Chrome Web Store images. media/brand-mark.svg is the
 * artwork source; every inline copy and generated PNG must follow it.
 */
const MARK_FILES = [
  'media/brand-mark.svg',
  'scripts/shots/brand-mark.svg',
  'src/shared/BrandMark.tsx',
  'site/src/components/BrandMark.astro',
];
const OLD_MARK_SIGNALS = ['#E8503A', '#FF6E5A', '#FAFAF7', '#1B1A17', 'M28 48 V39'];

describe('brand mark consistency', () => {
  it('keeps every copy on the stacked-frames system-blue artwork', () => {
    const source = readFileSync('media/brand-mark.svg', 'utf8');
    expect(source).toMatch(/#0A84FF/i);
    expect(source).toMatch(/#0066CC/i);
    expect(source.match(/<rect\b/g)).toHaveLength(2);
    for (const file of MARK_FILES) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).toMatch(/#0A84FF/i);
      expect(text, file).toMatch(/#0066CC/i);
      expect(text.match(/<rect\b/g), file).toHaveLength(2);
      for (const signal of OLD_MARK_SIGNALS) {
        expect(text.toLowerCase(), file).not.toContain(signal.toLowerCase());
      }
    }
  });

  it('generates extension and site icons from the same artwork', async () => {
    for (const file of [
      'public/icons/icon16.png',
      'public/icons/icon48.png',
      'public/icons/icon128.png',
    ]) {
      const size = Number(file.match(/icon(\d+)\.png/)?.[1]);
      const meta = await sharp(file).metadata();
      expect(meta.width).toBe(size);
      expect(meta.height).toBe(size);
      const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
      // The centre of the mark is the system-blue tile behind the white frames;
      // assert blue dominance rather than an exact pixel that antialiasing moves.
      const c = Math.floor(size / 2);
      const i = (c * info.width + c) * info.channels;
      expect(data[i + 2]).toBeGreaterThan(data[i] + 40);
    }
  });
});

describe('Chrome Web Store image specs', () => {
  it('ships a 128x128 icon', async () => {
    const meta = await sharp('public/icons/icon128.png').metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(128);
    expect(meta.height).toBe(128);
  });

  it('ships 1280x800 billboard PNGs without alpha', async () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const file = `store/screenshots/slide-${n}.png`;
      if (!existsSync(file)) continue;
      const meta = await sharp(file).metadata();
      expect(meta.format, file).toBe('png');
      expect(meta.width, file).toBe(1280);
      expect(meta.height, file).toBe(800);
      expect(meta.hasAlpha, file).toBeFalsy();
    }
  });

  it('ships 1280x800 localized cws JPEGs and correctly sized promo assets', async () => {
    const locales = ['de', 'es', 'fr', 'it', 'pt_BR', 'ja', 'ko', 'zh_CN', 'zh_TW', 'ru'];
    const checks = [
      ...[1, 2, 3, 4].map((n) => [`media/store/cws-${n}.jpg`, 1280, 800] as const),
      ...locales.flatMap((loc) =>
        [1, 2, 3, 4].map((n) => [`media/store/${loc}/cws-${n}.jpg`, 1280, 800] as const),
      ),
      ['media/store/promo-tile.jpg', 440, 280] as const,
      ['media/store/marquee.jpg', 1400, 560] as const,
    ];
    for (const [file, w, h] of checks) {
      if (!existsSync(file)) continue;
      const meta = await sharp(file).metadata();
      expect(meta.format, file).toBe('jpeg');
      expect(meta.width, file).toBe(w);
      expect(meta.height, file).toBe(h);
    }
  });
});
