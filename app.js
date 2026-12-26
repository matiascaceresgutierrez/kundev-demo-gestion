'use strict';
const KEY='kundev-demo-gestion-v1';
const clp=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n);
const int=n=>new Intl.NumberFormat('es-CL').format(n);
const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const daysAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return localDate(d)};
const dayLabel=s=>new Date(s+'T12:00:00').toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const demoSellers={matias:'Matías Cáceres',esteban:'Esteban Monsalvez',jose:'José Le Blanc',juan:'Juan Meneses'};
const digitalOrigins=['Tienda online','WhatsApp','Redes sociales','Marketplace','Otro canal digital'];
function signedInSeller(){try{return demoSellers[sessionStorage.getItem('kundev-demo-login-v1')]||''}catch{return ''}}
const salesChannel=s=>s.channel==='Presencial'||s.channel==='Digital'?s.channel:'Sin registro';
const salesOrigin=s=>salesChannel(s)==='Digital'?(s.digitalOrigin||'Origen sin registro'):salesChannel(s)==='Presencial'?(s.seller||'Vendedor sin registro'):'Sin registro';
const salesGroups=sales=>Array.from(sales.reduce((m,s)=>{const channel=salesChannel(s),origin=salesOrigin(s),key=JSON.stringify([channel,origin]);const g=m.get(key)||{channel,origin,count:0,units:0,value:0};g.count++;g.units+=s.qty;g.value+=total(s);m.set(key,g);return m},new Map()).values()).sort((a,b)=>b.value-a.value);
const id=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random();
function seed(){
 const p=[
 ['P001','Cemento 25 kg','Construcción',64,15,4600,6290],['P002','Pintura blanca 4 L','Pinturas',9,12,11900,18990],['P003','Tornillos caja 100 u.','Ferretería',118,25,2900,4990],['P004','Guantes de seguridad','Protección',5,10,1900,3990],['P005','Disco de corte 4½”','Herramientas',32,10,950,1990],['P006','Broca metal 8 mm','Herramientas',47,12,2300,4590],['P007','Silicona transparente','Ferretería',0,8,2300,3990],['P008','Rodillo de pintura','Pinturas',23,8,2900,5490],['P009','Lente de protección','Protección',40,12,1400,2790],['P010','Cinta de medir 5 m','Herramientas',75,15,3900,6990]
 ].map(([id,name,category,stock,min,cost,price])=>({id,name,category,stock,min,cost,price}));
 const qty=[[3,7,4],[2,5,3],[4,2,8],[2,7,5],[6,4,5],[8,3,4],[5,2,4]];
 const sales=[];qty.forEach((items,i)=>items.forEach((q,j)=>{const x=p[(i*2+j*3)%p.length];sales.push({id:'V'+(sales.length+1).toString().padStart(4,'0'),date:daysAgo(6-i),productId:x.id,name:x.name,qty:q,price:x.price,cost:x.cost,customer:['Mostrador','Cliente empresa','Mostrador'][j],channel:(i+j)%3===0?'Digital':'Presencial',seller:(i+j)%3===0?'':Object.values(demoSellers)[(i+j)%4],digitalOrigin:(i+j)%3===0?digitalOrigins[(i+j)%4]:'',recordedBy:'Datos de demostración'})}));
 const movements=[{id:'M0001',date:daysAgo(2),productId:'P001',name:p[0].name,type:'Entrada',qty:25,note:'Recepción proveedor'},{id:'M0002',date:daysAgo(1),productId:'P002',name:p[1].name,type:'Salida',qty:3,note:'Ajuste de inventario'},...sales.map(s=>({id:'M-'+s.id,date:s.date,productId:s.productId,name:s.name,type:'Venta',qty:s.qty,note:s.id}))];
 p.push({id:'P011',name:'Llave ajustable 12″',category:'Herramientas',stock:18,min:5,cost:8900,price:13990},{id:'P012',name:'Adhesivo cerámico 25 kg',category:'Construcción',stock:24,min:8,cost:5200,price:8290});
 return {products:p,sales,movements,historyStart:daysAgo(6),cashEntries:sampleCash(daysAgo(6))};
}
function sampleCash(start){const offset=n=>{const d=new Date(start+'T12:00:00');d.setDate(d.getDate()+n);return localDate(d)};return [
 {id:'E-DEMO-01',date:offset(1),kind:'expense',category:'Compra de inventario',description:'Demo: reposición proveedor',amount:115000},
 {id:'E-DEMO-02',date:offset(2),kind:'expense',category:'Operación',description:'Demo: transporte y despacho',amount:28000},
 {id:'E-DEMO-03',date:offset(4),kind:'expense',category:'Operación',description:'Demo: servicios y suministros',amount:18500}
 ].filter(x=>x.date<=localDate())}
