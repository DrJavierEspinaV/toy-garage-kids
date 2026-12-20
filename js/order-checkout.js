/* TGK V3.8 — Solicitud con folio emitido por Supabase.
   Requiere comprador adulto confirmado. No reserva ni confirma pagos. */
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
export async function createOrder({slug,toys}){
  if(!Array.isArray(toys)||!toys.length)throw new Error('Selecciona al menos un juguete.');
  const client=await getClient();
  if(!client)throw new Error('No hay conexión a la base de datos.');
  const {data:session,error:authError}=await client.auth.getUser();
  if(authError||!session?.user?.email_confirmed_at)
    throw new Error('Para obtener un folio, inicia sesión con una cuenta de comprador adulto y correo confirmado en «Comprador gratis».');
  const {data:profile,error:profileError}=await client.from('tgk_buyer_profiles')
    .select('adult_declared').eq('user_id',session.user.id).maybeSingle();
  if(profileError)throw profileError;
  if(!profile?.adult_declared)
    throw new Error('Antes de solicitar un pedido, activa el perfil de comprador adulto en «Comprador gratis».');
  const idempotencyKey='tgk-order-attempt:'+slug+':'+toys.map(t=>t.id).sort().join(',');
  let requestId;
  try{requestId=sessionStorage.getItem(idempotencyKey);}catch{}
  if(!requestId){requestId=newRequestId();try{sessionStorage.setItem(idempotencyKey,requestId);}catch{}}
  const {data,error}=await client.rpc('tgk_create_order',{
    p_store_slug:slug,p_toy_ids:toys.map(t=>t.id),p_request_id:requestId
  });
  if(error)throw new Error(error.message||'No se pudo generar el número de solicitud.');
  const order=Array.isArray(data)?data[0]:data;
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
  const warning=text('p','Estado: pendiente de confirmación del adulto vendedor. No reserva los juguetes ni acredita un pago. Confirma disponibilidad y monto antes de pagar.');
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
    root.append(payment,text('p','Escribe el folio en el campo de referencia/comentarios de la pasarela si existe. Si no, comparte el folio y comprobante con el adulto vendedor.'));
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
