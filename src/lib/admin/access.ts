import { redirect } from '@tanstack/react-router';
import { adminIdentity } from './admin.functions';
import { canAdmin, type AdminCapability } from '../../../backend/admin/permissions';
/** Protected-page authorization only; database RPCs/policies independently authorize every operation. */
export async function requireAdminPage(permission: AdminCapability) {
  const identity = await adminIdentity();
  if (!canAdmin(identity.role, identity.enabled, identity.aal, identity.permissions, permission)) throw redirect({ to: '/panel' });
  return identity;
}