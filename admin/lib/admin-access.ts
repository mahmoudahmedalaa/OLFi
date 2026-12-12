/** Server configuration and trusted app metadata only; never user_metadata. */
export function hasAdminAccess(user: { id: string; app_metadata?: Record<string, unknown> }, allowedUserIds = ''): boolean {
  const allowed = allowedUserIds.split(',').map((id) => id.trim()).filter(Boolean);
  return allowed.includes(user.id) || user.app_metadata?.role === 'admin';
}

/** Explicit opt-in for the owner's isolated demo deployment; defaults closed. */
export function isOpenDemoAdmin(value: string | undefined): boolean {
  return value === 'true';
}
