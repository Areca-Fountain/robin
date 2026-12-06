// Server-side proxy for Cardano Preprod Blockfrost calls made by the browser
// (Mesh's BlockfrostProvider in lib/letter-tx.ts). The real key lives only in the
// server env var BLOCKFROST_KEY, so it never reaches the browser bundle.

import { NextResponse } from "next/server";

const BLOCKFROST_URL =
  process.env.BLOCKFROST_URL ?? "https://cardano-preprod.blockfrost.io/api/v0";

// Only the read/evaluate endpoints Mesh needs. Everything else is refused.
const ALLOWED_PREFIXES = [
  "epochs/latest/parameters",
  "blocks/latest",
  "addresses/",
  "txs/",
  "scripts/",
  "assets/",
  "genesis",
  "utils/txs/evaluate",
];

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin GETs often send no Origin header
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}

async function forward(
  req: Request,
  ctx: { params: Promise<{ path: string[] }> }
) {
  const key = process.env.BLOCKFROST_KEY;
  if (!key) {
    return NextResponse.json({ error: "Server is missing BLOCKFROST_KEY." }, { status: 500 });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { path } = await ctx.params;
  const subPath = path.join("/");
  if (
    subPath.includes("..") ||
    !ALLOWED_PREFIXES.some((p) => subPath === p || subPath.startsWith(p))
  ) {
    return NextResponse.json({ error: "Path not allowed." }, { status: 403 });
  }

  const search = new URL(req.url).search;
  const hasBody = req.method === "POST";
  const upstream = await fetch(`${BLOCKFROST_URL}/${subPath}${search}`, {
    method: req.method,
    headers: {
      project_id: key,
      ...(hasBody
        ? { "Content-Type": req.headers.get("content-type") ?? "application/json" }
        : {}),
    },
    body: hasBody ? await req.text() : undefined,
    cache: "no-store",
  });

  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
    },
  });
}

export const GET = forward;
export const POST = forward;
