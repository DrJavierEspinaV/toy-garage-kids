/* Toy Garage Kids V3.8 · Listado de solicitudes por tienda.
   Nunca marca pagos automáticamente: solo el adulto vendedor verifica el abono. */
import {getClient,money} from './common.js?v=auth-v27';

const panel=document.getElementById('tgkOwnerOrdersPanel');
const list=document.getElementById('tgkOwnerOrdersList');
const notice=document.getElementById('tgkOwnerOrdersNotice');
const refresh=document.getElementById('tgkOwnerOrdersRefresh');
let currentStoreId=null,seq=0;
const say=message=>{if(notice)notice.textContent=message;};
const el=(tag,value,cls)=>{
  const n=document.createElement(tag);if(value!==undefined)n.textContent=value;
  if(cls)n.className=cls;return n;
};
const statusLabel={requested:'Pendiente de confirmar',confirmed:'Confirmada / pago por verificar',
  paid:'Pago verificado manualmente',cancelled:'Cancelada'};
async function load(){
  if(!panel||!currentStoreId)return;
  const attempt=++seq;
  say('Consultando solicitudes...');
  const client=await getClient();
  const {data,error}=await client.from('tgk_orders')
    .select('id,order_number,total_clp,status,items,created_at,guest_name,guest_contact')
    .eq('store_id',currentStoreId).order('created_at',{ascending:false}).limit(50);
  if(attempt!==seq)return;
  if(error){say('No se pudieron cargar las solicitudes: '+error.message);return;}
  list.replaceChildren();
  if(!data?.length){say('Aún no hay solicitudes numeradas para esta tienda.');return;}
  say('Solicitudes recientes: '+data.length+'. La confirmación y el pago requieren verificación del adulto.');
  for(const order of data){
    const card=el('article',undefined,'tgk-owner-order');
    const header=el('div',undefined,'tgk-owner-order-heading');
    header.append(el('strong',order.order_number),el('span',statusLabel[order.status]||order.status));
    const date=el('p',new Date(order.created_at).toLocaleString('es-CL')+' · '+money(order.total_clp));
    const names=(Array.isArray(order.items)?order.items:[])
      .map(item=>String(item.title||'Juguete')).join(' · ');
    const items=el('p',names,'tgk-owner-order-items');
    const contact=order.guest_contact?el('p',
      '👤 '+(order.guest_name||'Comprador adulto')+' · Contacto: '+order.guest_contact,
      'tgk-owner-order-contact'):null;
    const actions=el('div',undefined,'tgk-owner-order-actions');
    if(contact){
      const copy=el('button','📋 Copiar contacto','tgk-orion-copy');
      copy.type='button';
      copy.addEventListener('click',async()=>{
        try{
          await navigator.clipboard.writeText(order.guest_contact);
          say('Contacto copiado. Úsalo solo para coordinar esta solicitud.');
        }catch{say('No se pudo copiar: selecciona el contacto mostrado.');}
      });
      actions.append(copy);
    }
    const steps=order.status==='requested'?[['confirmed','✓ Confirmar disponibilidad'],['cancelled','✕ Cancelar']]:
      order.status==='confirmed'?[['paid','💳 Marcar pago verificado'],['cancelled','✕ Cancelar']]:[];
    for(const [target,label] of steps){
      const button=el('button',label,'tgk-orion-copy');button.type='button';
      button.addEventListener('click',async()=>{
        const prompt=target==='paid'?
          '¿Confirmaste el abono real en tu cuenta o Transbank para '+order.order_number+'? No basta con un comprobante enviado por el comprador.':
          target==='confirmed'?'¿Confirmas disponibilidad y condiciones con el comprador adulto para '+order.order_number+'?':
          '¿Cancelar solicitud '+order.order_number+'?';
        if(!window.confirm(prompt))return;
        button.disabled=true;
        try{
          const client=await getClient();
          const {error}=await client.rpc('tgk_set_order_status',{
            p_order_id:order.id,p_status:target
          });
          if(error)throw error;
          await load();
        }catch(error){say('Error actualizando '+order.order_number+': '+error.message);button.disabled=false;}
      });
      actions.append(button);
    }
    card.append(header,date,items);if(contact)card.append(contact);card.append(actions);
    list.append(card);
  }
}
if(panel&&list){
  window.addEventListener('tgk:owner-ready',event=>{
    currentStoreId=event.detail?.storeId||null;
    panel.hidden=!currentStoreId;
    seq++;
    if(currentStoreId)load().catch(error=>say('Error: '+error.message));
    else{list.replaceChildren();say('Inicia sesión para consultar solicitudes.');}
  });
  refresh?.addEventListener('click',()=>load().catch(error=>say('Error: '+error.message)));
}
