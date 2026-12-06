// Server-side proxy for the Midnight Preprod indexer (GraphQL over HTTP).
// The Blockfrost project id lives only in MIDNIGHT_BLOCKFROST_KEY (no NEXT_PUBLIC_),
// so it is never shipped to the browser. Read-only: queries only.

import { NextResponse } from "next/server";

const INDEXER_URL =
  process.env.MIDNIGHT_INDEXER_URL ?? "https://midnight-preprod.blockfrost.io/api/v0";

export async function POST(req: Request) {
  const key = process.env.MIDNIGHT_BLOCKFROST_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "Server is missing MIDNIGHT_BLOCKFROST_KEY." },
      { status: 500 }
    );
  }

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(req.url).host) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
  }

  const body = await req.text();
  if (body.length > 20_000 || /\b(mutation|subscription)\b/i.test(body)) {
    return NextResponse.json({ error: "Only small read queries are allowed." }, { status: 400 });
  }

  const upstream = await fetch(`${INDEXER_URL}?project_id=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    cache: "no-store",
  });

  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
}
