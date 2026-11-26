/** Provider-free administrative capability contract; server/SQL remain authoritative. */
export const adminCapabilities = ['control', 'users', 'academia', 'subscriptions', 'evaluations', 'safety', 'infrastructure', 'audit', 'export', 'providers', 'staff'] as const;
export type AdminCapability = typeof adminCapabilities[number];
export function canAdmin(role: string, active: boolean, aal: string, grants: readonly string[], permission: AdminCapability): boolean {
  if (!active || aal !== 'aal2' || !['owner', 'employee'].includes(role)) return false;
  if (role === 'owner') return true;
  if (permission === 'staff') return false;
  return grants.includes(permission);
}
export function validCapabilities(values: readonly string[]): boolean {
  return values.every(value => adminCapabilities.some(capability => capability === value)) && new Set(values).size === values.length;
}