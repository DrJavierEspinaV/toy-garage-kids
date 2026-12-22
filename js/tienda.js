import {createOrder,showOrderResult} from './order-checkout.js?v=46-nombres';
/* Toy Garage Kids · V2.0: catálogo público independiente, navegación y consultas.
 * No se realizan pagos, reservas ni ofertas reales.
 * Cada carrito se guarda únicamente bajo el identificador de su propia tienda.
 */
import {getClient,isLive,money,safeImageUrl,categories,grades,statuses,copyText} from './common.js?v=multi16';

const $=id=>document.getElementById(id);
const slug=(new URLSearchParams(location.search).get('slug')||'').trim().toLowerCase();
const validSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
let store=null, toys=[],cart=[],category='Todas',query='',order='newest';
let toastTimer=null;
const cartKey='tgk-selection-v2:'+slug;

function node(tag,cls,value){
 const element=document.createElement(tag);
 if(cls)element.className=cls;
 if(value!==undefined)element.textContent=String(value);
 return element;
}
function notify(message){
 const toast=$('familyPublicToast');toast.textContent=message;
 if(toastTimer)clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{toast.textContent='';},4000);
}
function error(message){
 $('publicStore').hidden=true;
 const box=$('storeError');box.hidden=false;box.replaceChildren(node('h2','',message),node('p','','Comprueba el enlace del catálogo o pide ayuda al adulto que lo compartió.'));
}
function put(ids){
 cart=[...new Set(ids)].filter(id=>toys.some(t=>t.id===id && t.status==='available' && t.sale_mode!=='battle'));
 resetOrderView();
 try{localStorage.setItem(cartKey,JSON.stringify(cart));}catch{/* navegadores privados */}
 $('basketCount').textContent=cart.length;
 renderCart();
}
function loadCart(){
 let stored=[];
 try{const value=JSON.parse(localStorage.getItem(cartKey)||'[]');if(Array.isArray(value))stored=value.filter(x=>typeof x==='string');}catch{}
 put(stored);
}
function visibleToys(){
 const term=query.toLocaleLowerCase('es');
 const filtered=toys.filter(t=>(category==='Todas'||t.category===category) &&
  [t.title,t.description,t.category].some(x=>String(x||'').toLocaleLowerCase('es').includes(term)));
 filtered.sort((a,b)=>order==='cheap'?a.price-b.price:order==='expensive'?b.price-a.price:
   order==='name'?a.title.localeCompare(b.title,'es'):(new Date(b.created_at||0)-new Date(a.created_at||0)));
 return filtered;
}
function imageFor(t){
 const shell=node('div','card-visual');
 const src=safeImageUrl(t.photos?.[0]);
 if(src){const img=node('img','family-public-photo');img.src=src;img.alt='Fotografía de '+t.title;img.loading='lazy';shell.append(img);}
 else shell.append(node('span','family-public-placeholder',t.emoji||categories[t.category]||'🧸'));
 const badge=node('span','status-badge'+(t.status==='available'?'':' '+t.status),
    t.status==='available'?(t.sale_mode==='battle'?'⚡ BATTLE':'● DISPONIBLE'):(statuses[t.status]||t.status).toUpperCase());
 shell.append(badge);
 shell.append(node('span','grade-badge','NIVEL '+(t.grade||'B')));
 if(t.status==='sold')shell.append(node('span','toy-sold-ribbon','😢 VENDIDO'));
 return shell;
}
function renderFilters(){
 const el=$('categoryFilters');el.replaceChildren();
 const available=['Todas',...Object.keys(categories).filter(c=>toys.some(t=>t.category===c))];
 for(const c of available){
   const b=node('button','filter-pill',(c==='Todas'?'✨':categories[c]||'⭐')+' '+c);
   b.type='button';b.dataset.category=c;b.setAttribute('aria-pressed',String(category===c));
   b.addEventListener('click',()=>{category=c;renderFilters();renderCatalogue();});
   el.append(b);
 }
}
function renderCatalogue(){
 const filtered=visibleToys(),root=$('catalogGrid');root.replaceChildren();
 $('catalogCounter').textContent=filtered.length+' FICHAS';
 $('catalogEmpty').hidden=filtered.length>0;
 for(const t of filtered){
  const card=node('article','toy-card grade-'+(t.grade||'B')+(t.status==='sold'?' is-sold':''));
  card.append(imageFor(t));
  const body=node('div','card-body');
  body.append(node('div','type-label',(categories[t.category]||'⭐')+' '+t.category.toUpperCase()),node('h3','',t.title));
  body.append(node('span','family-product-kind',t.product_kind==='creacion'?'🎨 Creación familiar':'♻️ Juguete reutilizado'));
  body.append(node('p','card-desc',String(t.description||'Juguete en busca de una nueva aventura').slice(0,120)));
  const foot=node('div','card-bottom');
  const price=node('div','card-price');
  price.append(node('small','',t.sale_mode==='battle'?'PRECIO DE SALIDA':'PRECIO'),node('span','',money(t.sale_mode==='battle'?(t.battle_base??t.price):t.price)));
  foot.append(price);body.append(foot);
  const actions=node('div','family-public-card-actions');
  const detail=node('button','family-detail-button','🔎 Ver ficha');detail.type='button';detail.addEventListener('click',()=>openToy(t.id));actions.append(detail);
  if(t.status==='available'&&t.sale_mode!=='battle'){
   const add=node('button','family-add-button',cart.includes(t.id)?'✓ En selección':'🎒 Agregar');
   add.type='button';add.addEventListener('click',()=>addToy(t.id));actions.append(add);
  }else{
   if(t.sale_mode==='battle'){
    const link=node('a','family-detail-button','⚡ Ver Battle');link.href=new URL('./battle.html?slug='+encodeURIComponent(slug)+'&toy='+encodeURIComponent(t.id),location.href).href;actions.append(link);
   }else actions.append(node('span','family-public-unavailable',statuses[t.status]||'No disponible'));
  }
  body.append(actions);card.append(body);root.append(card);
 }
}
function renderBattle(){
 const root=$('familyBattlePreview');root.replaceChildren();
 const featured=toys.filter(t=>t.sale_mode==='battle'&&t.status==='available').slice(0,3);
 if(!featured.length){
  root.append(node('div','family-public-battle-empty','🏆 Todavía no hay juguetes en Battle. El adulto vendedor puede activar las primeras subastas.'));
  return;
 }
 for(const t of featured){
  const card=node('div','battle-card');
  card.append(node('div','battle-toy',t.emoji||'⚡'));
  const details=node('div');details.append(node('span','battle-demo-label','⚡ BATTLE ARENA'),node('h3','',t.title),
    node('p','','Precio de salida orientativo · '+(grades[t.grade]||'Usado')),node('strong','',money(t.battle_base??t.price)));
  const link=node('a','tgk-battle-link','⚡ Entrar a Battle');link.href=new URL('./battle.html?slug='+encodeURIComponent(slug)+'&toy='+encodeURIComponent(t.id),location.href).href;details.append(link);
  card.append(details);root.append(card);
 }
}
function addToy(id){
 const t=toys.find(x=>x.id===id);
 if(!t||t.status!=='available'||t.sale_mode==='battle'){notify('Este juguete no puede seleccionarse ahora.');return;}
 if(!cart.includes(id))put([...cart,id]);
 else notify('Este juguete ya está en tu selección.');
 if(cart.includes(id))notify('🎒 '+t.title+' agregado a tu selección.');
 renderCatalogue();
 const dialog=$('toyDialog');if(dialog.open)dialog.close();
}
function openToy(id){
 const t=toys.find(x=>x.id===id);if(!t)return;
 const dialog=$('toyDialog'),root=$('toyDialogBody');root.replaceChildren();
 $('toyDialogTitle').textContent=t.title;
 const sources=(t.photos||[]).map(safeImageUrl).filter(Boolean);
 if(sources.length){
  const img=node('img','family-public-detail-photo');img.src=sources[0];img.alt='Foto de '+t.title;root.append(img);
  if(sources.length>1){
   let i=0;const next=node('button','family-secondary','Ver siguiente fotografía →');
   next.type='button';next.addEventListener('click',()=>{i=(i+1)%sources.length;img.src=sources[i];img.alt='Foto '+(i+1)+' de '+t.title;});
   root.append(next);
  }
 } else root.append(node('div','family-public-no-photo',t.emoji||'🧸'));
 root.append(node('p','family-public-detail-info',t.description||'Sin descripción adicional'));
 root.append(node('p','family-public-detail-info','Origen: '+(t.product_kind==='creacion'?'Creación familiar':'Juguete reutilizado')+' · Tipo: '+t.category+' · Conservación: '+(grades[t.grade]||'Sin especificar')));
 if(t.condition_note)root.append(node('p','family-public-detail-info','Observaciones: '+t.condition_note));
 root.append(node('p','family-public-detail-info','Estado: '+(statuses[t.status]||t.status)));
 root.append(node('strong','family-public-detail-price',money(t.sale_mode==='battle'?(t.battle_base??t.price):t.price)));
 if(t.status==='available'&&t.sale_mode!=='battle'){
   const action=node('button','action action-primary','🎒 Agregar a mi selección');
   action.type='button';action.addEventListener('click',()=>addToy(t.id));root.append(action);
 }else root.append(node('p','family-public-detail-info',t.sale_mode==='battle'?'⚡ Ingresa a Battle Arena para conocer si la subasta está abierta.':'Este juguete no está disponible para solicitar.'));
 if(t.sale_mode==='battle'){
  const link=node('a','tgk-battle-link','⚡ Entrar a Battle Arena');
  link.href=new URL('./battle.html?slug='+encodeURIComponent(slug)+'&toy='+encodeURIComponent(t.id),location.href).href;
  root.append(link);
 }
 dialog.showModal();
}
function renderCart(){
 const root=$('basketContent');root.replaceChildren();
 const selected=cart.map(id=>toys.find(t=>t.id===id)).filter(Boolean);
 if(!selected.length)root.append(node('p','empty-state','Tu selección está vacía. Elige un juguete de esta tienda.'));
 for(const t of selected){
  const row=node('div','family-public-cart-item');
  const info=node('div');info.append(node('strong','',t.title),node('p','',money(t.price)));
  const remove=node('button','','Quitar');remove.type='button';remove.setAttribute('aria-label','Quitar '+t.title);
  remove.addEventListener('click',()=>{put(cart.filter(id=>id!==t.id));renderCatalogue();});
  row.append(info,remove);root.append(row);
 }
 if(selected.length){
  const total=selected.reduce((sum,t)=>sum+Number(t.price||0),0);
  const row=node('div','family-public-cart-item');
  row.append(node('strong','','TOTAL REFERENCIAL'),node('strong','',money(total)));root.append(row);
 }
 $('createOrderBtn').disabled=!selected.length;
}
async function main(){
 if(!validSlug.test(slug)||slug.length>80)return error('El enlace de esta tienda no es válido.');
 if(!isLive())return error('La tienda no está disponible en este momento.');
 const client=await getClient();
 const {data:shop,error:shopError}=await client.from('storefronts')
  .select('store_id,slug,display_name,logo_url,tagline,contact_whatsapp,theme_preset')
  .eq('slug',slug).eq('is_published',true).maybeSingle();
 if(shopError||!shop)return error('Esta tienda no está publicada o no existe.');
 const {data:items,error:itemsError}=await client.from('toys')
  .select('id,title,description,condition_note,price,status,category,product_kind,grade,photos,emoji,sale_mode,battle_base,created_at')
  .eq('store_id',shop.store_id).neq('status','hidden').order('created_at',{ascending:false});
 if(itemsError)return error('No se pudo cargar el inventario de esta familia.');
 store=shop;toys=items||[];
 document.body.dataset.theme=['galaxia','caramelo','menta','sol','oceano'].includes(shop.theme_preset)?shop.theme_preset:'galaxia';
 $('publicStore').hidden=false;$('storeError').hidden=true;
 document.title=store.display_name+' · Toy Garage Kids';
 $('publicTitle').textContent=store.display_name;
 $('storeHeaderTitle').textContent=store.display_name;
 $('storeFooterTitle').textContent='🧸 '+store.display_name;
 $('publicTagline').textContent=store.tagline||'¡Cada juguete merece una nueva aventura!';
 const logo=safeImageUrl(store.logo_url);
 const headerImg=$('storeHeaderLogo'),headerFallback=$('storeHeaderFallback');
 const heroImg=$('publicLogo');
 function showBrandFallback(){
   headerImg.hidden=true;
   headerImg.removeAttribute('src');
   headerFallback.hidden=false;
 }
 if(logo){
   headerImg.onload=()=>{headerImg.hidden=false;headerFallback.hidden=true;};
   headerImg.onerror=showBrandFallback;
   headerImg.src=logo;
   heroImg.src=logo;
   heroImg.hidden=false;
 }else{
   showBrandFallback();
   heroImg.hidden=true;
 }
 $('publicTotal').textContent=toys.length;
 $('publicAvailable').textContent=toys.filter(t=>t.status==='available'&&t.sale_mode!=='battle').length;
 $('publicBattles').textContent=toys.filter(t=>t.sale_mode==='battle'&&t.status==='available').length;
 $('searchInput').addEventListener('input',e=>{query=e.target.value.trim();renderCatalogue();});
 $('sortSelect').addEventListener('change',e=>{order=e.target.value;renderCatalogue();});
 $('basketBtn').addEventListener('click',()=>{$('basketDialog').showModal();});
 $('closeBasket').addEventListener('click',()=>$('basketDialog').close());
 $('closeToy').addEventListener('click',()=>$('toyDialog').close());
 for(const dialogId of ['basketDialog','toyDialog']){
  const d=$(dialogId);d.addEventListener('click',event=>{
   if(event.target===d)d.close();
  });
 }
 loadCart();renderFilters();renderCatalogue();renderBattle();
}
main().catch(e=>{console.error(e);error('Error al cargar el catálogo de esta familia.');});


