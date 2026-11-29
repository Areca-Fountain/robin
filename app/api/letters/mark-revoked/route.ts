import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { requireCompany, errorResponse } from "@/lib/auth-server";
import { getLetterScriptState } from "@/lib/letter-chain";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  try {
    const ctx = await requireCompany(req);
    const body = await req.json().catch(() => ({}));
    const letterId = typeof body.letterId === "string" ? body.letterId.trim() : "";
    const revokeTxHash = typeof body.revokeTxHash === "string" ? body.revokeTxHash.trim() : "";

    if (!UUID_REGEX.test(letterId)) {
      return Response.json({ error: "Invalid letter ID." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Fetch the letter to verify ownership and on-chain state
    const { data: letter, error: fetchError } = await supabase
      .from("letters")
      .select("id, tx_hash, revoked_at")
      .eq("id", letterId)
      .eq("company_id", ctx.companyId)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!letter) {
      return Response.json({ error: "Letter not found for your company." }, { status: 404 });
    }
    if (letter.revoked_at) {
      return Response.json({ ok: true, alreadyRevoked: true });
    }

    // Verify on-chain UTxO is spent OR a valid revoke transaction hash was just broadcast
    const state = await getLetterScriptState(letter.tx_hash as string);
    const isSpentOnChain = state?.spentBy !== null && state?.spentBy !== undefined;
    const hasValidTxHash = /^[0-9a-f]{64}$/i.test(revokeTxHash);

    if (!isSpentOnChain && !hasValidTxHash) {
      return Response.json(
        {
          error:
            "On-chain revocation transaction has not been submitted yet. Please sign the revoke transaction in Lace first.",
        },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("letters")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", letterId)
      .eq("company_id", ctx.companyId);

    if (error) throw error;

    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Could not update revoked status.");
  }
}