/* Formas de pago públicas. Solo las dos tiendas piloto muestran la cuenta
   corporativa expresamente autorizada por Dirección (20-12-2026).
   No se cobran fondos ni se verifican pagos desde esta página. */
import {getClient,isLive} from './common.js?v=auth-v27';
import {getPaymentOptions} from './payment-data.js?v=29';

const root=document.getElementById('formas-de-pago');
const result=document.getElementById('paymentMethodsPublic');
const ORION_PILOT_STORES=new Set(['cristobal-isidora','la-tienda-isi']);
const ORION_TRANSFER=Object.freeze({
  beneficiary:'ORION HEALTH SpA',
  rut:'78.238.163-6',
  bank:'BCI',
  accountType:'Cuenta corriente',
  accountNumber:'79861479',
  email:'maxilofacialpromas@gmail.com'
});
const msg=s=>{if(result)result.textContent=s;};

function addOrionPaymentDetails(showTransfer){
  if(!root)return;
  root.querySelectorAll('.tgk-orion-payment-details,.tgk-webpay-pending,.tgk-orion-transfer-button').forEach(element=>element.remove());
  if(showTransfer){
    const details=document.createElement('details');
    details.className='tgk-orion-payment-details';
    const summary=document.createElement('summary');
    summary.textContent='🏦 Ver datos de transferencia · ORION HEALTH SpA';
    details.append(summary);
    const intro=document.createElement('p');
    intro.textContent='Datos autorizados para las dos tiendas piloto. Confirma el juguete, monto y disponibilidad con el adulto vendedor antes de transferir.';
    details.append(intro);
    const rows=[
      ['Beneficiario',ORION_TRANSFER.beneficiary],
      ['RUT',ORION_TRANSFER.rut],
      ['Banco',ORION_TRANSFER.bank],
      ['Tipo',ORION_TRANSFER.accountType],
      ['Cuenta',ORION_TRANSFER.accountNumber],
      ['Correo',ORION_TRANSFER.email]
    ];
    const list=document.createElement('dl');
    for(const [label,value] of rows){
      const term=document.createElement('dt'); term.textContent=label;
      const detail=document.createElement('dd'); detail.textContent=value;
      list.append(term,detail);
    }
    details.append(list);
    const qrLabel=document.createElement('p');
    qrLabel.className='tgk-orion-qr-label';
    qrLabel.textContent='📱 Escanea este QR para copiar los datos al banco (no realiza pagos).';
    details.append(qrLabel);
    const qrBox=document.createElement('div');
    qrBox.className='tgk-orion-transfer-qr';
    qrBox.setAttribute('aria-label','QR con datos de transferencia a ORION HEALTH SpA');
    details.append(qrBox);
    const qrPayload=['DATOS PARA TRANSFERENCIA BANCARIA',...rows.map(([label,value])=>label+': '+value)].join('\\n');
    if(typeof window.QRCode==='function'){
      try{
        new window.QRCode(qrBox,{
          text:qrPayload,width:220,height:220,colorDark:'#161129',colorLight:'#ffffff',
          correctLevel:window.QRCode.CorrectLevel.M
        });
      }catch(error){console.error(error);qrBox.textContent='QR no disponible. Usa el botón para copiar los datos.';}
    }else{
      qrBox.textContent='QR no disponible. Usa el botón para copiar los datos.';
    }
    const copy=document.createElement('button');
    copy.type='button';copy.className='tgk-orion-copy';
    copy.textContent='📋 Copiar datos para transferencia';
    const status=document.createElement('span');
    status.className='tgk-orion-copy-status';
    status.setAttribute('role','status');
    copy.addEventListener('click',async()=>{
      const lines=rows.map(([label,value])=>label+': '+value).join('\n');
      try{
        await navigator.clipboard.writeText(lines);
        status.textContent='Datos copiados.';
      }catch(error){
        status.textContent='No fue posible copiarlos automáticamente; puedes seleccionarlos aquí.';
      }
    });
    details.append(copy,status);
    const cta=document.createElement('button');
    cta.type='button';
    cta.className='tgk-orion-transfer-button';
    cta.textContent='🏦 Ver QR y datos para transferir';
    cta.addEventListener('click',()=>{
      details.open=!details.open;
      if(details.open)details.scrollIntoView({behavior:'smooth',block:'nearest'});
    });
    root.append(cta,details);
  }
  const webpay=document.createElement('p');
  webpay.className='tgk-webpay-pending';
  webpay.textContent='💳 Webpay / Transbank: pendiente de habilitar un enlace de cobro verificado para estas tiendas. No se pueden pagar juguetes con tarjeta desde esta página.';
  root.append(webpay);
}

async function start(){
  if(!root||!result)return;
  const slug=root.dataset.storeSlug||new URLSearchParams(location.search).get('slug')||'';
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80){root.hidden=true;return;}
  if(!isLive()){msg('Consulta las condiciones de pago directamente con el adulto responsable.');return;}
  const client=await getClient();
  const {data:shop,error:shopError}=await client.from('storefronts')
    .select('store_id').eq('slug',slug).eq('is_published',true).maybeSingle();
  if(shopError||!shop){root.hidden=true;return;}
  const methods=await getPaymentOptions(client,shop.store_id);
  const options=[
    ['transfer','🏦 Transferencia bancaria'],
    ['cash_on_delivery','💵 Efectivo al entregar'],
    ['arrange_with_adult','🤝 A convenir con el adulto']
  ];
  result.replaceChildren();
  for(const [key,label] of options){
    if(!methods[key])continue;
    const item=document.createElement('span');
    item.className='tgk-public-pay-method';
    item.textContent=label;
    result.append(item);
  }
  if(!result.children.length)msg('Consulta las formas de pago con el adulto responsable.');
  if(ORION_PILOT_STORES.has(slug))addOrionPaymentDetails(methods.transfer===true);
}
start().catch(error=>{
  console.error(error);
  msg('Consulta las formas de pago directamente con el adulto responsable.');
});