// TGK V4.2: solicitudes numeradas abiertas a adultos sin crear cuenta.
function resetOrderView(){
  const button=$('createOrderBtn');
  if(button){button.disabled=false;button.textContent='🧾 Generar folio y preparar WhatsApp';}
  const result=$('orderResult');if(result){result.replaceChildren();result.className='tgk-order-result';}
}
let generatingFamilyOrder=false;
$('createOrderBtn').addEventListener('click',async()=>{
  if(generatingFamilyOrder||!store)return;
  const selected=cart.map(id=>toys.find(t=>t.id===id))
    .filter(t=>t&&t.status==='available'&&t.sale_mode==='fixed');
  const root=$('orderResult'),button=$('createOrderBtn');
  if(!selected.length){root.textContent='Primero agrega juguetes disponibles a tu selección.';return;}
  generatingFamilyOrder=true;button.disabled=true;root.textContent='Registrando solicitud numerada...';
  try{
    const order=await createOrder({slug:store.slug,toys:selected,
      name:$('guestName').value,contact:$('guestContact').value,
      adultConfirmed:$('guestAdultConfirm').checked,website:$('guestWebsite').value
    });
    showOrderResult(root,order,store.display_name,{sellerPhone:store.contact_whatsapp||'',catalogueUrl:location.href.split('#')[0]});
    button.textContent='✓ Folio registrado';
  }catch(error){
    console.error(error);root.replaceChildren();
    const p=document.createElement('p');p.textContent=error?.message||'No se pudo registrar el pedido.';root.append(p);
    // No se exige registro: ante un error el adulto puede corregir el formulario y reintentar.
    button.disabled=false;
  }finally{generatingFamilyOrder=false;}
});
