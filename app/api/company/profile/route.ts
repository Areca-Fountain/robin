import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { requireCompany, requireOwner, errorResponse } from "@/lib/auth-server";

/**
 * POST /api/company/profile
 * Updates company registration details from Company Dashboard -> Account Settings.
 * - Unverified companies (Pending / Under Review): can edit Legal Name, BR Number, Office Address, Contact Number.
 * - Verified companies: can edit Office Address and Contact Number; Legal Name & BR Number are locked for trust integrity.
 */
export async function POST(req: Request) {
  try {
    const ctx = await requireCompany(req);
    requireOwner(ctx);

    const body = await req.json().catch(() => ({}));
    const bad = (error: string, status = 400) => Response.json({ error }, { status });

    const officeAddress =
      typeof body.officeAddress === "string" ? body.officeAddress.trim() : "";
    const contactNumber =
      typeof body.contactNumber === "string" ? body.contactNumber.trim() : "";

    if (!officeAddress) return bad("Registered office address is required.");
    if (!contactNumber) return bad("Contact number is required.");

    const patch: Record<string, string> = {
      office_address: officeAddress,
      contact_number: contactNumber,
    };

    if (!ctx.verified) {
      if (ctx.status === "Rejected") {
        return bad("Rejected applications cannot be edited. Please contact Robin support.", 409);
      }

      const companyName =
        typeof body.companyName === "string" ? body.companyName.trim() : "";
      const brNumber =
        typeof body.brNumber === "string" ? body.brNumber.trim() : "";

      if (!companyName) return bad("Legal company name is required.");
      if (!brNumber) return bad("BR / ROC number is required.");

      patch.company_name = companyName;
      patch.br_number = brNumber;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("company_applications")
      .update(patch)
      .eq("id", ctx.companyId)
      .select("id, company_name, br_number, office_address, contact_number")
      .single();

    if (error) throw error;

    return Response.json({
      ok: true,
      company: {
        name: data.company_name,
        brNumber: data.br_number,
        officeAddress: data.office_address,
        contactNumber: data.contact_number,
      },
    });
  } catch (err) {
    return errorResponse(err, "Could not update company profile.");
  }
}