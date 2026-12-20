/* Toy Garage Kids V3.6 — medios de pago del operador de CADA tienda.
   No existen cuentas compartidas por defecto ni confirmaciones automáticas de pago. */
import {getClient,isLive} from './common.js?v=auth-v27';
import {getPaymentOptions} from './payment-data.js?v=29';

const root=document.getElementById('formas-de-pago');
const result=document.getElementById('paymentMethodsPublic');
const msg=value=>{if(result)result.textContent=value;};
const permittedDomains=new Set(['webpay.cl','www.webpay.cl','mercadopago.cl',
  'www.mercadopago.cl','mercadopago.com','www.mercadopago.com',
  'flow.cl','www.flow.cl','khipu.com','www.khipu.com','khipu.cl','www.khipu.cl']);
function safePaymentUrl(value){
  try{
    const u=new URL(value);
    return u.protocol==='https:'&&permittedDomains.has(u.hostname)&&!u.username&&!u.password?u.href:null;
  }catch{return null;}
}
function addBankDetails(data){
  if(!data.bank_holder||!data.bank_name||!data.bank_account_number)return;
  const rows=[
    ['Titular',data.bank_holder],['RUT',data.bank_rut],['Banco',data.bank_name],
    ['Tipo',data.bank_account_type],['Cuenta',data.bank_account_number],
    ['Correo',data.bank_email]
  ].filter(([,value])=>Boolean(value));
  const details=document.createElement('details');
  details.className='tgk-orion-payment-details';
  const summary=document.createElement('summary');
  summary.textContent='🏦 Datos de transferencia del adulto vendedor';
  details.append(summary);
  const notice=document.createElement('p');
  notice.textContent='Verifica el monto, la tienda y la disponibilidad con el adulto responsable antes de pagar.';
  details.append(notice);
  const list=document.createElement('dl');
  for(const [name,value] of rows){
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=name;dd.textContent=value;list.append(dt,dd);
  }
  details.append(list);
  const qrLabel=document.createElement('p');
  qrLabel.className='tgk-orion-qr-label';
  qrLabel.textContent='📱 QR informativo de los datos bancarios; NO procesa ni acredita pagos.';
  details.append(qrLabel);
  const qr=document.createElement('div');qr.className='tgk-orion-transfer-qr';
  details.append(qr);
  const text=['DATOS PARA TRANSFERENCIA',...rows.map(([name,value])=>name+': '+value)].join('\n');
  if(typeof window.QRCode==='function'){
    try{new window.QRCode(qr,{text,width:220,height:220,
      colorDark:'#161129',colorLight:'#ffffff',correctLevel:window.QRCode.CorrectLevel.M});}
    catch{qr.textContent='QR no disponible: usa los datos o el botón copiar.';}
  }else qr.textContent='QR no disponible: usa los datos o el botón copiar.';
  const button=document.createElement('button');
  button.type='button';button.className='tgk-orion-copy';
  button.textContent='📋 Copiar datos para transferir';
  const info=document.createElement('span');info.className='tgk-orion-copy-status';
  info.setAttribute('role','status');
  button.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(text);info.textContent='Datos copiados.';}
    catch{info.textContent='Selecciona los datos visibles para copiarlos.';}
  });
  details.append(button,info);
  const toggle=document.createElement('button');toggle.type='button';
  toggle.className='tgk-orion-transfer-button';
  toggle.textContent='🏦 Ver QR y datos para transferir';
  toggle.addEventListener('click',()=>{
    details.open=!details.open;
    if(details.open)details.scrollIntoView({behavior:'smooth',block:'nearest'});
  });
  root.append(toggle,details);
}
function addOnlineLink(data){
  const url=safePaymentUrl(data.online_payment_url);
  if(!url)return;
  const provider={webpay:'Webpay',mercadopago:'Mercado Pago',flow:'Flow',khipu:'Khipu'}[data.online_provider]||'proveedor de pago';
  const box=document.createElement('div');
  box.className='tgk-online-payment-box';
  const link=document.createElement('a');
  link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  link.className='tgk-orion-transfer-button tgk-online-payment-link';
  link.textContent='💳 Pagar con tarjeta · '+provider;
  box.append(link);
  const qrLabel=document.createElement('p');
  qrLabel.className='tgk-online-payment-label';
  qrLabel.textContent='También puedes escanear este QR para abrir el enlace de pago de esta tienda:';
  box.append(qrLabel);
  const qr=document.createElement('div');
  qr.className='tgk-online-payment-qr';
  qr.setAttribute('aria-label','Código QR del enlace de pago de esta tienda');
  box.append(qr);
  if(typeof window.QRCode==='function'){
    try{
      new window.QRCode(qr,{
        text:url,width:190,height:190,colorDark:'#171231',
        colorLight:'#ffffff',correctLevel:window.QRCode.CorrectLevel.M
      });
    }catch(error){
      console.error('No se pudo generar el QR del enlace de pago:',error);
      qr.textContent='QR no disponible. Utiliza el botón Webpay.';
    }
  }else qr.textContent='QR no disponible. Utiliza el botón Webpay.';
  const warning=document.createElement('p');
  warning.className='tgk-webpay-pending';
  warning.textContent='Comprueba la tienda y el monto antes de confirmar el pago en '+provider+'. Toy Garage Kids no verifica automáticamente el abono ni reserva el juguete.';
  box.append(warning);
  root.append(box);
}
async function start(){
  if(!root||!result)return;
  const slug=root.dataset.storeSlug||new URLSearchParams(location.search).get('slug')||'';
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80){root.hidden=true;return;}
  if(!isLive()){msg('Consulta las condiciones de pago con el adulto responsable.');return;}
  const client=await getClient();
  const {data:shop,error:shopError}=await client.from('storefronts').select('store_id')
    .eq('slug',slug).eq('is_published',true).maybeSingle();
  if(shopError||!shop){root.hidden=true;return;}
  const [methodsRes,paymentRes]=await Promise.all([
    getPaymentOptions(client,shop.store_id),
    client.from('store_payment_public').select('*').eq('slug',slug).maybeSingle()
  ]);
  result.replaceChildren();
  const options=[['transfer','🏦 Transferencia bancaria'],
    ['cash_on_delivery','💵 Efectivo al entregar'],['arrange_with_adult','🤝 A convenir con el adulto']];
  for(const [key,label] of options){
    if(!methodsRes[key])continue;
    const item=document.createElement('span');item.className='tgk-public-pay-method';
    item.textContent=label;result.append(item);
  }
  if(!result.children.length)msg('Consulta las formas de pago con el adulto responsable.');
  if(paymentRes.error){
    console.error(paymentRes.error);
    return;
  }
  const profile=paymentRes.data;
  if(profile){
    if(methodsRes.transfer)addBankDetails(profile);
    addOnlineLink(profile);
  }
}
start().catch(error=>{console.error(error);msg('Consulta las formas de pago directamente con el adulto responsable.');});
