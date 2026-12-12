// Both values are public HTML settings. Only the release workflow supplies them.
function checked(value: unknown, format: RegExp, name: string): string {
  if (!import.meta.env.PROD || !value) return "";
  if (typeof value !== "string" || !format.test(value)) throw new Error("Invalid " + name);
  return value;
}

export const measurement = checked(import.meta.env.PUBLIC_GA4_ID, /^G-[A-Z0-9]{6,18}$/, "GA4 measurement ID");
export const verification = checked(import.meta.env.PUBLIC_SITE_VERIFICATION, /^[a-zA-Z0-9_-]{12,120}$/, "Search Console verification");
