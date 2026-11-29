import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { requireCompany, errorResponse } from "@/lib/auth-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/letters/work-status
 * Body: { letterId: string, workStatus: "active" | "resigned" }
 * Allows a company to update an employee's employment status without revoking their valid service letter.
 */
export async function POST(req: Request) {
  try {
    const ctx = await requireCompany(req);
    const body = await req.json().catch(() => ({}));
    const letterId = typeof body.letterId === "string" ? body.letterId.trim() : "";
    const workStatus = body.workStatus === "resigned" ? "resigned" : body.workStatus === "active" ? "active" : "";

    if (!UUID_REGEX.test(letterId)) {
      return Response.json({ error: "Invalid letter ID." }, { status: 400 });
    }
    if (!workStatus) {
      return Response.json({ error: "Work status must be 'active' or 'resigned'." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("letters")
      .update({ work_status: workStatus })
      .eq("id", letterId)
      .eq("company_id", ctx.companyId)
      .is("revoked_at", null)
      .select("id");

    if (error) throw error;
    if (!data || data.length === 0) {
      return Response.json(
        { error: "Letter not found or has already been revoked." },
        { status: 404 }
      );
    }

    return Response.json({ ok: true, workStatus });
  } catch (err) {
    return errorResponse(err, "Could not update employee work status.");
  }
}