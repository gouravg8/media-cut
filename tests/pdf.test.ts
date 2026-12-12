/** Builds real PDFs with pdf-lib and checks the pages that come out: count, order, rotation. */
import { PDFDocument, degrees } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { buildPdf, LockedPdfError } from '../src/engine/pdfBuild';
import { describePages, parsePageList } from '../src/engine/pdfPages';

/** Each page gets a unique width so we can tell pages apart after building: doc d, page i → 300 + d*100 + i. */
async function makePdf(d: number, pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300 + d * 100 + i, 500]);
  return doc.save();
}
const widths = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth());
const rotations = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getRotation().angle);

describe('building PDFs', () => {
  it('joins two PDFs in order', async () => {
    const a = await makePdf(0, 3);
    const b = await makePdf(1, 2);
    const out = await buildPdf([a, b], [0, 1, 2].map((index) => ({ doc: 0, index, rotate: 0 })).concat([0, 1].map((index) => ({ doc: 1, index, rotate: 0 }))));
    expect(await widths(out)).toEqual([300, 301, 302, 400, 401]);
  });

  it('removes pages 4, 5 and 11 of 12', async () => {
    const a = await makePdf(0, 12);
    const keep = Array.from({ length: 12 }, (_, i) => i).filter((i) => ![3, 4, 10].includes(i));
    const out = await buildPdf([a], keep.map((index) => ({ doc: 0, index, rotate: 0 })));
    expect((await widths(out)).length).toBe(9);
    expect(await widths(out)).not.toContain(303);
  });

  it('reorders and turns pages, adding to a page that was already turned', async () => {
    const src = await PDFDocument.create();
    src.addPage([300, 500]);
    src.addPage([301, 500]).setRotation(degrees(90));
    const out = await buildPdf([await src.save()], [{ doc: 0, index: 1, rotate: 90 }, { doc: 0, index: 0, rotate: 270 }]);
    expect(await widths(out)).toEqual([301, 300]);
    expect(await rotations(out)).toEqual([180, 270]);
  });

  it('refuses an empty result', async () => {
    await expect(buildPdf([await makePdf(0, 1)], [])).rejects.toThrow(/Nothing left/);
  });

  it('says clearly when a PDF is protected', async () => {
    expect(new LockedPdfError().message).toMatch(/protected/);
  });
});

describe('page lists in plain words', () => {
  it('reads what people type', () => {
    expect(parsePageList('1-3, 8', 10)).toEqual([0, 1, 2, 7]);
    expect(parsePageList('3 to 7', 10)).toEqual([2, 3, 4, 5, 6]);
    expect(parsePageList('5–3 9 9', 10)).toEqual([2, 3, 4, 8]);
    expect(parsePageList('', 10)).toEqual([]);
    expect(parsePageList('12', 10)).toEqual({ error: 'This PDF has pages 1 to 10' });
    expect(parsePageList('two', 10)).toHaveProperty('error');
  });

  it('describes pages the way people say them', () => {
    expect(describePages([3, 4, 10])).toBe('4, 5 and 11');
    expect(describePages([2, 3, 4, 5, 6])).toBe('3 to 7');
    expect(describePages([0])).toBe('1');
    expect(describePages([0, 2, 3, 4, 9])).toBe('1, 3 to 5 and 10');
  });
});
