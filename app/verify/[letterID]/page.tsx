"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { sha256Hex } from "@/lib/hash";
import VerifyResult, { type VerifyResponse } from "@/components/VerifyResult";
import { ScreenLoader } from "@/components/loaders";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function VerifyLetterContent() {
  const { letterID } = useParams<{ letterID: string }>();
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedId = letterID?.trim() ?? "";
  const isValidId = UUID_REGEX.test(trimmedId);

  const [loading, setLoading] = useState(isValidId);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState<string | null>(
    isValidId ? null : "Invalid verification link. Please scan a valid Robin QR code."
  );
  const [fileName, setFileName] = useState<string | null>(null);

  // Verify automatically when the QR link is opened
  useEffect(() => {
    if (!isValidId) return;

    let active = true;
    async function verifyInitial() {
      try {
        const res = await fetch("/api/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ letterId: trimmedId }),
        });
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          setError(data.error ?? "Verification failed. Please try again.");
          setResult(null);
        } else {
          setError(null);
          setResult(data as VerifyResponse);
        }
      } catch {
        if (!active) return;
        setError("Something went wrong while checking this letter. Please try again.");
        setResult(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    void verifyInitial();
    return () => {
      active = false;
    };
  }, [isValidId, trimmedId]);

  // Optional: check that a PDF in hand is the same one that was issued
  async function handleFile(file: File) {
    if (!isValidId) return;

    setFileName(file.name);
    setLoading(true);
    setError(null);

    try {
      const hash = await sha256Hex(file);
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ letterId: trimmedId, hash }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Verification failed. Please try again.");
        setResult(null);
      } else {
        setResult(data as VerifyResponse);
      }
    } catch {
      setError("Something went wrong while checking this letter. Please try again.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Service letter check
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        This result comes from the record stored on the Cardano blockchain.
      </p>

      <div className="mt-8">
        {loading && !result && (
          <ScreenLoader variant="chain" messages={["Checking the blockchain", "Looking up the letter record", "Comparing the fingerprint"]} className="py-6" />
        )}

        {error && (
          <p
            className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
            role="alert"
          >
            {error}
          </p>
        )}

        {result && <VerifyResult result={result} />}
      </div>

      {isValidId && (
        <section className="mt-10 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h2 className="font-medium">Have the PDF in front of you?</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Upload it to confirm the file is the same one the company issued.
            It stays on your device.
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="mt-3 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            {loading ? "Checking…" : "Choose the PDF"}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = "";
            }}
          />
          {fileName && (
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              Checked: {fileName}
            </p>
          )}
        </section>
      )}
    </main>
  );
}

export default function VerifyLetterPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-2xl px-4 py-12">
          <ScreenLoader variant="chain" fill label="Loading" />
        </main>
      }
    >
      <VerifyLetterContent />
    </Suspense>
  );
}