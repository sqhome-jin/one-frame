import { describe, expect, it } from 'vitest';
import { fullPageBox, MAX_PDF_PAGE_PT, normalizePdfPageSize } from '../../src/editor/pdf';

describe('fullPageBox', () => {
  it('keeps a normal canvas at 96 dpi (0.75 pt per CSS px) on one page with no scaling', () => {
    expect(fullPageBox(1200, 6000)).toEqual({ widthPt: 900, heightPt: 4500, scale: 1 });
  });

  it('fits the largest canvas Chrome can allocate (16384 px per side) within the PDF limit', () => {
    const box = fullPageBox(16384, 16384);
    expect(box.scale).toBe(1);
    expect(box.heightPt).toBeLessThanOrEqual(MAX_PDF_PAGE_PT);
  });

  it('scales down proportionally when a side would exceed the 14400 pt page ceiling', () => {
    const box = fullPageBox(2000, 40000);
    expect(box.heightPt).toBeCloseTo(MAX_PDF_PAGE_PT);
    expect(box.widthPt).toBeCloseTo(720);
    expect(box.scale).toBeCloseTo(MAX_PDF_PAGE_PT / (40000 * 0.75));
  });

  it('also caps an oversized width', () => {
    const box = fullPageBox(40000, 2000);
    expect(box.widthPt).toBeCloseTo(MAX_PDF_PAGE_PT);
    expect(box.heightPt).toBeCloseTo(720);
  });
});

describe('normalizePdfPageSize', () => {
  it('leaves a single-page choice alone', () => {
    expect(normalizePdfPageSize('full', false)).toBe('full');
    expect(normalizePdfPageSize('a4', false)).toBe('a4');
  });

  it('falls back from Full to A4 when multi-page is selected', () => {
    expect(normalizePdfPageSize('full', true)).toBe('a4');
    expect(normalizePdfPageSize('letter', true)).toBe('letter');
  });
});
