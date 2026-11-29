"use client";

// TEMPORARY - Uni Hack 2026 judges only.
// Shows a download button for a sample file so judges can try the page without
// having their own letter/credential. To remove after the public release:
//   1. delete this file and the /public/judges folder, and
//   2. delete the <JudgeSampleFile ... /> block in app/verify/page.tsx
//      and app/verify-private/page.tsx.
// Quick switch without a redeploy of code: set NEXT_PUBLIC_SHOW_JUDGE_FILES=false.

import { Download } from "lucide-react";

interface JudgeSampleFileProps {
  title: string;
  description: string;
  href: string;
  fileName: string;
  buttonLabel: string;
}

export default function JudgeSampleFile({
  title,
  description,
  href,
  fileName,
  buttonLabel,
}: JudgeSampleFileProps) {
  if (process.env.NEXT_PUBLIC_SHOW_JUDGE_FILES === "false") return null;

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-4 text-amber-950">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-sm text-amber-900/80">{description}</p>
        </div>
        <a
          href={href}
          download={fileName}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
        >
          <Download className="size-4" aria-hidden="true" />
          {buttonLabel}
        </a>
      </div>
      <p className="mt-3 border-t border-amber-200 pt-2 text-xs text-amber-900/70">
        Note: this file is for Uni Hack 2026 judges only, so you can try the system. This
        button will be removed when Robin is released.
      </p>
    </div>
  );
}
