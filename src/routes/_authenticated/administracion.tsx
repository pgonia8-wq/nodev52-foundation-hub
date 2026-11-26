import { createFileRoute, redirect } from '@tanstack/react-router';
import { adminIdentity } from '@/lib/admin/admin.functions';
import { AdminWorkspace } from '@/components/admin/AdminWorkspace';
import { protoHead } from '@/components/proto/AppShell';

export const Route = createFileRoute('/_authenticated/administracion')({
  head: () => ({ meta: [...protoHead('Centro de control privado', 'Gestión administrativa, permisos y auditoría del equipo NODEV52.').meta, { name: 'robots', content: 'noindex,nofollow' }] }),
  loader: async () => {
    const identity = await adminIdentity();
    if (!identity.enabled || identity.role === 'none' || identity.aal !== 'aal2') throw redirect({ to: '/panel' });
    return identity;
  },
  component: Page,
});
function Page() { return <AdminWorkspace initialIdentity={Route.useLoaderData()} />; }