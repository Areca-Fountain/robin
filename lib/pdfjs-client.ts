/**
 * Loads pdf.js in the browser only.
 *
 * The two files live in /public/pdfjs (pdfjs-dist 4.10.38, "legacy" build so it
 * also runs on older phones). They are loaded at runtime with a plain import()
 * so Next.js / Turbopack never has to bundle them - no webpack or canvas
 * config is needed.
 */

// Minimal typing for the parts of pdf.js we use
export interface PdfPageViewport {
  width: number;
  height: number;
}
export interface PdfPage {
  getViewport(opts: { scale: number }): PdfPageViewport;
  render(opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfPageViewport;
  }): { promise: Promise<void>; cancel(): void };
}
export interface PdfDocument {
  numPages: number;
  getPage(n: number): Promise<PdfPage>;
  destroy(): Promise<void>;
}
interface PdfJsModule {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(src: { data: Uint8Array }): { promise: Promise<PdfDocument> };
}

let cached: Promise<PdfJsModule> | null = null;

export function loadPdfJs(): Promise<PdfJsModule> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("pdf.js can only load in the browser"));
  }
  if (!cached) {
    const url = "/pdfjs/pdf.min.mjs";
    cached = import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).then(
      (mod: PdfJsModule) => {
        mod.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
        return mod;
      },
    );
    cached.catch(() => {
      cached = null; // allow a retry after a network hiccup
    });
  }
  return cached;
}