let db;try{db=JSON.parse(localStorage.getItem(KEY))||seed()}catch{db=seed()}
if(!db.historyStart)db.historyStart=[...db.sales,...db.movements].map(x=>x.date).sort()[0]||localDate();
if(!Array.isArray(db.cashEntries))db.cashEntries=sampleCash(db.historyStart);
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch{}}
save();let current='dashboard',query='',statusFilter='all',salesChannelFilter='all',salesOriginFilter='all';let toastTimer;
const $=s=>document.querySelector(s);
function notify(s){$('#toast').textContent=s;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3300)}
const activeProducts=()=>db.products.filter(p=>!p.deletedAt);
const sellable=p=>!!p&&!p.deletedAt&&p.available!==false;
const status=p=>p.deletedAt?'Eliminado':p.available===false?'No disponible':p.stock===0?'Agotado':p.stock<=p.min?'Stock bajo':'Disponible';
const badge=p=>'<span class="badge '+(p.deletedAt||p.available===false?'inactive':p.stock===0?'none':p.stock<=p.min?'low':'ok')+'">'+status(p)+'</span>';
const total=s=>s.qty*s.price;
const sortNewest=(a,b)=>b.date.localeCompare(a.date);
const recentSales=()=>[...db.sales].reverse().sort(sortNewest);
const categoryTotals=()=>Object.entries(db.sales.reduce((acc,s)=>{const cat=db.products.find(p=>p.id===s.productId)?.category||'Otros';acc[cat]=(acc[cat]||0)+total(s);return acc},{})).sort((a,b)=>b[1]-a[1]);
function moneyShort(n){return n>=1000?'$'+Math.round(n/1000)+'k':clp(n)}
function head(title,desc,buttons=''){return '<div class="heading"><div><h1>'+title+'</h1><p>'+desc+'</p></div><div class="actions">'+buttons+'</div></div>'}
const btn=(label,action,primary=false)=>'<button class="btn '+(primary?'primary':'')+'" onclick="'+action+'">'+label+'</button>';
function card(title,desc,body,action=''){return '<article class="card"><div class="panel-head"><div><h2>'+title+'</h2><p>'+desc+'</p></div>'+action+'</div>'+body+'</article>'}
function kpi(label,number,small){return '<article class="card kpi"><div class="label">'+label+'</div><div class="number">'+number+'</div><small>'+small+'</small></article>'}
function chart(){const dates=Array.from({length:7},(_,i)=>daysAgo(6-i));const values=dates.map(d=>db.sales.filter(s=>s.date===d).reduce((t,s)=>t+total(s),0));const max=Math.max(1,...values);return '<div class="chart" role="img" aria-label="Ventas últimos siete días: '+dates.map((d,i)=>dayLabel(d)+' '+clp(values[i])).join(', ')+'">'+dates.map((d,i)=>'<div class="baritem"><span class="barvalue">'+moneyShort(values[i])+'</span><div class="bar" style="height:'+Math.max(1,values[i]/max*90)+'%"></div></div>').join('')+'</div><div class="chartlabels">'+dates.map(d=>'<span>'+dayLabel(d)+'</span>').join('')+'</div>'}
function table(headers,rows){return '<div class="tablewrap"><table class="table"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'+(!rows.length?'<p class="empty">No hay registros que coincidan.</p>':'')}
function row(cells){return '<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>'}
function channelBadge(s){const ch=salesChannel(s);return '<span class="badge '+(ch==='Digital'?'digital':ch==='Presencial'?'ok':'inactive')+'">'+esc(ch)+'</span>'}
function salesTable(sales){return table(['Venta','Fecha','Producto','Cantidad','Cliente','Canal','Vendedor / origen','Total'],sales.map(s=>row([esc(s.id),dayLabel(s.date),esc(s.name),int(s.qty),esc(s.customer),channelBadge(s),esc(salesOrigin(s))+(salesChannel(s)==='Digital'&&s.digitalReference?'<small>'+esc(s.digitalReference)+'</small>':''),'<strong>'+clp(total(s))+'</strong>'])))}
function salesGroupsTable(sales){return table(['Canal','Vendedor / origen','Ventas','Unidades','Ingresos'],salesGroups(sales).map(g=>row([esc(g.channel),esc(g.origin),int(g.count),int(g.units),clp(g.value)])))}
function filteredSales(){return recentSales().filter(s=>(salesChannelFilter==='all'||salesChannel(s)===salesChannelFilter)&&(salesOriginFilter==='all'||salesOrigin(s)===salesOriginFilter))}
function setSalesChannel(v){salesChannelFilter=v;salesOriginFilter='all';render()}
function setSalesOrigin(v){salesOriginFilter=v;render()}

