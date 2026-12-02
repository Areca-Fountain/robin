import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  requireCompany,
  requireOwner,
  assertEmailFreeForCompany,
  errorResponse,
} from "@/lib/auth-server";

/**
 * POST /api/company/profile
 * Full company profile update with mandatory re-verification reset to "Pending".
 * Allows editing:
 *  - Legal Company Name (company_name)
 *  - BR / ROC Number (br_number)
 *  - Primary Login Email (company_email & rep_email if not submitted by registrar)
 *  - Registered Office Address (office_address)
 *  - Company Contact Number (contact_number)
 *  - Updated BR / ROC Document path (br_document_url & kyc_document_url)
 */
export async function POST(req: Request) {
  try {
    const ctx = await requireCompany(req);
    requireOwner(ctx);

    const body = await req.json().catch(() => ({}));
    const bad = (error: string, status = 400) => Response.json({ error }, { status });

    const companyName =
      typeof body.companyName === "string" ? body.companyName.trim() : "";
    const brNumber =
      typeof body.brNumber === "string" ? body.brNumber.trim() : "";
    const primaryEmail =
      typeof body.primaryEmail === "string" ? body.primaryEmail.trim().toLowerCase() : "";
    const officeAddress =
      typeof body.officeAddress === "string" ? body.officeAddress.trim() : "";
    const contactNumber =
      typeof body.contactNumber === "string" ? body.contactNumber.trim() : "";
    const brDocumentUrl =
      typeof body.brDocumentUrl === "string" ? body.brDocumentUrl.trim() : "";

    if (!companyName) return bad("Legal company name is required.");
    if (!brNumber) return bad("BR / ROC number is required.");
    if (!primaryEmail || !primaryEmail.includes("@")) {
      return bad("A valid primary login email address is required.");
    }
    if (!officeAddress) return bad("Registered office address is required.");
    if (!contactNumber) return bad("Company contact number is required.");

    const supabase = getSupabaseAdmin();

    // Fetch current row to inspect existing values & registrar link
    const { data: current, error: fetchError } = await supabase
      .from("company_applications")
      .select("id, company_email, rep_email, registrar_user_id, br_document_url, kyc_document_url")
      .eq("id", ctx.companyId)
      .single();

    if (fetchError || !current) return bad("Company record not found.", 404);

    const currentPrimary = (current.company_email || current.rep_email || "").trim().toLowerCase();
    const emailChanged = primaryEmail !== currentPrimary;

    if (emailChanged) {
      // Ensure new email is not an admin or registrar email
      await assertEmailFreeForCompany(primaryEmail);

      // Ensure new email is not already used by another company or team member
      const [{ data: existingCompanies }, { data: existingMembers }] = await Promise.all([
        supabase
          .from("company_applications")
          .select("id")
          .neq("id", ctx.companyId)
          .or(`company_email.ilike.${primaryEmail},rep_email.ilike.${primaryEmail}`)
          .limit(1),
        supabase
          .from("company_members")
          .select("id")
          .eq("email", primaryEmail)
          .limit(1),
      ]);

      if ((existingCompanies ?? []).length > 0 || (existingMembers ?? []).length > 0) {
        return bad(
          "This email address is already linked to another company or team account.",
          409
        );
      }
    }

    const patch: Record<string, string> = {
      company_name: companyName,
      br_number: brNumber,
      company_email: primaryEmail,
      office_address: officeAddress,
      contact_number: contactNumber,
      status: "Pending",
    };

    // Keep rep_email synced for direct company registrations (not registrar-submitted)
    if (!current.registrar_user_id) {
      patch.rep_email = primaryEmail;
    }

    // Update BR document path if a new BR document was uploaded
    if (brDocumentUrl) {
      patch.br_document_url = brDocumentUrl;
      patch.kyc_document_url = brDocumentUrl;
    }

    const { data, error } = await supabase
      .from("company_applications")
      .update(patch)
      .eq("id", ctx.companyId)
      .select("id, company_name, br_number, company_email, office_address, contact_number, status")
      .single();

    if (error) throw error;

    return Response.json({
      ok: true,
      emailChanged,
      company: {
        name: data.company_name,
        brNumber: data.br_number,
        primaryEmail: data.company_email,
        officeAddress: data.office_address,
        contactNumber: data.contact_number,
        status: data.status,
      },
    });
  } catch (err) {
    return errorResponse(err, "Could not update company profile.");
  }
}