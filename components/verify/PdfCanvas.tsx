"use client";

import { useEffect, useRef } from "react";
import { loadPdfJs, type PdfDocument } from "@/lib/pdfjs-client";

export type PreviewState = "idle" | "ready" | "error";

/** Draws page 1 of a PDF onto a canvas. The PDF never leaves the browser. */
export default function PdfCanvas({
  data,
  onState,
  className,
}: {
  data: ArrayBuffer;
  onState: (s: PreviewState) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onStateRef = useRef(onState);
  useEffect(() => {
    onStateRef.current = onState;
  });

  useEffect(() => {
    let cancelled = false;
    let doc: PdfDocument | null = null;
    let task: { cancel(): void } | null = null;

    (async () => {
      try {
        const pdfjs = await loadPdfJs();
        // pdf.js hands the bytes to its worker, so give it its own copy
        doc = await pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
        const page = await doc.getPage(1);
        if (cancelled) return;

        const base = page.getViewport({ scale: 1 });
        const targetWidth = 900; // crisp enough for a ~420px wide card on retina
        const viewport = page.getViewport({ scale: targetWidth / base.width });
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        const render = page.render({ canvasContext: ctx, viewport });
        task = render;
        await render.promise;
        if (!cancelled) onStateRef.current("ready");
      } catch {
        if (!cancelled) onStateRef.current("error");
      }
    })();

    return () => {
      cancelled = true;
      task?.cancel();
      void doc?.destroy();
    };
  }, [data]);

  return <canvas ref={canvasRef} className={className} aria-label="Preview of the uploaded service letter" role="img" />;
}
