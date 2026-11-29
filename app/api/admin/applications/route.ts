import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { requireAdmin, errorResponse } from "@/lib/auth-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_STATUSES = ["Under Review", "Verified", "Rejected"] as const;
type AllowedStatus = (typeof ALLOWED_STATUSES)[number];

/**
 * POST /api/admin/applications   (admins only)
 * Supports:
 *  - status updates ("Under Review" | "Verified" | "Rejected")
 *  - subscriptionPlan override ("Free" | "Premium")
 *  - metadata edits (company_name, br_number, office_address, contact_number, rep_name, rep_role) for non-Verified records
 */
export async function POST(req: Request) {
  try {
    await requireAdmin(req);
    const body = await req.json().catch(() => ({}));
    const bad = (error: string, status = 400) => Response.json({ error }, { status });

    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!UUID_REGEX.test(id)) return bad("Invalid application id.");

    const supabase = getSupabaseAdmin();

    // 1. Admin Subscription Plan Override (works regardless of verification status)
    if (body.subscriptionPlan !== undefined) {
      if (body.subscriptionPlan !== "Free" && body.subscriptionPlan !== "Premium") {
        return bad("Invalid subscription plan.");
      }

      const { data, error } = await supabase
        .from("company_applications")
        .update({
          subscription_plan: body.subscriptionPlan,
          subscription_status: "Active",
          subscription_updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("id");

      if (error) throw error;
      if (!data || data.length === 0) return bad("Application not found.", 404);

      return Response.json({ ok: true, updated: true, subscriptionPlan: body.subscriptionPlan });
    }

    // 2. Admin Metadata Correction (only allowed while Pending or Under Review)
    if (body.editDetails !== undefined && typeof body.editDetails === "object") {
      const details = body.editDetails as Record<string, unknown>;
      const patch: Record<string, string> = {};

      if (typeof details.company_name === "string" && details.company_name.trim()) {
        patch.company_name = details.company_name.trim();
      }
      if (typeof details.br_number === "string" && details.br_number.trim()) {
        patch.br_number = details.br_number.trim();
      }
      if (typeof details.office_address === "string" && details.office_address.trim()) {
        patch.office_address = details.office_address.trim();
      }
      if (typeof details.contact_number === "string" && details.contact_number.trim()) {
        patch.contact_number = details.contact_number.trim();
      }
      if (typeof details.rep_name === "string" && details.rep_name.trim()) {
        patch.rep_name = details.rep_name.trim();
      }
      if (typeof details.rep_role === "string" && details.rep_role.trim()) {
        patch.rep_role = details.rep_role.trim();
      }

      if (Object.keys(patch).length === 0) {
        return bad("No valid fields provided for update.");
      }

      const { data, error } = await supabase
        .from("company_applications")
        .update(patch)
        .eq("id", id)
        .in("status", ["Pending", "Under Review"])
        .select("id, company_name, br_number, office_address, contact_number, rep_name, rep_role");

      if (error) throw error;
      if (!data || data.length === 0) {
        return bad("Only Pending or Under Review submissions can be edited.", 409);
      }

      return Response.json({ ok: true, updated: true, application: data[0] });
    }

    // 3. Application Verification Status Update
    const status = body.status as AllowedStatus;
    if (!ALLOWED_STATUSES.includes(status)) return bad("Invalid status.");

    let query = supabase.from("company_applications").update({ status }).eq("id", id);

    if (status === "Under Review") {
      query = query.eq("status", "Pending");
    } else if (status === "Verified") {
      query = query.neq("status", "Rejected");
    }

    const { data, error } = await query.select("id");
    if (error) throw error;

    if (!data || data.length === 0) {
      const { data: current, error: lookupError } = await supabase
        .from("company_applications")
        .select("status")
        .eq("id", id)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (!current) return bad("Application not found.", 404);

      if (status === "Under Review") {
        return Response.json({ ok: true, updated: false, status: current.status });
      }
      return bad("Rejected applications cannot be approved again.", 409);
    }

    return Response.json({ ok: true, updated: true, status });
  } catch (err) {
    return errorResponse(err, "Could not update the company application.");
  }
}

/**
 * DELETE /api/admin/applications   (admins only)
 * Body: { id: string }
 * Ethical rule: Verified companies cannot be deleted (preserves audit trail & issued letters).
 * Only Pending or Rejected spam/invalid applications can be removed.
 */
export async function DELETE(req: Request) {
  try {
    await requireAdmin(req);
    const body = await req.json().catch(() => ({}));
    const bad = (error: string, status = 400) => Response.json({ error }, { status });

    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!UUID_REGEX.test(id)) return bad("Invalid application id.");

    const supabase = getSupabaseAdmin();

    const { data: current, error: lookupError } = await supabase
      .from("company_applications")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!current) return bad("Application not found.", 404);

    if (current.status === "Verified") {
      return bad(
        "Verified companies cannot be deleted to preserve service letter audit integrity.",
        409
      );
    }

    const { error: deleteError } = await supabase
      .from("company_applications")
      .delete()
      .eq("id", id)
      .neq("status", "Verified");

    if (deleteError) throw deleteError;

    return Response.json({ ok: true, deletedId: id });
  } catch (err) {
    return errorResponse(err, "Could not delete the company application.");
  }
}