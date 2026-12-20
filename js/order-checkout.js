/* TGK V4.2 — Solicitud con folio para comprador invitado adulto, sin cuenta.
   Contacto privado para el vendedor. No reserva ni confirma pagos automáticamente. */
import {getClient,money} from './common.js?v=auth-v27';

const bankDomains=new Set(['www.webpay.cl','webpay.cl','www.mercadopago.cl','mercadopago.cl',
  'www.mercadopago.com','mercadopago.com','www.flow.cl','flow.cl','www.khipu.com','khipu.com','www.khipu.cl','khipu.cl']);
function validLink(value){
  try{const u=new URL(value);return u.protocol==='https:'&&bankDomains.has(u.hostname)&&!u.username&&!u.password?u.href:null;}
  catch{return null;}
}
function text(tag,value,css){
  const el=document.createElement(tag);
  el.textContent=value;
  if(css)el.className=css;
  return el;
}
function newRequestId(){
  if(!globalThis.crypto?.randomUUID)throw new Error('Tu navegador no permite generar identificadores seguros. Actualiza Chrome o Edge.');
  return crypto.randomUUID();
}
// No se exige cuenta: el adulto declara su responsabilidad y proporciona un dato
// de contacto accesible únicamente para el vendedor propietario de la tienda.
export async function createOrder({slug,toys,name,contact,adultConfirmed,website='' }){
  if(!Array.isArray(toys)||!toys.length)throw new Error('Selecciona al menos un juguete.');
  if(adultConfirmed!==true)throw new Error('La solicitud debe enviarla un adulto responsable.');
  const value=String(contact||'').trim();
  const email=/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(value);
  const phone=/^\+?[0-9() .\-]{9,25}$/.test(value)&&
    /^[0-9]{9,15}$/.test(value.replace(/[^0-9]/g,''));
  if(!email&&!phone)throw new Error('Escribe un correo o un WhatsApp válido para coordinar la compra.');
  const client=await getClient();
  if(!client)throw new Error('No hay conexión a la base de datos.');
  const idempotencyKey='tgk-order-attempt:'+slug+':'+toys.map(t=>t.id).sort().join(',');
  let requestId;
  try{requestId=sessionStorage.getItem(idempotencyKey);}catch{}
  if(!requestId){requestId=newRequestId();try{sessionStorage.setItem(idempotencyKey,requestId);}catch{}}
  const {data,error}=await client.functions.invoke('tgk-guest-checkout',{body:{
    slug,toyIds:toys.map(t=>t.id),requestId,
    name:String(name||'').trim(),contact:value,adultConfirmed:true,website
  }});
  if(error){
    let message='No pudimos registrar tu solicitud. Intenta nuevamente.';
    try{
      const details=await error.context?.json?.();
      if(details?.error)message=details.error;
    }catch{}
    throw new Error(message);
  }
  const order=data;
  if(!order?.order_number)throw new Error('El servidor no confirmó el folio de solicitud.');
  const {data:payment,error:paymentError}=await client.from('store_payment_public')
    .select('online_payment_url,online_provider').eq('slug',slug).maybeSingle();
  if(paymentError)console.warn('No se pudo consultar enlace de pago:',paymentError);
  return { ...order,items:(Array.isArray(order.items)?order.items.map(t=>({title:String(t.title||'Juguete'),price:Number(t.price_clp)||0})):toys.map(t=>({title:t.title,price:t.price}))),
    paymentUrl:validLink(payment?.online_payment_url),paymentProvider:payment?.online_provider||'webpay' };
}
/* La consulta de WhatsApp siempre parte de un folio PERSISTIDO, jamás de un carrito suelto. */
export function buildOrderInquiry(order,storeName,catalogueUrl){
  return [
    '🧸 '+String(storeName||'Mi Tiendita Familiar').trim().toLocaleUpperCase('es-CL')+' · SOLICITUD DE COMPRA',
    'Tienda: '+storeName,
    '🧾 N.º DE PEDIDO: '+order.order_number,
    '',
    'Juguetes:',
    ...order.items.map(t=>'• '+t.title+' — '+money(t.price)),
    'TOTAL: '+money(order.total_clp),
    catalogueUrl?'Catálogo: '+catalogueUrl:'',
    '',
    'Hola, soy el adulto comprador. ¿Puedes confirmar disponibilidad y estado de los juguetes?',
    'Cuando confirmes, envíame el enlace de pago de esta tienda y coordinamos la entrega.',
    'El pedido todavía no está pagado ni reservado.'
  ].filter(Boolean).join('\n');
}
export function whatsappLink(message,phone=''){
  const digits=String(phone||'').replace(/[^0-9]/g,'');
  return 'https://wa.me/'+(digits?digits:'')+'?text='+encodeURIComponent(message);
}
export function showOrderResult(root,order,storeName,{sellerPhone='',catalogueUrl=''}={}){
  root.replaceChildren();
  root.className='tgk-order-success';
  const heading=text('h3','🧾 Pedido '+order.order_number);
  const info=text('p',storeName+' · Total registrado: '+money(order.total_clp));
  const warning=text('p','Solicitud recibida. Paso siguiente: envía este número al vendedor por WhatsApp. Espera la confirmación de disponibilidad ANTES de pagar.');
  const message=buildOrderInquiry(order,storeName,catalogueUrl);
  const next=text('p','PASO 2 · Enviar solicitud al vendedor','tgk-order-next-heading');
  const link=text('a','📲 Enviar pedido '+order.order_number+' por WhatsApp');
  link.className='tgk-order-whatsapp';
  link.href=whatsappLink(message,sellerPhone);
  link.target='_blank';
  link.rel='noopener noreferrer';
  const nextNote=text('p',sellerPhone
    ?'Se abrirá WhatsApp del adulto vendedor con el folio y la lista. Debes pulsar Enviar para completar la consulta.'
    :'Se abrirá WhatsApp con el texto y folio preparado. Elige el adulto vendedor como destinatario y pulsa Enviar.',
    'tgk-order-help');
  const copy=text('button','📋 Copiar pedido completo y folio');
  copy.type='button';
  copy.className='tgk-orion-copy';
  const copied=text('span','');
  copied.setAttribute('role','status');
  copy.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(message);
      copied.textContent='✓ Pedido y folio copiados. Compártelos con el vendedor.';
    }catch{
      copied.textContent='No se pudo copiar automáticamente. Conserva el número visible.';
    }
  });
  root.append(heading,info,warning,next,link,nextNote,copy,copied);
  if(order.paymentUrl){
    const payNote=text('p',
      'Una vez que el vendedor confirme disponibilidad, podrás pagar mediante el enlace Webpay de esta tienda. No transfieras antes de recibir su confirmación.',
      'tgk-order-help');
    root.append(payNote);
  }
}
