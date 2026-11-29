import {useQuery} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {formatAmount} from '../../../backend/commercial/pricing';
export function ManualOrders(){
 const q=useQuery({queryKey:['manual-pending'],queryFn:async()=>{const perm=await supabase.rpc('admin_require',{_permission:'subscriptions'});if(perm.error)throw perm.error;const r=await supabase.from('checkout_orders').select('id,provider_kind,provider_mode,total_minor,currency,created_at').in('provider_kind',['spei','cash']).not('manual_instructions','is',null).eq('status','pending').order('created_at').limit(100);if(r.error)throw r.error;return r.data;}});
 return <section className="rounded-xl border p-4"><h2>Conciliación de SPEI y efectivo</h2><p>Confirmación automática por el banco o la red de cobro. Primeras 100 órdenes pendientes, por antigüedad.</p>{q.error&&<p role="alert">{q.error.message}</p>}{q.data?.map(o=><div key={o.id} className="border-t py-2"><p>{o.id} · {o.provider_kind} · {o.provider_mode} · {formatAmount(o.total_minor,o.currency)}</p></div>)}<button onClick={()=>void q.refetch()}>Actualizar</button></section>;
}
