/**
 * The company's login Gmail must be new to Robin and different from the registrar's own email.
 * Returns a plain-language problem, or null when the email can be used.
 * (Same checks the old single-file registrar page did, shared by "Add" and "Edit".)
 */
export async function checkCompanyEmail(email: string, ownEmail?: string | null): Promise<string | null> {
  const clean = email.trim().toLowerCase();
  if (ownEmail && clean === ownEmail.toLowerCase()) {
    return "The company email must be different from your own registrar account email.";
  }
  try {
    const res = await fetch("/api/auth/check-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: clean }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return json.error ?? "That email can't be used for a company account.";
  } catch {
    return "Could not check the company email. Please try again.";
  }
  return null;
}