function renderDashboard(){
 const low=activeProducts().filter(p=>sellable(p)&&p.stock<=p.min).sort((a,b)=>a.stock-b.stock),today=db.sales.filter(s=>s.date===localDate()),last=db.sales.filter(s=>s.date>=daysAgo(6)),sum=last.reduce((t,s)=>t+total(s),0),units=activeProducts().reduce((t,p)=>t+p.stock,0);
 return head('Resumen de operaciones','Estado de su negocio en una sola vista.',btn('Registrar venta',"openSale()",true)+btn('Nuevo movimiento',"openMovement()"))+
 '<div class="grid kpis">'+kpi('Ventas de hoy',clp(today.reduce((t,s)=>t+total(s),0)),today.length+' operaciones registradas')+kpi('Ventas últimos 7 días',clp(sum),last.length+' ventas en el período')+kpi('Unidades en inventario',int(units),activeProducts().length+' productos distintos')+kpi('Alertas de inventario',int(low.length),low.filter(p=>p.stock===0).length+' productos agotados')+'</div>'+
 '<div class="grid two">'+card('Evolución de ventas','Ingresos registrados en los últimos 7 días',chart(),btn('Reportes',"go('reportes')"))+card('Stock que requiere atención','Productos en o bajo su punto de reposición',low.length?'<div class="alert-list">'+low.slice(0,6).map(p=>'<div class="stockrow"><div><b>'+esc(p.name)+'</b><small>Mínimo: '+p.min+' u. · '+esc(p.id)+'</small></div><div>'+badge(p)+' <strong>'+p.stock+' u.</strong></div></div>').join('')+'</div>':'<p class="empty">Todos los productos tienen saldo suficiente.</p>',btn('Reponer',"openMovement()"))+'</div>'+
 card('Últimas ventas','Movimientos comerciales recientes',salesTable(recentSales().slice(0,5)),btn('Ver ventas',"go('ventas')"));
}
function renderInventory(){
 const q=query.toLowerCase(),active=activeProducts(),archived=db.products.filter(p=>p.deletedAt);
 const matches=p=>(p.name+' '+p.id+' '+p.category).toLowerCase().includes(q);
 const list=(statusFilter==='deleted'?archived:active).filter(p=>matches(p)&&(statusFilter==='all'||statusFilter==='deleted'||(statusFilter==='low'&&sellable(p)&&p.stock<=p.min)||(statusFilter==='ok'&&sellable(p)&&p.stock>0)||(statusFilter==='unavailable'&&p.available===false)));
 const options=[['all','Todos los activos'],['ok','Disponibles para venta'],['low','Requieren reposición'],['unavailable','No disponibles'],['deleted','Eliminados (historial)']];
 const controls=p=>p.deletedAt?'<span class="muted-text">Solo historial</span>':'<div class="product-actions"><button class="textbtn" data-move="'+esc(p.id)+'">Mover</button><button class="textbtn" data-edit="'+esc(p.id)+'">Editar</button><button class="textbtn '+(p.available===false?'':'availability-btn')+'" data-availability="'+esc(p.id)+'">'+(p.available===false?'Reactivar':'No disponible')+'</button><button class="textbtn danger-btn" data-delete="'+esc(p.id)+'">Eliminar</button></div>';
 return head('Inventario','Gestione existencias, precios, disponibilidad y altas o bajas.',btn('Registrar movimiento',"openMovement()")+btn('Nuevo producto',"openProduct()",true))+
 '<div class="grid kpis">'+kpi('Productos',int(active.length),'Referencias activas · '+active.filter(p=>p.available===false).length+' no disponibles')+kpi('Unidades físicas',int(active.reduce((s,p)=>s+p.stock,0)),'Incluye stock no disponible')+kpi('Valor a costo',clp(active.reduce((s,p)=>s+p.stock*p.cost,0)),'Saldo de inventario')+kpi('Por reponer',int(active.filter(p=>sellable(p)&&p.stock<=p.min).length),'Alerta por stock mínimo')+'</div>'+
 '<article class="card"><div class="panel-head"><div><h2>Catálogo de productos</h2><p>'+list.length+' de '+(statusFilter==='deleted'?archived.length:active.length)+' productos'+(statusFilter==='deleted'?' eliminados':' activos')+'</p></div>'+btn('Exportar CSV',"exportInventory()")+'</div><div class="filters"><input aria-label="Buscar producto" placeholder="Buscar por nombre, SKU o categoría" id="search" value="'+esc(query)+'"><select id="statusFilter" aria-label="Filtrar por estado">'+options.map(([v,t])=>'<option value="'+v+'" '+(statusFilter===v?'selected':'')+'>'+t+'</option>').join('')+'</select></div><div id="inventoryTable">'+table(['Producto','Categoría','Stock','Mínimo','Precio venta','Estado','Acción'],list.map(p=>row(['<strong>'+esc(p.name)+'</strong><small>'+esc(p.id)+(p.deletedAt?' · Baja '+esc(p.deletedAt):'')+'</small>',esc(p.category),int(p.stock),int(p.min),clp(p.price),badge(p),controls(p)])))+'</div><p class="report-note">No disponible: bloquea ventas sin alterar existencias. Eliminar: retira el producto del catálogo y conserva sus registros históricos.</p></article>';
}
function toggleAvailability(productId){
 const p=activeProducts().find(x=>x.id===productId);if(!p)return;
 p.available=p.available===false;
 save();render();notify(p.available?'Producto reactivado':'Producto marcado como no disponible. Stock conservado.');
}
function deleteProduct(productId){
 const p=activeProducts().find(x=>x.id===productId);if(!p)return;
 const originalStock=p.stock;
 modal('Eliminar producto','Esta acción retira '+p.name+' del catálogo. Las ventas y movimientos históricos se mantienen.', 
 '<div class="full note-panel" style="margin:0">'+(originalStock?'El producto tiene <strong>'+int(originalStock)+' unidades</strong> por '+clp(originalStock*p.cost)+' a costo. Al confirmar, se registrará una salida por baja de todo el stock; no es un egreso de caja.':'No tiene existencias. Se conservará el historial asociado al SKU.')+'</div>'+fld('Motivo de la baja','reason','text','','required maxlength="100"',true),
 d=>{const reason=d.reason.trim();if(!reason)throw Error('Indique el motivo de la baja.');if(p.deletedAt)throw Error('El producto ya está eliminado.');if(p.stock>0){db.movements.push({id:id(),date:localDate(),productId:p.id,name:p.name,type:'Salida',qty:p.stock,note:'Baja de producto: '+reason});p.stock=0}p.deletedAt=localDate();p.available=false;p.deleteReason=reason;notify('Producto eliminado del catálogo; historial conservado.')},'Confirmar eliminación');
}

