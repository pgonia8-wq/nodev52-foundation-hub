import { createFileRoute } from "@tanstack/react-router";
import { protoHead } from "@/components/proto/AppShell";
import { AdminLogin } from '@/components/admin/AdminLogin';

export const Route = createFileRoute("/panel")({
  head: () => ({ ...protoHead("Acceso administrativo", "Acceso privado del equipo NODEV52 con verificación en dos pasos."), meta: [...protoHead("Acceso administrativo", "Acceso privado del equipo NODEV52 con verificación en dos pasos.").meta, { name: 'robots', content: 'noindex,nofollow' }] }),
  component: AdminLogin,
});
