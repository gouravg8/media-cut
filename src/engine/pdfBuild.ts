/**
 * Builds a new PDF from pages of one or more PDFs: join, remove, take out, reorder and rotate
 * are all "these pages, in this order, turned this much". Uses pdf-lib; works in the browser and in Node (tests).
 */
import { PDFDocument, degrees } from 'pdf-lib';

export interface PageRef {
  /** Index into the list of input PDFs */
  doc: number;
  /** 0-based page number in that PDF */
  index: number;
  /** Extra turn, clockwise, in degrees (0, 90, 180, 270) */
  rotate: number;
}

export class LockedPdfError extends Error {
  constructor() {
    super('This PDF is protected, so its pages can’t be changed here. Open it in your PDF reader, save a copy without protection, then try again.');
  }
}

export async function loadForEdit(bytes: Uint8Array): Promise<PDFDocument> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  if (doc.isEncrypted) throw new LockedPdfError();
  return doc;
}

export async function buildPdf(inputs: Uint8Array[], pages: PageRef[]): Promise<Uint8Array> {
  if (!pages.length) throw new Error('Nothing left to save');
  const out = await PDFDocument.create();
  const docs = await Promise.all(inputs.map(loadForEdit));

  // Copy each PDF's pages in one go so shared fonts and images are stored once.
  const copied = new Map<string, ReturnType<PDFDocument['getPage']>>();
  for (let d = 0; d < docs.length; d++) {
    const wanted = [...new Set(pages.filter((p) => p.doc === d).map((p) => p.index))];
    if (!wanted.length) continue;
    const list = await out.copyPages(docs[d], wanted);
    wanted.forEach((index, k) => copied.set(`${d}:${index}`, list[k]));
  }
  for (const p of pages) {
    const page = copied.get(`${p.doc}:${p.index}`);
    if (!page) throw new Error(`Page ${p.index + 1} is missing`);
    if (p.rotate) page.setRotation(degrees((((page.getRotation().angle + p.rotate) % 360) + 360) % 360));
    out.addPage(page);
  }
  return out.save();
}
