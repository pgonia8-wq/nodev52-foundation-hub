import type { AdminCapability } from '../../backend/admin/permissions';
export type AdminIdentity = { role: 'owner' | 'employee' | 'none'; enabled: boolean; aal: string; permissions: AdminCapability[] };
export const adminSections = ['control', 'users', 'students', 'guardians', 'consents', 'subscriptions', 'curriculum', 'evaluations', 'evidence', 'reports', 'safety', 'devices', 'checkpoints', 'requests', 'audit', 'staff', 'providers'] as const;
export type AdminSection = typeof adminSections[number];
export type AdminCell = string | number | boolean | null | (string | number | boolean | null)[];
export type AdminPage = { rows?: Record<string, AdminCell>[]; total?: number; offset?: number; metrics?: Record<string, number> };