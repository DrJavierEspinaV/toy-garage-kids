/* Toy Garage Kids V4.3 · Solicitudes por tienda y mensajes con folio al confirmar.
   Nunca marca pagos automáticamente: solo el adulto vendedor verifica el abono. */
import {getClient,money} from './common.js?v=auth-v27';

const panel=document.getElementById('tgkOwnerOrdersPanel');
const list=document.getElementById('tgkOwnerOrdersList');
const notice=document.getElementById('tgkOwnerOrdersNotice');
const refresh=document.getElementById('tgkOwnerOrdersRefresh');
let currentStoreId=null,currentStoreSlug=null,currentStoreDisplayName='',paymentUrl='',seq=0;
function buildOwnerMessage(order,kind='confirmed'){
  const lines=Array.isArray(order.items)?order.items:[];
  if(kind==='paid'){
    return [
      '🧸 '+(currentStoreDisplayName||'Mi Tiendita Familiar').toLocaleUpperCase('es-CL')+' · ENTREGA DE PEDIDO',
      '🧾 N.º de pedido: '+order.order_number,
      '¡Hola! Ya verificamos el pago de '+order.order_number+'.',
      'Gracias por tu compra. Coordinemos la entrega del juguete con el adulto responsable.',
      'No compartas direcciones personales ni información de menores.'
    ].join('\n');
  }
  return [
    '🧸 '+(currentStoreDisplayName||'Mi Tiendita Familiar').toLocaleUpperCase('es-CL')+' · PEDIDO CONFIRMADO',
    '🧾 N.º de pedido: '+order.order_number,
    '¡Hola! Confirmamos disponibilidad para:',
    ...lines.map(t=>'• '+String(t.title||'Juguete')+' — '+money(t.price_clp)),
    'TOTAL A PAGAR: '+money(order.total_clp),
    paymentUrl?'💳 Webpay de esta tienda: '+paymentUrl:'El pago se coordina directamente con el adulto vendedor.',
    'Indica el folio al pagar si Webpay permite agregar referencia. Después comparte el comprobante con este mismo folio.',
    'La entrega se coordina entre adultos después de verificar el abono.'
  ].join('\n');
}
function ownerContactLink(contact,message,subject){
  const value=String(contact||'').trim();
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return 'mailto:'+encodeURIComponent(value)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message);
  let digits=value.replace(/\D/g,'');
  // Los celulares chilenos locales (9 dígitos iniciados en 9) requieren +56.
  if(digits.length===9&&digits.startsWith('9'))digits='56'+digits;
  if(digits.length>=9&&digits.length<=15)
    return 'https://wa.me/'+digits+'?text='+encodeURIComponent(message);
  return '';
}
function ownerContactButton(order,kind){
  const message=buildOwnerMessage(order,kind);
  const title=kind==='paid'?'Coordinar entrega':'Confirmación y pago';
  const button=el('button',kind==='paid'?'📦 Copiar mensaje de entrega':'📋 Copiar confirmación y pago','tgk-orion-copy');
  button.type='button';
  button.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(message);say('Mensaje del pedido '+order.order_number+' copiado.');}
    catch{say('No se pudo copiar automáticamente; revisa los datos de la solicitud.');}
  });
  const linkUrl=ownerContactLink(order.guest_contact,message,(currentStoreDisplayName||'Mi Tiendita Familiar')+' · '+title+' · '+order.order_number);
  const controls=[button];
  if(linkUrl){
    const link=el('a',linkUrl.startsWith('mailto:')?'✉️ Enviar por correo':'📲 Enviar por WhatsApp','tgk-owner-order-send');
    link.href=linkUrl;
    if(linkUrl.startsWith('https:')){link.target='_blank';link.rel='noopener noreferrer';}
    controls.unshift(link);
  }
  return controls;
}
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
  paymentUrl='';
  if(currentStoreSlug){
    const {data:payment}=await client.from('store_payment_public')
      .select('online_payment_url').eq('slug',currentStoreSlug).maybeSingle();
    try{
      const parsed=new URL(payment?.online_payment_url||'');
      if(parsed.protocol==='https:' &&
        ['www.webpay.cl','webpay.cl','www.flow.cl','flow.cl',
        'www.mercadopago.cl','mercadopago.cl','www.khipu.cl','khipu.cl'].includes(parsed.hostname))
        paymentUrl=parsed.href;
    }catch{}
  }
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
    if(order.status==='confirmed'||order.status==='paid'){
      for(const control of ownerContactButton(order,order.status==='paid'?'paid':'confirmed'))
        actions.prepend(control);
    }
    card.append(header,date,items);
    if(contact)card.append(contact);
    if(order.status==='confirmed'){
      card.append(el('p','Confirma al comprador el enlace de pago y el folio. No marques pagado hasta comprobar el abono real.','tgk-owner-order-hint'));
    }
    card.append(actions);
    list.append(card);
  }
}
if(panel&&list){
  window.addEventListener('tgk:owner-ready',event=>{
    currentStoreId=event.detail?.storeId||null;
    currentStoreSlug=event.detail?.slug||null;
    currentStoreDisplayName=String(event.detail?.displayName||'').trim();
    panel.hidden=!currentStoreId;
    seq++;
    if(currentStoreId)load().catch(error=>say('Error: '+error.message));
    else{list.replaceChildren();say('Inicia sesión para consultar solicitudes.');}
  });
  refresh?.addEventListener('click',()=>load().catch(error=>say('Error: '+error.message)));
}
