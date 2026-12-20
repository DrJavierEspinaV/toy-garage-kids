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
  const email=/^[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}$/.test(value);
  const phone=/^\\+?[0-9() .\\-]{9,25}$/.test(value)&&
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
  return { ...order,items:toys.map(t=>({title:t.title,price:t.price})),
    paymentUrl:validLink(payment?.online_payment_url),paymentProvider:payment?.online_provider||'webpay' };
}
export function showOrderResult(root,order,storeName){
  root.replaceChildren();
  root.className='tgk-order-success';
  const heading=text('h3','🧾 Solicitud registrada · '+order.order_number);
  const info=text('p',storeName+' · Total referencial registrado: '+money(order.total_clp));
  const warning=text('p','Estado: solicitud recibida. El vendedor puede contactarte para confirmar disponibilidad y entrega. No es una reserva ni un pago acreditado.');
  const reference='Solicitud '+order.order_number+' · '+storeName+' · '+money(order.total_clp);
  const copy=text('button','📋 Copiar folio y total');
  copy.type='button';copy.className='tgk-orion-copy';
  const copied=text('span','');
  copied.setAttribute('role','status');
  copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(reference);copied.textContent='✓ Datos copiados.';}
    catch{copied.textContent='Copia el número de solicitud que aparece arriba.';}
  });
  root.append(heading,info,warning,copy,copied);
  if(order.paymentUrl){
    const payment=text('a','💳 Abrir '+(order.paymentProvider==='webpay'?'Webpay':'enlace de pago')+' de la tienda');
    payment.className='tgk-orion-transfer-button tgk-online-payment-link';
    payment.href=order.paymentUrl;payment.target='_blank';payment.rel='noopener noreferrer';
    root.append(text('p','Antes de pagar, confirma la disponibilidad con el adulto vendedor. En Webpay escribe el folio como referencia si existe ese campo; de lo contrario, comparte el folio y comprobante con el vendedor.'),payment);
  }
  const summary=['SOLICITUD '+order.order_number,'Tienda: '+storeName,
    ...order.items.map(t=>'• '+t.title+' — '+money(t.price)),
    'Total referencial: '+money(order.total_clp),
    'Pendiente de confirmación del vendedor. ¿Podemos acordar disponibilidad y entrega?'].join('\n');
  const share=text('button','📩 Copiar solicitud para enviarla al vendedor');
  share.type='button';share.className='tgk-orion-copy';
  const note=text('span','');note.setAttribute('role','status');
  share.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(summary);note.textContent='✓ Mensaje copiado. Envíalo al adulto responsable.';}
    catch{note.textContent='No se pudo copiar. Utiliza el folio visible.';}
  });
  root.append(share,note);
}
