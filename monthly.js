'use strict';
let reportMonth=localDate().slice(0,7);
const monthName=m=>new Date(m+'-15T12:00:00').toLocaleDateString('es-CL',{month:'long',year:'numeric'});
const sumBy=(a,f)=>a.reduce((s,x)=>s+f(x),0);
function monthData(month){
 const start=month+'-01',n=new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate();
 const end=month+'-'+String(n).padStart(2,'0'),cut=end>localDate()?localDate():end;
 const within=x=>x.date>=start&&x.date<=cut;
 const sales=db.sales.filter(within),cash=db.cashEntries.filter(within),income=cash.filter(x=>x.kind==='income'),expenses=cash.filter(x=>x.kind==='expense');
 const rev=sumBy(sales,total),other=sumBy(income,x=>x.amount),out=sumBy(expenses,x=>x.amount),cogs=sumBy(sales,x=>x.qty*x.cost);
 const op=sumBy(expenses.filter(x=>x.category==='Operación'),x=>x.amount),purchases=sumBy(expenses.filter(x=>x.category==='Compra de inventario'),x=>x.amount),gross=rev-cogs;
 const stockKnown=cut>=db.historyStart&&cut>=start;
 const products=stockKnown?db.products.filter(p=>!p.createdAt||p.createdAt<=cut).map(p=>{
  const later=db.movements.filter(m=>m.productId===p.id&&m.date>cut);
  const delta=sumBy(later,m=>m.type==='Entrada'?m.qty:-m.qty);
  const stock=p.stock-delta, units=sumBy(sales.filter(s=>s.productId===p.id),s=>s.qty);
  const last=db.sales.filter(s=>s.productId===p.id&&s.date<=cut).map(s=>s.date).sort().at(-1)||'';
  return {...p,stock,units,last,value:stock*p.cost};
 }):[];
 const inventoryValid=stockKnown&&products.every(p=>p.stock>=0);
 const frozen=inventoryValid?products.filter(p=>p.stock>0&&p.units===0).sort((a,b)=>b.value-a.value):[];
 const stockValue=inventoryValid?sumBy(products,p=>p.value):null, frozenValue=inventoryValid?sumBy(frozen,p=>p.value):null;
 const weeks=[];for(let d=1;d<=Number(cut.slice(-2));d+=7){const from=month+'-'+String(d).padStart(2,'0'),to=month+'-'+String(Math.min(d+6,Number(cut.slice(-2)))).padStart(2,'0');const inRange=x=>x.date>=from&&x.date<=to;weeks.push({label:dayLabel(from)+'–'+dayLabel(to),in:sumBy(sales.filter(inRange),total)+sumBy(income.filter(inRange),x=>x.amount),out:sumBy(expenses.filter(inRange),x=>x.amount)})}
 const ranking=Object.values(sales.reduce((a,x)=>{const k=x.productId;a[k]??={name:x.name,qty:0,value:0};a[k].qty+=x.qty;a[k].value+=total(x);return a},{})).sort((a,b)=>b.value-a.value);
 return {month,start,cut,end,sales,cash,income,expenses,rev,other,out,cogs,op,purchases,gross,net:rev+other-out,operating:gross-op,inventoryValid,products,frozen,stockValue,frozenValue,weeks,ranking,partial:start<db.historyStart||cut<end};
}
const amt=x=>x===null?'Sin datos':clp(x);
function moneyLine(label,v){return '<div class="metricline"><span>'+esc(label)+'</span><strong class="amount">'+amt(v)+'</strong></div>'}
function flowChart(d){const max=Math.max(1,...d.weeks.flatMap(w=>[w.in,w.out]));return '<div class="flowlegend"><span>Ingresos</span><span>Egresos</span></div><div class="flowbars">'+d.weeks.map(w=>'<div class="flowday"><span>'+w.label+'</span><div class="flowtracks"><div class="flowtrack"><i style="width:'+w.in/max*65+'%"></i><span>'+clp(w.in)+'</span></div><div class="flowtrack out"><i style="width:'+w.out/max*65+'%"></i><span>'+clp(w.out)+'</span></div></div></div>').join('')+'</div>'}
function reportWarning(d){return 'Datos ficticios. Ventas consideradas cobradas al contado. '+(d.partial?'Período parcial: historial de inventario desde '+db.historyStart+'; corte '+d.cut+'. ':'Corte al '+d.cut+'. ')+(d.inventoryValid?'Stock reconstruido con movimientos registrados y valorizado al costo unitario actual.':'No hay inventario histórico confiable para este corte.')}
function renderMonthlyReport(){
 const d=monthData(reportMonth),notes=reportWarning(d);
 return head('Informe mensual de gestión','Seleccione el mes y descargue sus indicadores ejecutivos.',btn('Registrar movimiento de caja','openCash()',true)+btn('Descargar PDF','exportMonthlyPDF()')+btn('Descargar Excel','exportMonthlyXLSX()',true)+btn('CSV (datos)','exportMonthlyCSV()'))+
 '<div class="card monthbar"><label>Mes del informe<input id="reportMonth" type="month" value="'+esc(reportMonth)+'" max="'+localDate().slice(0,7)+'" onchange="changeReportMonth(this.value)"></label><p class="periodtext"><b>'+esc(monthName(reportMonth))+'</b> · '+esc(d.start)+' al '+esc(d.cut)+' · '+(d.partial?'Corte parcial':'Mes completo')+'</p></div><div class="note-panel">'+esc(notes)+'</div>'+
 '<div class="grid kpis">'+kpi('Ingresos de caja',clp(d.rev+d.other),'Ventas cobradas + otros ingresos')+kpi('Egresos de caja',clp(d.out),'Pagos registrados')+kpi('Flujo neto',clp(d.net),'Ingresos menos egresos')+kpi('Stock congelado',amt(d.frozenValue),d.inventoryValid?d.frozen.length+' SKU sin ventas en el período':'Sin histórico válido')+'</div>'+
 '<div class="grid two">'+card('Flujo semanal de caja','Ingresos y egresos del período',flowChart(d))+card('Estado de flujo','No incluye saldo inicial de caja',moneyLine('Cobros por ventas',d.rev)+moneyLine('Otros cobros registrados',d.other)+moneyLine('Compras de inventario pagadas',d.purchases)+moneyLine('Gastos operacionales pagados',d.op)+moneyLine('Otros egresos',d.out-d.purchases-d.op)+moneyLine('Flujo neto del período',d.net))+'</div>'+
 '<div class="grid two">'+card('Rentabilidad','Resultado estimado de la operación',moneyLine('Ventas',d.rev)+moneyLine('Costo de mercadería vendida',d.cogs)+moneyLine('Margen bruto',d.gross)+moneyLine('Gastos operacionales pagados',d.op)+moneyLine('Resultado operativo estimado',d.operating)+'<p class="report-note">Margen bruto: '+(d.rev?(100*d.gross/d.rev).toFixed(1)+'%':'Sin ventas')+'. No es utilidad contable ni incluye impuestos, depreciación o devengos. Las compras de stock no se vuelven a descontar del resultado.</p>')+
 card('Inventario al corte','Capital comprometido en existencias',moneyLine('Valor total a costo',d.stockValue)+moneyLine('Valor sin rotación en el período',d.frozenValue)+moneyLine('Valor con ventas en el período',d.inventoryValid?d.stockValue-d.frozenValue:null)+'<p class="report-note">'+(d.inventoryValid?'Stock congelado = existencias positivas sin ventas registradas entre el inicio y el corte del período. Representa '+(d.stockValue?(100*d.frozenValue/d.stockValue).toFixed(1):'0')+'% del valor de existencias. No implica obsolescencia.':'No calculable: el corte precede al historial disponible o el saldo reconstruido es inconsistente.')+'</p>')+'</div>'+
 '<div class="monthly-section">'+card('Stock congelado por producto','Ordenado por capital inmovilizado al costo actual',d.inventoryValid?table(['SKU / producto','Unidades','Última venta registrada','Valor a costo'],d.frozen.map(p=>row(['<strong>'+esc(p.name)+'</strong><small>'+esc(p.id)+'</small>',int(p.stock),esc(p.last||'Sin registro'),clp(p.value)]))):'<p class="empty">No disponible para el mes seleccionado.</p>')+'</div>'+
 '<div class="monthly-section">'+card('Movimientos de caja registrados','Los movimientos de stock no se consideran pagos automáticamente.',table(['Fecha','Tipo','Categoría','Concepto','Monto','Acción'],[...d.cash].sort(sortNewest).map(x=>row([esc(x.date),x.kind==='income'?'Ingreso':'Egreso',esc(x.category),esc(x.description),'<strong class="'+(x.kind==='income'?'pos':'neg')+'">'+clp(x.amount)+'</strong>','<button class="textbtn cash-delete" data-cash-id="'+esc(x.id)+'" onclick="deleteCash(this.dataset.cashId)">Eliminar</button>']))))+'</div>'+
 '<div class="monthly-section">' +card('Ventas por vendedor y canal','Las ventas digitales se agrupan por origen; los registros históricos sin atribución se mantienen separados.',salesGroupsTable(d.sales))+'</div>'+card('Ranking de productos vendidos','Por ingresos del mes',table(['Producto','Unidades','Ingresos'],d.ranking.map(x=>row([esc(x.name),int(x.qty),clp(x.value)]))));
}
function changeReportMonth(value){if(/^\d{4}-\d{2}$/.test(value)&&value<=localDate().slice(0,7)&&Number(value.slice(5,7))>=1&&Number(value.slice(5,7))<=12){reportMonth=value;render()}}
function openCash(){
 const defaultDate=reportMonth===localDate().slice(0,7)?localDate():reportMonth+'-01';
 modal('Registrar movimiento de caja','Registre cobros y pagos efectivos. Las ventas ya se contabilizan como cobradas en esta demo.',
 sel('Tipo','kind',[['expense','Egreso / pago'],['income','Otro ingreso / cobro']])+fld('Fecha','date','date',defaultDate,'required max="'+localDate()+'"')+
 sel('Categoría','category',[['Operación','Gasto operacional'],['Compra de inventario','Compra de inventario pagada'],['Otros egresos','Otros egresos']],'',true)+fld('Concepto / referencia','description','text','','required maxlength="100"',true)+fld('Monto (CLP)','amount','number','','required min="1" step="1"',true),d=>{
 const amount=Number(d.amount),desc=d.description.trim();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||d.date>localDate()||!Number.isSafeInteger(amount)||amount<=0||!desc)throw Error('Revise fecha, monto y concepto.');
 const allowed=d.kind==='income'?['Otros ingresos','Aporte de capital']:['Operación','Compra de inventario','Otros egresos'];
 if(!allowed.includes(d.category))throw Error('Seleccione una categoría válida.');
 db.cashEntries.push({id:id(),date:d.date,kind:d.kind,category:d.category,description:desc,amount});reportMonth=d.date.slice(0,7);notify('Movimiento registrado por '+clp(amount));
 },'Registrar movimiento');
 const form=$('#modalForm'),kind=form.elements.kind,cat=form.elements.category;
 kind.onchange=()=>{cat.innerHTML=(kind.value==='income'?[['Otros ingresos','Otros cobros'],['Aporte de capital','Aporte de capital']]:[['Operación','Gasto operacional'],['Compra de inventario','Compra de inventario pagada'],['Otros egresos','Otros egresos']]).map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')};
}
function deleteCash(entryId){if(confirm('¿Eliminar este movimiento de caja del informe?')){db.cashEntries=db.cashEntries.filter(x=>x.id!==entryId);save();render();notify('Movimiento eliminado')}}
function reportRows(d){return [
 ['Informe mensual KUNDEV','Distribuidora Norte',d.month],['Corte',d.cut],['Metodología',reportWarning(d)],[],
 ['Indicador','CLP'],['Ventas cobradas',d.rev],['Otros ingresos de caja',d.other],['Ingresos totales de caja',d.rev+d.other],['Compras de inventario pagadas',d.purchases],['Gastos operacionales pagados',d.op],['Otros egresos',d.out-d.purchases-d.op],['Egresos totales',d.out],['Flujo neto',d.net],['Costo de ventas',d.cogs],['Margen bruto',d.gross],['Resultado operativo estimado',d.operating],['Inventario a costo',d.stockValue??'Sin datos'],['Stock congelado a costo',d.frozenValue??'Sin datos'],[],
 ['Semana','Ingresos','Egresos'],...d.weeks.map(w=>[w.label,w.in,w.out]),[],
 ['Stock congelado: sin ventas registradas en el período'],['SKU','Producto','Unidades','Última venta','Valor a costo'],...d.frozen.map(p=>[p.id,p.name,p.stock,p.last||'Sin registro',p.value]),[],
 ['Movimientos de caja adicionales'],['Fecha','Tipo','Categoría','Concepto','Monto'],...d.cash.map(x=>[x.date,x.kind==='income'?'Ingreso':'Egreso',x.category,x.description,x.amount]),[],
 ['Ventas por producto'],['Producto','Unidades','Ingresos'],...d.ranking.map(x=>[x.name,x.qty,x.value]),[],['Ventas por canal y atribución'],['Canal','Vendedor / origen','Operaciones','Unidades','Ingresos'],...salesGroups(d.sales).map(g=>[g.channel,g.origin,g.count,g.units,g.value]),[],['Detalle de venta por atribución'],['ID','Fecha','Producto','Canal','Vendedor','Origen digital','Referencia digital','Ingresos'],...d.sales.map(x=>[x.id,x.date,x.name,salesChannel(x),salesChannel(x)==='Presencial'?salesOrigin(x):'',salesChannel(x)==='Digital'?salesOrigin(x):'',x.digitalReference||'',total(x)])
]}
function exportMonthlyCSV(){const d=monthData(reportMonth);csv('KUNDEV_informe_mensual_'+d.month+'.csv',reportRows(d))}
// Self-contained PDF exporter: standard PDF fonts with WinAnsi text, no external calls.
function buildMonthlyPdf(d){
 const W=595,H=842,margin=43,bodyRight=552;let y=0,ops=[],pages=[];
 const navy='0.035 0.169 0.235',muted='0.32 0.39 0.43',copper='0.77 0.43 0.25';
 const hex=s=>Array.from(String(s).replace(/[–—−]/g,'-').replace(/[“”″]/g,'"').replace(/[‘’]/g,"'")).map(c=>{const i=c.charCodeAt(0);return (i<=255?i:63).toString(16).padStart(2,'0')}).join('');
 const txt=(s,x,yy,size=11,bold=false,color=navy)=>ops.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+yy+' Tm <'+hex(s)+'> Tj ET');
 const rect=(x,yy,w,h,color)=>ops.push(color+' rg '+x+' '+yy+' '+w+' '+h+' re f');
 const rule=yy=>rect(margin,yy,bodyRight-margin,.65,'0.88 0.90 0.91');
 function newPage(){if(ops.length){txt('KUNDEV | DEMO - Datos ficticios | '+d.month,margin,27,9,false,muted);txt('Página '+(pages.length+1),495,27,9,false,muted);pages.push(ops.join('\n'));}ops=[];rect(0,H-85,W,85,navy);txt('KUNDEV',margin,H-35,20,true,'1 1 1');txt('INFORME MENSUAL DE GESTIÓN',margin,H-58,13,true,'1 1 1');txt(d.month,455,H-35,13,true,'1 1 1');rect(margin,H-89,72,4,copper);y=H-112}
 function check(h){if(y-h<50)newPage()}
 function wrap(s,max=87){const words=String(s).split(/\s+/);let lines=[],line='';for(let w of words){while(w.length>max){if(line){lines.push(line);line=''}lines.push(w.slice(0,max));w=w.slice(max)}if(!w)continue;if(line&&line.length+w.length+1>max){lines.push(line);line=w}else line+=(line?' ':'')+w}if(line)lines.push(line);return lines}
 function para(s,size=10){for(const l of wrap(s,size===10?94:82)){check(14);txt(l,margin,y,size,false,muted);y-=14}y-=5}
 function section(s){check(53);y-=9;txt(s,margin,y,15,true);y-=12;rule(y);y-=19}
 function metric(label,value){check(24);txt(label,margin,y,11);txt(amt(value),410,y,11,true);y-=21}
 function entry(label,detail){const ls=wrap(label,82),ds=wrap(detail,94);check((ls.length+ds.length)*15+12);for(const l of ls){txt(l,margin,y,11,true);y-=15}for(const l of ds){txt(l,margin,y,10,false,muted);y-=14}rule(y);y-=13}
 newPage();txt('Distribuidora Norte',margin,y,18,true);y-=23;para('Período: '+d.start+' al '+d.cut+' | '+(d.partial?'Corte parcial':'Mes completo'),11);para(reportWarning(d));
 section('01  Flujo de ingresos y egresos');
 metric('Ingresos por ventas cobradas',d.rev);metric('Otros ingresos de caja',d.other);metric('Ingresos totales',d.rev+d.other);metric('Compras de inventario pagadas',d.purchases);metric('Gastos operacionales pagados',d.op);metric('Otros egresos',d.out-d.purchases-d.op);metric('Egresos totales',d.out);metric('Flujo neto (sin saldo inicial)',d.net);
 section('02  Rentabilidad de la operación');metric('Costo de ventas',d.cogs);metric('Margen bruto',d.gross);metric('Resultado operativo estimado',d.operating);para('Margen bruto: '+(d.rev?(100*d.gross/d.rev).toFixed(1)+'%':'sin ventas')+'. Resultado estimado: margen bruto menos gastos operacionales pagados; no equivale a utilidad contable.');
 section('03  Capital inmovilizado');metric('Valor de inventario al corte',d.stockValue);metric('Stock congelado a costo actual',d.frozenValue);para(d.inventoryValid?d.frozen.length+' referencias con existencias positivas y sin ventas registradas en el período. No indica necesariamente obsolescencia.':'Inventario histórico no disponible o inconsistente.');
 section('04  Flujo semanal');for(const w of d.weeks)entry(w.label,'Ingresos: '+clp(w.in)+' | Egresos: '+clp(w.out)+' | Neto: '+clp(w.in-w.out));
 section('05  Detalle de stock congelado');if(!d.frozen.length)para(d.inventoryValid?'No se detectaron productos sin ventas con stock disponible.':'Sin datos de inventario confiables para el corte.');for(const p of d.frozen)entry(p.id+' | '+p.name,int(p.stock)+' unidades | Costo: '+clp(p.value)+' | Última venta registrada: '+(p.last||'sin registro'));
 section('06  Movimientos adicionales de caja');if(!d.cash.length)para('No hay movimientos adicionales registrados.');for(const x of [...d.cash].sort(sortNewest))entry(x.date+' | '+x.description,(x.kind==='income'?'Ingreso':'Egreso')+' | '+x.category+' | '+clp(x.amount));
 section('07  Ranking de ventas por producto');if(!d.ranking.length)para('No se registraron ventas en el período.');for(const x of d.ranking)entry(x.name,int(x.qty)+' unidades | '+clp(x.value));
 section('08  Desempeño por vendedor y canal digital');if(!d.sales.length)para('No hay ventas registradas.');for(const g of salesGroups(d.sales))entry(g.channel+' | '+g.origin,int(g.count)+' operaciones | '+int(g.units)+' unidades | '+clp(g.value));para('Los registros históricos sin atribución se mantienen separados. Las compras digitales se identifican por origen, no por vendedor.');
 para('Informe gerencial de demostración; no corresponde a estados financieros auditados, saldo bancario ni documentos tributarios.');
 txt('KUNDEV | DEMO - Datos ficticios | '+d.month,margin,27,9,false,muted);txt('Página '+(pages.length+1),495,27,9,false,muted);pages.push(ops.join('\n'));
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];pages.forEach((s,i)=>{objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>');objs.push('<< /Length '+s.length+' >>\nstream\n'+s+'\nendstream')});let pdf='%PDF-1.4\n',offset=[0];objs.forEach((o,i)=>{offset.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=pdf.length;pdf+='xref\n0 '+offset.length+'\n0000000000 65535 f \n'+offset.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return new Blob([pdf],{type:'application/pdf'});
}
function exportMonthlyPDF(){
 const d=monthData(reportMonth),u=URL.createObjectURL(buildMonthlyPdf(d)),a=document.createElement('a');a.href=u;a.download='KUNDEV_informe_mensual_'+d.month+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);notify('Informe PDF preparado');
}
