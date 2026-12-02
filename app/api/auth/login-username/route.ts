import { resolveLoginByUsername, errorResponse } from "@/lib/auth-server";

/**
 * POST /api/auth/login-username
 * Resolves a registered username to its login email so the client can sign in with password.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const expectedRole =
      body.expectedRole === "company" || body.expectedRole === "registrar"
        ? body.expectedRole
        : undefined;

    if (!username) {
      return Response.json({ error: "Please enter your username." }, { status: 400 });
    }

    const resolved = await resolveLoginByUsername(username);
    if (!resolved) {
      return Response.json({ error: "Invalid username or password." }, { status: 401 });
    }

    if (expectedRole && resolved.accountType !== expectedRole) {
      return Response.json(
        {
          error:
            resolved.accountType === "registrar"
              ? "This username belongs to a Registrar account. Please use the Registrar Login."
              : "This username belongs to a Company account. Please use the Company Login.",
        },
        { status: 403 }
      );
    }

    return Response.json({
      ok: true,
      email: resolved.email,
      accountType: resolved.accountType,
    });
  } catch (err) {
    return errorResponse(err, "Could not verify username.");
  }
}