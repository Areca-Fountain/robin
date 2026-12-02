import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  assertEmailFreeForCompany,
  assertEmailFreeForRegistrar,
  assertUsernameAvailable,
  normalizeUsername,
  errorResponse,
} from "@/lib/auth-server";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function findOrCreateAuthUser(
  email: string,
  password: string,
  fullName: string,
  username: string
) {
  const supabase = getSupabaseAdmin();

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      username,
    },
  });

  if (!createError && created?.user) {
    return created.user;
  }

  const { data: listData, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) throw listError;

  const existing = (listData?.users ?? []).find(
    (u) => (u.email ?? "").trim().toLowerCase() === email
  );
  if (!existing) {
    throw createError ?? new Error("Could not create authentication credentials.");
  }

  const { data: updated, error: updateError } = await supabase.auth.admin.updateUserById(
    existing.id,
    {
      password,
      email_confirm: true,
      user_metadata: {
        ...(existing.user_metadata ?? {}),
        full_name: fullName || (existing.user_metadata?.full_name as string) || "",
        username,
      },
    }
  );
  if (updateError || !updated?.user) {
    throw updateError ?? new Error("Could not update authentication credentials.");
  }

  return updated.user;
}

/**
 * POST /api/auth/register-credentials
 * Registers a new Company application or Registrar profile with username & password.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const accountType = body.accountType === "registrar" ? "registrar" : "company";

    const username = normalizeUsername(body.username);
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!EMAIL_REGEX.test(email) || email.length > 200) {
      return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }
    if (password !== confirmPassword) {
      return Response.json(
        { error: "Password and confirm password do not match." },
        { status: 400 }
      );
    }

    await assertUsernameAvailable(username);

    const supabase = getSupabaseAdmin();

    if (accountType === "registrar") {
      const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
      if (!fullName) {
        return Response.json({ error: "Full name is required." }, { status: 400 });
      }

      await assertEmailFreeForRegistrar(email);

      const authUser = await findOrCreateAuthUser(email, password, fullName, username);

      const { error: insertError } = await supabase.from("registrar_profiles").insert({
        user_id: authUser.id,
        email,
        username,
        registrar_type: "Individual",
        full_name: fullName,
        private_address: "",
        contact_number: "",
        nic_or_br_number: "",
        verification_doc_url: "",
        verification_status: "Unverified",
        subscription_plan: "Free",
        subscription_status: "Active",
        updated_at: new Date().toISOString(),
      });

      if (insertError) throw insertError;

      return Response.json({
        ok: true,
        email,
        username,
      });
    }

    // Company registration
    const companyName = typeof body.companyName === "string" ? body.companyName.trim() : "";
    const brNumber = typeof body.brNumber === "string" ? body.brNumber.trim() : "";
    const officeAddress = typeof body.officeAddress === "string" ? body.officeAddress.trim() : "";
    const contactNumber = typeof body.contactNumber === "string" ? body.contactNumber.trim() : "";
    const repName = typeof body.repName === "string" ? body.repName.trim() : "";
    const repRole =
      typeof body.repRole === "string" && body.repRole.trim()
        ? body.repRole.trim()
        : "Authorized Representative";
    const brDocUrl = typeof body.brDocUrl === "string" ? body.brDocUrl.trim() : "";
    const repLetterUrl =
      typeof body.repLetterUrl === "string" && body.repLetterUrl.trim()
        ? body.repLetterUrl.trim()
        : brDocUrl;
    const walletAddress =
      typeof body.walletAddress === "string" ? body.walletAddress.trim() : "";

    if (
      !companyName ||
      !brNumber ||
      !officeAddress ||
      !contactNumber ||
      !repName ||
      !brDocUrl ||
      !walletAddress
    ) {
      return Response.json(
        {
          error:
            "All required company details, office address, contact number, BR document, and wallet address must be provided.",
        },
        { status: 400 }
      );
    }

    await assertEmailFreeForCompany(email);

    const authUser = await findOrCreateAuthUser(email, password, repName, username);

    const { data, error } = await supabase
      .from("company_applications")
      .insert([
        {
          user_id: authUser.id,
          registrar_user_id: null,
          username,
          rep_name: repName,
          rep_email: email,
          rep_role: repRole,
          rep_letter_url: repLetterUrl,
          company_name: companyName,
          company_email: email,
          br_number: brNumber,
          office_address: officeAddress,
          contact_number: contactNumber,
          br_document_url: brDocUrl,
          kyc_document_url: brDocUrl,
          wallet_address: walletAddress,
          signed_message: `Wallet connected registration for ${companyName}`,
          wallet_signature: "lace_wallet_connected",
          status: "Pending",
        },
      ])
      .select()
      .single();

    if (error) throw error;

    return Response.json({
      ok: true,
      application: data,
    });
  } catch (err) {
    return errorResponse(err, "Could not complete registration.");
  }
}