/* TGK V3.6: cada tienda controla sus datos de cobro. Nunca reutilizar perfiles de otra familia. */
import {getClient} from './common.js?v=auth-v47';

const fields=['bank_holder','bank_rut','bank_name','bank_account_type','bank_account_number','bank_email','show_bank_data','online_provider','online_payment_url','show_online_payment'];
const blank=()=>({
  bank_holder:'',bank_rut:'',bank_name:'',bank_account_type:'',bank_account_number:'',
  bank_email:'',show_bank_data:false,online_provider:'webpay',
  online_payment_url:'',show_online_payment:false
});
function allowedPaymentLink(raw){
  try{
    const u=new URL(raw);
    return u.protocol==='https:' && ['webpay.cl','www.webpay.cl','mercadopago.cl',
      'www.mercadopago.cl','mercadopago.com','www.mercadopago.com','flow.cl',
      'www.flow.cl','khipu.com','www.khipu.com','khipu.cl','www.khipu.cl'].includes(u.hostname)
      && !u.username && !u.password;
  }catch{return false;}
}
export async function loadProfile(client,storeId){
  if(!client||!storeId)throw new Error('Falta una tienda autenticada.');
  const {data,error}=await client.from('store_payment_profiles').select(fields.join(','))
    .eq('store_id',storeId).maybeSingle();
  if(error)throw error;
  return {...blank(),...(data||{})};
}
export async function saveProfile(client,storeId,values){
  if(!client||!storeId)throw new Error('Falta una tienda autenticada.');
  const d=blank();
  for(const key of fields){
    if(key.startsWith('show_'))d[key]=values[key]===true;
    else d[key]=String(values[key]??'').trim();
  }
  if(d.show_bank_data && (!d.bank_holder||!d.bank_name||!d.bank_account_number))
    throw new Error('Para mostrar una transferencia, completa titular, banco y cuenta.');
  if(d.online_payment_url && !allowedPaymentLink(d.online_payment_url))
    throw new Error('El enlace debe ser HTTPS de Webpay, Mercado Pago, Flow o Khipu.');
  if(d.show_online_payment && !d.online_payment_url)
    throw new Error('Para mostrar el botón, primero ingresa un enlace de cobro válido.');
  const {data,error}=await client.from('store_payment_profiles')
    .upsert({store_id:storeId,...d,updated_at:new Date().toISOString()},{onConflict:'store_id'})
    .select('store_id').single();
  if(error)throw error;
  return data;
}
const form=document.getElementById('storePaymentProfileForm');
if(form){
  const status=document.getElementById('storePaymentProfileStatus');
  let storeId=null,seq=0;
  const msg=(t,bad=false)=>{status.textContent=t;status.style.color=bad?'#aa2a46':'#386653';};
  const getValues=()=>Object.fromEntries(fields.map(name=>[
    name,name.startsWith('show_')?form.elements[name].checked:form.elements[name].value
  ]));
  const fill=profile=>{
    for(const k of fields){
      if(k.startsWith('show_'))form.elements[k].checked=profile[k]===true;
      else form.elements[k].value=profile[k]??'';
    }
  };
  window.addEventListener('tgk:owner-ready',async event=>{
    const next=event.detail?.storeId||null;
    const current=++seq;
    storeId=next;
    form.hidden=!next;
    if(!next){fill(blank());msg('Inicia sesión para configurar los pagos de tu tienda.');return;}
    msg('Cargando medios de cobro propios...');
    try{
      const client=await getClient();
      const profile=await loadProfile(client,next);
      if(current!==seq)return;
      fill(profile);
      msg('Estos datos son exclusivos de esta tienda. Publicarlos es opcional.');
    }catch(error){if(current===seq)msg('Error consultando datos de cobro: '+error.message,true);}
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!storeId)return;
    const button=form.querySelector('button[type="submit"]');
    button.disabled=true;
    try{
      const client=await getClient();
      await saveProfile(client,storeId,getValues());
      msg('✓ Datos de cobro guardados para esta tienda.');
    }catch(error){msg('No fue posible guardar: '+error.message,true);}
    finally{button.disabled=false;}
  });
}