function renderSales(){
 const all=recentSales(),s=filteredSales(),totalValue=s.reduce((t,x)=>t+total(x),0),origins=[...new Set(all.filter(x=>salesChannelFilter==='all'||salesChannel(x)===salesChannelFilter).map(salesOrigin))].sort((a,b)=>a.localeCompare(b,'es'));
 const channelOptions=[['all','Todos los canales'],['Presencial','Presencial'],['Digital','Digital'],['Sin registro','Sin registro (histórico)']];
 const options=(items,selected)=>items.map(([v,t])=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(t)+'</option>').join('');
 const filters='<div class="filters sales-filters"><label>Canal<select aria-label="Filtrar ventas por canal" onchange="setSalesChannel(this.value)">'+options(channelOptions,salesChannelFilter)+'</select></label><label>Vendedor / origen<select aria-label="Filtrar ventas por vendedor u origen" onchange="setSalesOrigin(this.value)">'+options([['all','Todos'],...origins.map(v=>[v,v])],salesOriginFilter)+'</select></label></div>';
 return head('Ventas','Gestione ventas, quién realizó cada operación y sus canales digitales.',btn('Exportar CSV',"exportSales()")+btn('Registrar venta',"openSale()",true))+
 '<div class="grid kpis">'+kpi('Ventas registradas',int(all.length),'Todas las operaciones')+kpi('Ingresos presenciales',clp(all.filter(x=>salesChannel(x)==='Presencial').reduce((t,x)=>t+total(x),0)),'Ventas asignadas a vendedores')+kpi('Ingresos digitales',clp(all.filter(x=>salesChannel(x)==='Digital').reduce((t,x)=>t+total(x),0)),'Ventas de canales digitales')+kpi('Ingresos totales',clp(all.reduce((t,x)=>t+total(x),0)),'Incluye ventas históricas sin registro')+'</div>'+
 '<article class="card monthly-section"><div class="panel-head"><div><h2>Historial de ventas</h2><p>'+s.length+' de '+all.length+' ventas · '+clp(totalValue)+' en la selección</p></div></div>'+filters+salesTable(s)+'<p class="report-note">Las ventas anteriores sin atribución se mantienen como Sin registro. Las ventas digitales llevan origen, no vendedor.</p></article>'+
 card('Desempeño por vendedor y canal digital','Operaciones, unidades e ingresos según filtros aplicados',salesGroupsTable(s));
}

