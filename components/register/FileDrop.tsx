"use client";

// Drag-and-drop file picker for the company registration page.
// Styling lives in `.rg-drop` in globals.css. The real <input type="file"> stays in the DOM
// (visually hidden) so keyboard and screen-reader users get a normal file picker.

import { useRef, useState, type DragEvent } from "react";
import { Check, Upload, X } from "lucide-react";
import { Label } from "@/components/ui/label";

const ACCEPT = ".pdf,.png,.jpg,.jpeg";
const ALLOWED = /\.(pdf|png|jpe?g)$/i;
const MAX_BYTES = 4 * 1024 * 1024; // same 4 MB limit lib/documents-client.ts enforces

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FileDrop({
  id,
  label,
  optional = false,
  hint,
  file,
  onChange,
  onInvalid,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Called with a plain-language reason when a dropped or picked file is rejected. */
  onInvalid?: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function take(next: File | null | undefined) {
    if (!next) return;
    if (!ALLOWED.test(next.name)) {
      onInvalid?.("Upload a PDF, PNG or JPG file.");
      return;
    }
    if (next.size > MAX_BYTES) {
      onInvalid?.("That file is over the 4 MB limit. Upload a smaller file.");
      return;
    }
    onChange(next);
  }

  function clear() {
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files?.[0]);
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="text-xs font-normal text-slate-400">Optional</span>}
      </Label>
      <div className="relative">
        <label
          htmlFor={id}
          className="rg-drop"
          data-over={over}
          data-filled={file !== null}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
          }}
          onDrop={onDrop}
        >
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              take(e.target.files?.[0]);
              // let the same file be picked again after a rejection or removal
              if (!e.target.files?.[0] || !ALLOWED.test(e.target.files[0].name) || e.target.files[0].size > MAX_BYTES) {
                e.target.value = "";
              }
            }}
          />
          <span className="rg-drop__icon" aria-hidden>
            {file ? (
              <Check key="ok" className="vf-check-pop size-5" strokeWidth={3} />
            ) : (
              <Upload key="up" className="size-5" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            {file ? (
              <>
                <span className="block truncate text-sm font-semibold text-robin-navy">{file.name}</span>
                <span className="block text-xs text-slate-500">{formatSize(file.size)}, select to replace</span>
              </>
            ) : (
              <>
                <span className="block text-sm font-semibold text-robin-navy">Drop a file here or browse</span>
                <span className="block text-xs text-slate-500">{hint}</span>
              </>
            )}
          </span>
        </label>
        {file && (
          <button type="button" className="rg-drop__x" aria-label={`Remove ${file.name}`} onClick={clear}>
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
