const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase();

export function isAdmin(userEmail: string | undefined): boolean {
  if (!userEmail || !ADMIN_EMAIL) return false;
  return userEmail.trim().toLowerCase() === ADMIN_EMAIL;
}