function renderMovements(){return head('Movimientos de stock','Trazabilidad de entradas, salidas y ventas.',btn('Registrar movimiento',"openMovement()",true))+card('Historial de inventario','Todas las operaciones registradas en la demo.',table(['Fecha','Producto','Tipo','Cantidad','Referencia'],[...db.movements].reverse().sort(sortNewest).map(m=>row([dayLabel(m.date),esc(m.name),'<span class="badge '+(m.type==='Entrada'?'ok':'low')+'">'+esc(m.type)+'</span>','<strong class="'+(m.type==='Entrada'?'pos':'neg')+'">'+(m.type==='Entrada'?'+':'−')+int(m.qty)+'</strong>',esc(m.note)]))))}
function renderReports(){return renderMonthlyReport()}
function go(view){current=view;query='';statusFilter='all';salesChannelFilter='all';salesOriginFilter='all';render();window.scrollTo({top:0})}
function render(){document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===current);b.setAttribute('aria-current',b.dataset.view===current?'page':'false')});$('#view').innerHTML=({dashboard:renderDashboard,inventario:renderInventory,ventas:renderSales,movimientos:renderMovements,reportes:renderReports}[current])()+'<div class="footnote">KUNDEV · Demo independiente, datos ficticios y almacenamiento en este navegador. No procesa pagos ni emite documentos tributarios. <button class="textbtn" onclick="confirmReset()">Restablecer datos</button></div>';
 if(current==='inventario'){const inp=$('#search');inp.addEventListener('input',e=>{query=e.target.value;const pos=e.target.selectionStart;render();$('#search').focus();$('#search').setSelectionRange(pos,pos)});$('#statusFilter').addEventListener('change',e=>{statusFilter=e.target.value;render()});document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>openMovement(b.dataset.move));document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openProduct(b.dataset.edit));document.querySelectorAll('[data-availability]').forEach(b=>b.onclick=()=>toggleAvailability(b.dataset.availability));document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteProduct(b.dataset.delete))}
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>go(b.dataset.view));
let activeFocus;
const fld=(label,name,type='text',value='',extra='',full=false)=>'<label class="'+(full?'full':'')+'">'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
function sel(label,name,options,selected='',full=false){return '<label class="'+(full?'full':'')+'">'+label+'<select name="'+name+'" required>'+options.map(([v,t])=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'}
function modal(title,desc,fields,onSubmit,label='Guardar'){activeFocus=document.activeElement;$('#modalTitle').textContent=title;$('#modalDesc').textContent=desc;$('#fields').innerHTML=fields;$('#error').textContent='';$('#saveBtn').textContent=label;$('#dialog').hidden=false;$('#modalForm').oninput=null;$('#modalForm').onchange=null;$('#modalForm').onsubmit=e=>{e.preventDefault();try{onSubmit(Object.fromEntries(new FormData(e.target)));closeModal();save();render()}catch(err){$('#error').textContent=err.message}};$('#fields').querySelector('input,select')?.focus()}
function closeModal(){$('#dialog').hidden=true;activeFocus?.focus()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#dialog').hidden)closeModal()});
$('#dialog').addEventListener('click',e=>{if(e.target.id==='dialog')closeModal()});
const prodOptions=()=>activeProducts().map(p=>[p.id,p.name+' · '+p.stock+' u.']);
const requireQty=x=>{let n=Number(x);if(!Number.isInteger(n)||n<=0)throw Error('Ingrese una cantidad entera mayor que cero.');return n}
function openProduct(productId){const p=activeProducts().find(x=>x.id===productId),edit=!!p;if(productId&&!p){notify('Producto eliminado.');return}modal(edit?'Editar producto':'Nuevo producto','Complete la información del producto.',fld('SKU','sku','text',p?.id||'','required maxlength="30" '+(edit?'readonly':''))+fld('Categoría','category','text',p?.category||'','required maxlength="60"')+fld('Nombre del producto','name','text',p?.name||'','required maxlength="80"',true)+fld('Costo unitario (CLP)','cost','number',p?.cost??'','required min="0" step="1"')+fld('Precio de venta (CLP)','price','number',p?.price??'','required min="1" step="1"')+(!edit?fld('Stock inicial','stock','number',0,'required min="0" step="1"'):'')+fld('Stock mínimo','min','number',p?.min??0,'required min="0" step="1"'),d=>{const sku=d.sku.trim(),name=d.name.trim(),cat=d.category.trim();if(!sku||!name||!cat)throw Error('Complete SKU, nombre y categoría.');if(!edit&&db.products.some(x=>x.id.toLowerCase()===sku.toLowerCase()))throw Error('El SKU ya existe.');const v={id:sku,name,category:cat,cost:Number(d.cost),price:Number(d.price),stock:edit?p.stock:Number(d.stock),min:Number(d.min)};if(![v.cost,v.price,v.stock,v.min].every(n=>Number.isSafeInteger(n)&&n>=0)||v.price<=0)throw Error('Revise los valores numéricos.');if(edit)Object.assign(p,v);else{v.createdAt=localDate();db.products.push(v);if(v.stock)db.movements.push({id:id(),date:localDate(),productId:v.id,name:v.name,type:'Entrada',qty:v.stock,note:'Stock inicial'})}notify(edit?'Producto actualizado':'Producto creado')})}
function openMovement(productId){if(!activeProducts().length){notify('Agregue primero un producto');return}modal('Registrar movimiento','Actualice el saldo de un producto, con su motivo.',sel('Producto','productId',prodOptions(),productId,true)+sel('Tipo de movimiento','type',[['Entrada','Entrada de stock'],['Salida','Salida / ajuste']])+fld('Cantidad','qty','number',1,'required min="1" step="1"')+fld('Motivo / referencia','note','text','','required maxlength="120"',true),d=>{const p=db.products.find(x=>x.id===d.productId),q=requireQty(d.qty);if(!p||p.deletedAt)throw Error('Producto eliminado o no válido.');if(d.type==='Salida'&&q>p.stock)throw Error('Stock insuficiente: disponible '+p.stock+' unidades.');p.stock+=(d.type==='Entrada'?q:-q);db.movements.push({id:id(),date:localDate(),productId:p.id,name:p.name,type:d.type,qty:q,note:d.note.trim()});notify('Movimiento registrado. Nuevo stock: '+p.stock+' u.')},'Registrar')}
function openSale(){
 const options=activeProducts().filter(p=>sellable(p)&&p.stock>0).map(p=>[p.id,p.name+' · '+clp(p.price)+' · '+p.stock+' u.']);
 if(!options.length){notify('No hay productos disponibles para venta.');return}
 const sellers=Object.values(demoSellers).map(n=>[n,n]),defaultSeller=signedInSeller();
 modal('Registrar venta','La venta actualiza el inventario, el canal y los reportes.',
 sel('Producto','productId',options,'',true)+fld('Cantidad','qty','number',1,'required min="1" step="1"')+fld('Cliente (opcional)','customer','text','Mostrador','maxlength="80"')+
 sel('Canal de venta','channel',[['Presencial','Presencial / tienda física'],['Digital','Compra por canal digital']],'Presencial',true)+
 '<div class="full" id="sellerField">'+sel('Vendedor','seller',[...sellers,['Otro vendedor','Otro vendedor']],defaultSeller,true)+'</div>'+
 '<div class="full" id="otherSellerField" hidden>'+fld('Nombre del vendedor','otherSeller','text','','maxlength="80"',true)+'</div>'+
 '<div class="full" id="originField" hidden>'+sel('Origen digital','digitalOrigin',digitalOrigins.map(n=>[n,n]),'',true)+'</div>'+
 '<div class="full" id="digitalReferenceField" hidden>'+fld('Referencia digital (opcional)','digitalReference','text','','maxlength="100" placeholder="Ej. pedido #105 o tienda"',true)+'</div>'+
 '<div class="full" id="saleTotal" style="padding:12px;background:#f4f7f7;border-radius:7px;color:#163344;font-weight:650"></div>',
 d=>{
  const p=db.products.find(x=>x.id===d.productId),q=requireQty(d.qty);
  if(!sellable(p))throw Error('Producto no disponible para venta.');
  if(q>p.stock)throw Error('Stock insuficiente. Disponible: '+(p?.stock||0)+' u.');
  if(!['Presencial','Digital'].includes(d.channel))throw Error('Seleccione el canal de venta.');
  const seller=d.channel==='Presencial'?(d.seller==='Otro vendedor'?(d.otherSeller||'').trim():d.seller):'';
  if(d.channel==='Presencial'&&(!seller||(d.seller!=='Otro vendedor'&&!Object.values(demoSellers).includes(seller))))throw Error('Indique quién realizó la venta.');
  const origin=d.channel==='Digital'?d.digitalOrigin:'';
  if(d.channel==='Digital'&&!digitalOrigins.includes(origin))throw Error('Seleccione el origen digital.');
  const code='V'+String(db.sales.length+1).padStart(4,'0');
  db.sales.push({id:code,date:localDate(),productId:p.id,name:p.name,qty:q,price:p.price,cost:p.cost,customer:d.customer.trim()||'Mostrador',channel:d.channel,seller,digitalOrigin:origin,digitalReference:d.channel==='Digital'?(d.digitalReference||'').trim():'',recordedBy:signedInSeller()});
  p.stock-=q;db.movements.push({id:id(),date:localDate(),productId:p.id,name:p.name,type:'Venta',qty:q,note:code});salesChannelFilter='all';salesOriginFilter='all';notify('Venta registrada por '+clp(q*p.price));
 },'Confirmar venta');
 const form=$('#modalForm');
 function update(){
  const digital=form.elements.channel.value==='Digital',other=!digital&&form.elements.seller.value==='Otro vendedor';
  $('#sellerField').hidden=digital;form.elements.seller.disabled=digital;
  $('#originField').hidden=!digital;form.elements.digitalOrigin.disabled=!digital;
  $('#digitalReferenceField').hidden=!digital;form.elements.digitalReference.disabled=!digital;
  $('#otherSellerField').hidden=!other;form.elements.otherSeller.disabled=!other;form.elements.otherSeller.required=other;
  const p=db.products.find(x=>x.id===form.elements.productId.value),q=Number(form.elements.qty.value)||0;
  $('#saleTotal').textContent='Total: '+clp((p?.price||0)*q)+' · Disponible: '+(p?.stock||0)+' u.';
 }
 form.oninput=update;form.onchange=update;update();
}

function csv(name,rows){const quote=x=>'"'+(typeof x==='number'?String(x):String(x??'').replace(/^[=+@-]/,"'$&")).replace(/"/g,'""')+'"';const blob=new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),500);notify('Archivo CSV preparado')}
function exportSales(){csv('kundev-demo-ventas.csv',[['ID','Fecha','SKU','Producto','Cantidad','Precio','Total','Cliente','Canal','Vendedor','Origen digital','Referencia digital','Registrado por'],...(current==='ventas'?filteredSales():recentSales()).map(s=>[s.id,s.date,s.productId,s.name,s.qty,s.price,total(s),s.customer,salesChannel(s),salesChannel(s)==='Presencial'?salesOrigin(s):'',salesChannel(s)==='Digital'?salesOrigin(s):'',s.digitalReference||'',s.recordedBy||''])])}
function exportInventory(){csv('kundev-demo-inventario.csv',[['SKU','Producto','Categoría','Stock','Mínimo','Costo','Precio','Estado'],...(statusFilter==='deleted'?db.products.filter(p=>p.deletedAt):activeProducts()).map(p=>[p.id,p.name,p.category,p.stock,p.min,p.cost,p.price,status(p)])])}
function confirmReset(){if(confirm('¿Restablecer la demo? Se perderán las operaciones creadas en este navegador.')){db=seed();save();go('dashboard');notify('Demo restablecida')}}
$('#today').textContent=new Date().toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'});render();
