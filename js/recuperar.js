/* Toy Garage Kids V4.1 — recuperación real por correo, sin acceso a datos de otras familias.
 * El usuario abre el correo, regresa a esta página y recién entonces puede cambiar su clave.
 */
const $=id=>document.getElementById(id);
const status=$('recoveryStatus');
const requestForm=$('recoveryRequestForm');
const updateForm=$('recoveryUpdateForm');
const RECOVERY_URL=window.TGK_CONFIG?.authRecoveryRedirectUrl ||
  'https://drjavierespinav.github.io/toy-garage-kids/recuperar.html';
const inputHash=new URLSearchParams(location.hash.slice(1));
const inputQuery=new URLSearchParams(location.search);
const callbackLooksLikeRecovery=inputHash.get('type')==='recovery'||
  inputQuery.get('type')==='recovery';
const hasCallbackError=Boolean(inputHash.get('error')||inputQuery.get('error'));
const hasRecoveryTokens=Boolean(inputHash.get('access_token')&&
  inputHash.get('refresh_token')&&callbackLooksLikeRecovery);
let client=null;
let recoveryVerified=false;
let finished=false;
let busy=false;

function inform(message,kind='info'){
  status.textContent=message;
  status.dataset.kind=kind;
}
function showRecoveryForm(){
  if(finished)return;
  recoveryVerified=true;
  requestForm.hidden=true;
  updateForm.hidden=false;
  inform('Enlace validado. Introduce tu nueva contraseña.','success');
}
function clearCallbackFromAddress(){
  // Nunca conservar tokens temporales de recuperación en la URL visible.
  if(location.hash||location.search){
    history.replaceState(null,'',location.pathname);
  }
}
function explainError(error){
  if(error?.status===429||/rate limit|too many requests/i.test(error?.message||'')){
    return 'Se alcanzó el límite de envíos. Inténtalo más tarde y revisa si ya llegó un correo.';
  }
  return error?.message||'No se pudo completar la solicitud.';
}

requestForm.addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy||!client)return;
  const email=String(requestForm.elements.email.value||'').trim().toLowerCase();
  if(!email||!requestForm.reportValidity())return;
  busy=true;
  requestForm.querySelector('button[type="submit"]').disabled=true;
  inform('Solicitando correo de recuperación…');
  try{
    const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:RECOVERY_URL});
    if(error)throw error;
    // No revelar si el correo tiene una cuenta.
    inform('Si ese correo tiene una cuenta, recibirás un enlace para crear una contraseña nueva. Revisa Recibidos y Spam.','success');
  }catch(error){
    inform('No se pudo solicitar el correo: '+explainError(error),'error');
  }finally{
    busy=false;
    requestForm.querySelector('button[type="submit"]').disabled=false;
  }
});

updateForm.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!client||!recoveryVerified||busy)return;
  if(!updateForm.reportValidity())return;
  const password=String(updateForm.elements.password.value||'');
  const repeat=String(updateForm.elements.confirm.value||'');
  if(password.length<8){inform('Usa una contraseña de al menos 8 caracteres.','error');return;}
  if(password!==repeat){inform('Las contraseñas no coinciden.','error');return;}
  busy=true;
  const submit=updateForm.querySelector('button[type="submit"]');
  submit.disabled=true;
  inform('Guardando la nueva contraseña…');
  try{
    const {error}=await client.auth.updateUser({password});
    if(error)throw error;
    finished=true;
    recoveryVerified=false;
    updateForm.reset();
    updateForm.hidden=true;
    requestForm.hidden=true;
    inform('✅ Contraseña actualizada. Ingresa nuevamente desde Mi Tienda, Comprador o Centro de Control.','success');
    clearCallbackFromAddress();
    // El token de recuperación no se conserva en el navegador.
    const {error:signoutError}=await client.auth.signOut({scope:'local'});
    if(signoutError)console.warn('No fue posible cerrar la sesión temporal de recuperación.');
  }catch(error){
    inform('No se pudo cambiar la contraseña: '+explainError(error),'error');
  }finally{
    busy=false;
    submit.disabled=false;
  }
});

async function start(){
  const cfg=window.TGK_CONFIG;
  if(!cfg?.supabaseUrl||!cfg?.supabasePublishableKey){
    inform('La aplicación no tiene configurada la conexión segura de recuperación.','error');
    return;
  }
  if(hasCallbackError){
    inform('Este enlace de recuperación expiró o no es válido. Solicita uno nuevo desde el formulario.','error');
    clearCallbackFromAddress();
  }
  const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  client=createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{
    auth:{
      persistSession:true,
      detectSessionInUrl:true,
      autoRefreshToken:true,
      storageKey:'tgk-password-recovery-v1',
      flowType:'implicit'
    }
  });
  // Escuchar antes de consultar la sesión; el enlace devuelve un evento PASSWORD_RECOVERY.
  client.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY'&&session){
      showRecoveryForm();
    }
  });
  if(!hasCallbackError&&hasRecoveryTokens){
    const {data,error}=await client.auth.getSession();
    if(error)throw error;
    if(data.session){showRecoveryForm();clearCallbackFromAddress();}
  }
  if(!recoveryVerified&&!hasCallbackError){
    inform('Ingresa tu correo para recibir un enlace de recuperación.','info');
  }
}
start().catch(error=>{
  console.error('Error inicializando recuperación de Toy Garage Kids:',error);
  inform('No se pudo abrir la recuperación. Actualiza la página y solicita un enlace nuevo.','error');
});
