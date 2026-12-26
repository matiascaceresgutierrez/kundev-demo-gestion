'use strict';
// Dynamic Office Open XML workbook generation for private, offline/browser-local exports.
// No dependencies or remote requests. Text is written as inline strings (not formulas).
const xlXml=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const xlDecl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const xlNS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const xlRel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xlPkg='http://schemas.openxmlformats.org/package/2006/relationships';
const xlCol=i=>{let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
const xlCell=(v,s=0,f)=>({v,s,f});
function xlFormatCell(value,ref,style=0){
 const c=value&&typeof value==='object'&&!Array.isArray(value)?value:{v:value,s:style};
 if(c.v===null||c.v===undefined)return '<c r="'+ref+'" s="'+(c.s||0)+'"/>';
 if(typeof c.v==='number'&&Number.isFinite(c.v))return '<c r="'+ref+'" s="'+(c.s||0)+'">'+(c.f?'<f>'+xlXml(c.f)+'</f>':'')+'<v>'+c.v+'</v></c>';
 return '<c r="'+ref+'" s="'+(c.s||0)+'" t="inlineStr"><is><t xml:space="preserve">'+xlXml(c.v)+'</t></is></c>';
}
function xlSheet({rows,widths,merges=[],freeze=0,filter='',chart=false,tab='092B3C',bars=[]}){
 const ncols=Math.max(widths.length,...rows.map(r=>r.cells.length));
 const body=rows.map((r,i)=>'<row r="'+(i+1)+'"'+(r.h?' ht="'+r.h+'" customHeight="1"':'')+'>'+r.cells.map((c,j)=>xlFormatCell(c,xlCol(j)+(i+1))).join('')+'</row>').join('');
 return xlDecl+'<worksheet xmlns="'+xlNS+'" xmlns:r="'+xlRel+'"><sheetPr><tabColor rgb="FF'+tab+'"/></sheetPr><dimension ref="A1:'+xlCol(ncols-1)+rows.length+'"/><sheetViews><sheetView showGridLines="0" workbookViewId="0">'+(freeze?'<pane ySplit="'+freeze+'" topLeftCell="A'+(freeze+1)+'" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A'+(freeze+1)+'" sqref="A'+(freeze+1)+'"/>':'')+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+body+'</sheetData>'+(filter?'<autoFilter ref="'+filter+'"/>':'')+(merges.length?'<mergeCells count="'+merges.length+'">'+merges.map(r=>'<mergeCell ref="'+r+'"/>').join('')+'</mergeCells>':'')+bars.map((range,i)=>'<conditionalFormatting sqref="'+range+'"><cfRule type="dataBar" priority="'+(i+1)+'"><dataBar showValue="1"><cfvo type="min"/><cfvo type="max"/><color rgb="FF72A7B7"/></dataBar></cfRule></conditionalFormatting>').join('')+'<pageMargins left="0.25" right="0.25" top="0.4" bottom="0.4" header="0.15" footer="0.15"/>'+(chart?'<drawing r:id="rId1"/>':'')+'</worksheet>';
}
const XL={normal:0,title:1,subtitle:2,head:3,body:4,bodyAlt:5,money:6,moneyAlt:7,integer:8,integerAlt:9,net:10,netMoney:11,section:12,pct:13,flag:14,good:15,note:16,card:17,cardMoney:18,cardPct:19,muted:20};
function xlStyles(){
 const font=(size,color,bold=false)=>'<font>'+(bold?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Calibri"/><family val="2"/></font>';
 const fonts=[font(11,'163344'),font(19,'FFFFFF',true),font(11,'647584'),font(11,'FFFFFF',true),font(11,'092B3C',true),font(11,'A14B2D',true),font(11,'207B59',true),font(17,'092B3C',true)];
 const fill=c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>';
 const fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>',fill('092B3C'),fill('F0F5F7'),fill('FFFFFF'),fill('E4EEF2'),fill('FBE9DE'),fill('E4F2E9'),fill('C97849')];
 const xf=(fontId,fillId,numFmtId=0,align='left',wrap=false,borderId=0)=>'<xf numFmtId="'+numFmtId+'" fontId="'+fontId+'" fillId="'+fillId+'" borderId="'+borderId+'" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="'+align+'" vertical="center"'+(wrap?' wrapText="1"':'')+'/></xf>';
 const styles=[xf(0,0),xf(1,2),xf(2,0,0,'left',true),xf(3,2,0,'left',true),xf(0,4,0,'left',false,1),xf(0,3,0,'left',false,1),xf(0,4,164,'right',false,1),xf(0,3,164,'right',false,1),xf(0,4,165,'right',false,1),xf(0,3,165,'right',false,1),xf(4,5,0,'left',true),xf(4,5,164,'right'),xf(3,8),xf(4,5,166,'right'),xf(5,6),xf(6,7),xf(2,0,0,'left',true),xf(4,5,0,'left',true),xf(7,5,164,'right'),xf(7,5,166,'right'),xf(2,3,0,'left',true)];
 return xlDecl+'<styleSheet xmlns="'+xlNS+'"><numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0;[Red](&quot;$&quot;#,##0);&quot;$&quot;0"/><numFmt numFmtId="165" formatCode="#,##0;[Red](#,##0);0"/><numFmt numFmtId="166" formatCode="0.0%;[Red](0.0%);0.0%"/></numFmts><fonts count="'+fonts.length+'">'+fonts.join('')+'</fonts><fills count="'+fills.length+'">'+fills.join('')+'</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFE4EAED"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+styles.length+'">'+styles.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
}
const xlRow=(cells,h)=>({cells,h});
function xlTable(title,subtitle,headers,data,widths,types=[],opts={}){
 const last=xlCol(headers.length-1);
 const rows=[xlRow([xlCell(title,XL.title)],31),xlRow([xlCell(subtitle,XL.subtitle)],31),xlRow([],8),xlRow(headers.map(v=>xlCell(v,XL.head)),28)];
 data.forEach((row,i)=>rows.push(xlRow(row.map((v,j)=>{const t=types[j],odd=i%2===1;const st=t==='money'?(odd?XL.moneyAlt:XL.money):t==='int'?(odd?XL.integerAlt:XL.integer):t==='status'?(v==='Congelado'?XL.flag:v==='Con ventas'?XL.good:XL.muted):(odd?XL.bodyAlt:XL.body);return xlCell(v,st)}),21)));
 if(opts.total)rows.push(xlRow(opts.total.map((v,j)=>xlCell(v,j===0?XL.net:typeof v==='number'?(types[j]==='int'?XL.integer:XL.netMoney):XL.net)),25));
 if(!data.length)rows.push(xlRow([xlCell(opts.empty||'Sin registros en el período.',XL.note)],26));
 return {rows,widths,merges:['A1:'+last+'1','A2:'+last+'2',...(!data.length?['A'+rows.length+':'+last+rows.length]:[])],freeze:4,filter:data.length?'A4:'+last+(4+data.length):'',tab:opts.tab||'092B3C',bars:data.length&&opts.bar?[opts.bar+'5:'+opts.bar+(4+data.length)]:[]};
}
function summarySheet(d){
 const st=d.inventoryValid?d.stockValue:null,fr=d.inventoryValid?d.frozenValue:null;
 const section=t=>xlRow([xlCell(t,XL.section),xlCell('',XL.section)],25);
 const metric=(t,v,highlight=false,f)=>xlRow([xlCell(t,highlight?XL.card:XL.body),xlCell(v===null?'Sin datos':v,highlight?(v===null?XL.card:XL.cardMoney):(v===null?XL.body:XL.money),f)],highlight?31:23);
 const rows=[xlRow([xlCell('KUNDEV | INFORME MENSUAL DE GESTIÓN',XL.title)],34),xlRow([xlCell('Distribuidora Norte · '+monthName(d.month)+' · '+d.start+' a '+d.cut+' · '+(d.partial?'Corte parcial':'Mes completo'),XL.subtitle)],27),xlRow([],8),
 section('FLUJO DE CAJA'),metric('Cobros por ventas',d.rev),metric('Otros cobros',d.other),metric('Ingresos totales',d.rev+d.other,true,'SUM(B5:B6)'),metric('Compra de inventario',d.purchases),metric('Gastos operacionales pagados',d.op),metric('Otros pagos',d.out-d.purchases-d.op),metric('Egresos totales',d.out,true,'SUM(B8:B10)'),metric('Flujo neto del período',d.net,true,'B7-B11'),xlRow([],9),
 section('RENTABILIDAD'),metric('Costo de mercadería vendida',d.cogs),metric('Margen bruto',d.gross,true,'B5-B15'),xlRow([xlCell('Margen bruto (%)',XL.body),xlCell(d.rev?d.gross/d.rev:'Sin ventas',d.rev?XL.pct:XL.body,d.rev?'B16/B5':undefined)],23),metric('Resultado operativo estimado',d.operating,true,'B16-B9'),xlRow([],9),
 section('INVENTARIO AL CORTE'),metric('Valor total a costo',st,true),metric('Stock congelado',fr,true),metric('Stock con ventas en el período',st===null?null:st-fr,false,st===null?undefined:'B21-B22'),xlRow([xlCell('Porcentaje de stock congelado',XL.body),xlCell(st===null||st===0?'Sin base':fr/st,st?XL.pct:XL.body,st?'B22/B21':undefined)],23),xlRow([],9),
 xlRow([xlCell('LECTURA DEL INFORME',XL.section),xlCell('',XL.section)],25),
 xlRow([xlCell('Flujo neto: cobros menos pagos; no incluye saldo inicial de caja.',XL.note)],32),
 xlRow([xlCell('Rentabilidad estimada: margen bruto menos gastos operacionales pagados. No es utilidad contable.',XL.note)],42),
 xlRow([xlCell('Stock congelado: saldo positivo sin ventas registradas en el período. No implica obsolescencia.',XL.note)],42),
 xlRow([xlCell(reportWarning(d),XL.note)],66),
 xlRow([xlCell('Información ficticia de demostración. No utilizar como estado financiero ni documento tributario.',XL.note)],34)
 ];
 // Chart 2 references the numeric inventory rows directly on Resumen.
 const merges=['A1:L1','A2:L2','A4:B4','A14:B14','A20:B20','A26:B26','A27:B27','A28:B28','A29:B29','A30:B30','A31:B31'];
 return {rows,widths:[38,22,3,13,13,13,13,13,13,13,13,13],merges,chart:true,tab:'C97849'};
}
function xlChart({title,labels,series,catRef,orientation='col',id=1}){
 const point=(v,i)=>'<c:pt idx="'+i+'"><c:v>'+xlXml(v)+'</c:v></c:pt>';
 const strRef=(ref,vals)=>'<c:strRef><c:f>'+xlXml(ref)+'</c:f><c:strCache><c:ptCount val="'+vals.length+'"/>'+vals.map(point).join('')+'</c:strCache></c:strRef>';
 const numRef=(ref,vals)=>'<c:numRef><c:f>'+xlXml(ref)+'</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="'+vals.length+'"/>'+vals.map(point).join('')+'</c:numCache></c:numRef>';
 const axis1=48650000+id*10,axis2=48660000+id*10;
 const ser=series.map((s,i)=>'<c:ser><c:idx val="'+i+'"/><c:order val="'+i+'"/><c:tx><c:v>'+xlXml(s.name)+'</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="'+s.color+'"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr><c:cat>'+strRef(catRef,labels)+'</c:cat><c:val>'+numRef(s.ref,s.values)+'</c:val></c:ser>').join('');
 const chartTitle='<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1400" b="1"><a:solidFill><a:srgbClr val="092B3C"/></a:solidFill></a:defRPr></a:pPr><a:r><a:t>'+xlXml(title)+'</a:t></a:r></a:p></c:rich></c:tx><c:layout/><c:overlay val="0"/></c:title>';
 return xlDecl+'<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="'+xlRel+'"><c:lang val="es-CL"/><c:chart>'+chartTitle+'<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="'+orientation+'"/><c:grouping val="clustered"/><c:varyColors val="0"/>'+ser+'<c:gapWidth val="85"/><c:overlap val="0"/><c:axId val="'+axis1+'"/><c:axId val="'+axis2+'"/></c:barChart><c:catAx><c:axId val="'+axis1+'"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="'+(orientation==='col'?'b':'l')+'"/><c:tickLblPos val="nextTo"/><c:crossAx val="'+axis2+'"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx><c:valAx><c:axId val="'+axis2+'"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="'+(orientation==='col'?'l':'b')+'"/><c:majorGridlines/><c:numFmt formatCode="&quot;$&quot;#,##0" sourceLinked="0"/><c:tickLblPos val="nextTo"/><c:crossAx val="'+axis1+'"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea>'+(series.length>1?'<c:legend><c:legendPos val="b"/><c:layout/><c:overlay val="0"/></c:legend>':'')+'<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/><c:showDLblsOverMax val="0"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:solidFill><a:srgbClr val="DDE5E8"/></a:solidFill></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000"/></a:pPr><a:endParaRPr lang="es-CL"/></a:p></c:txPr></c:chartSpace>';
}
function xlDrawing(count){
 const anchor=(id,fromRow,toRow)=>'<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>3</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+fromRow+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>12</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+toRow+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="'+id+'" name="Gráfico '+id+'"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="'+xlRel+'" r:id="rId'+id+'"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
 return xlDecl+'<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'+anchor(1,3,15)+(count>1?anchor(2,16,25):'')+'</xdr:wsDr>';
}
function xlRelationships(entries){return xlDecl+'<Relationships xmlns="'+xlPkg+'">'+entries.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+xlRel+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>'}
function xlZip(files){
 const enc=new TextEncoder(),parts=[],central=[];let offset=0,centralSize=0;
 const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n&1)?0xEDB88320^(n>>>1):n>>>1;return n>>>0});
 const crc=bytes=>{let n=0xFFFFFFFF;for(const b of bytes)n=crcTable[(n^b)&255]^(n>>>8);return (n^0xFFFFFFFF)>>>0};
 const header=(size,fields)=>{const a=new Uint8Array(size),v=new DataView(a.buffer);for(const [pos,val,len] of fields)len===4?v.setUint32(pos,val,true):v.setUint16(pos,val,true);return a};
 for(const [path,s] of Object.entries(files)){
  const name=enc.encode(path),data=enc.encode(s),len=data.length,c=crc(data);
  const local=header(30,[[0,0x04034b50,4],[4,20,2],[6,2048,2],[14,c,4],[18,len,4],[22,len,4],[26,name.length,2]]);
  const center=header(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,2048,2],[16,c,4],[20,len,4],[24,len,4],[28,name.length,2],[42,offset,4]]);
  parts.push(local,name,data);central.push(center,name);offset+=local.length+name.length+len;centralSize+=center.length+name.length;
 }
 const count=Object.keys(files).length,end=header(22,[[0,0x06054b50,4],[8,count,2],[10,count,2],[12,centralSize,4],[16,offset,4]]);
 return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function buildMonthlyXlsx(d){
 const weekly=d.weeks.map(w=>[w.label,w.in,w.out,w.in-w.out]);
 const inv=d.inventoryValid?[...d.products].sort((a,b)=>(Number(b.stock>0&&b.units===0)-Number(a.stock>0&&a.units===0))||b.value-a.value).map(p=>[p.id,p.name,p.category,p.stock,p.cost,p.value,p.units,p.last||'Sin registro',p.stock<=0?'Sin stock':p.units===0?'Congelado':'Con ventas',p.deletedAt&&p.deletedAt<=d.cut?'Eliminado':p.available===false&&!p.deletedAt?'No disponible (actual)':'Activo']):[];
 const ledger=[...d.sales.map(s=>[s.date,s.id,'Ingreso','Venta cobrada',s.name+' · '+s.qty+' u.',total(s),0]),...d.cash.map(c=>[c.date,c.id,c.kind==='income'?'Ingreso':'Egreso',c.category,c.description,c.kind==='income'?c.amount:0,c.kind==='expense'?c.amount:0])].sort((a,b)=>a[0].localeCompare(b[0]));
 const rank=d.ranking.map(p=>[p.name,p.qty,p.value]);
 const attrib=salesGroups(d.sales).map(g=>[g.channel,g.origin,g.count,g.units,g.value]);
 const sales=d.sales.map(s=>[s.date,s.id,s.productId,s.name,s.qty,s.price,s.cost,total(s),s.qty*s.cost,total(s)-s.qty*s.cost,salesChannel(s),salesChannel(s)==='Presencial'?salesOrigin(s):'',salesChannel(s)==='Digital'?salesOrigin(s):'',s.digitalReference||'',s.recordedBy||'']).sort((a,b)=>a[0].localeCompare(b[0]));
 const flow=xlTable('Flujo semanal de caja','Cobros y pagos efectivos del mes · '+d.month+' · CLP',['Semana','Ingresos','Egresos','Flujo neto'],weekly,[23,22,22,22],['','money','money','money'],{total:['TOTAL',d.rev+d.other,d.out,d.net],bar:'D',tab:'51829A'});
 const sheets=[
  ['Resumen',summarySheet(d)],
  ['Flujo de caja',flow],
  ['Inventario',xlTable('Inventario y stock congelado','Valorización a costo unitario actual · corte '+d.cut+' · '+(d.inventoryValid?'Stock sin ventas registradas = congelado':'Sin historial de inventario confiable'),['SKU','Producto','Categoría','Stock al corte','Costo unitario','Valor a costo','Unidades vendidas','Última venta','Rotación','Disponibilidad'],inv,[14,31,20,16,19,21,19,18,19,25],['','','','int','money','money','int','','status',''],{bar:'F',tab:'C97849',empty:d.inventoryValid?'Sin inventario.':'Inventario no disponible para el corte.'})],
  ['Movimientos de caja',xlTable('Movimientos de caja','Detalle de cobros por ventas y movimientos registrados · '+d.month,['Fecha','Referencia','Tipo','Categoría','Concepto','Ingreso','Egreso'],ledger,[16,38,15,26,46,20,20],['','','','','','money','money'],{total:['TOTAL','','','','',d.rev+d.other,d.out],tab:'51829A'})],
  ['Ranking ventas',xlTable('Ranking de productos vendidos','Productos ordenados por ingresos · '+d.month,['Producto','Unidades','Ingresos'],rank,[43,18,23],['','int','money'],{bar:'C',total:['TOTAL',sumBy(d.sales,s=>s.qty),d.rev],tab:'207B59'})],
  ['Vendedores y canales',xlTable('Ventas por vendedor y canal digital','Separación de canal y atribución · '+d.month,['Canal','Vendedor / origen','Operaciones','Unidades','Ingresos'],attrib,[22,34,19,18,23],['','','int','int','money'],{bar:'E',total:['TOTAL','',d.sales.length,sumBy(d.sales,s=>s.qty),d.rev],tab:'207B59'})],
  ['Detalle ventas',xlTable('Detalle de ventas','Datos de origen para ingresos, costo de ventas y margen bruto · '+d.month,['Fecha','Venta','SKU','Producto','Unidades','Precio unitario','Costo unitario','Ingresos','Costo total','Margen bruto','Canal','Vendedor','Origen digital','Referencia digital','Registrado por'],sales,[16,16,15,36,13,20,20,21,21,21,19,26,27,32,26],['','','','','int','money','money','money','money','money','','','','',''],{total:['TOTAL','','','',sumBy(d.sales,s=>s.qty),'','',d.rev,d.cogs,d.gross],tab:'207B59'})]
 ];
 // The optional second chart compares the two inventory components when historical inventory is available.
 const charts=[xlChart({title:'Ingresos y egresos por semana',labels:weekly.map(x=>x[0]),catRef:"'Flujo de caja'!$A$5:$A$"+(4+weekly.length),series:[{name:'Ingresos',color:'51829A',ref:"'Flujo de caja'!$B$5:$B$"+(4+weekly.length),values:weekly.map(x=>x[1])},{name:'Egresos',color:'C97849',ref:"'Flujo de caja'!$C$5:$C$"+(4+weekly.length),values:weekly.map(x=>x[2])}]})];
 if(d.inventoryValid)charts.push(xlChart({title:'Capital en inventario al corte',labels:['Stock congelado','Stock con ventas en el período'],catRef:"'Resumen'!$A$22:$A$23",series:[{name:'Valor a costo',color:'C97849',ref:"'Resumen'!$B$22:$B$23",values:[d.frozenValue,d.stockValue-d.frozenValue]}],orientation:'bar',id:2}));
 const files={};
 files['[Content_Types].xml']=xlDecl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>'+charts.map((_,i)=>'<Override PartName="/xl/charts/chart'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>').join('')+'</Types>';
 files['_rels/.rels']=xlRelationships([['rId1','officeDocument','xl/workbook.xml']]);
 files['xl/workbook.xml']=xlDecl+'<workbook xmlns="'+xlNS+'" xmlns:r="'+xlRel+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+sheets.map(([name],i)=>'<sheet name="'+xlXml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>';
 files['xl/_rels/workbook.xml.rels']=xlRelationships([...sheets.map((_,i)=>['rId'+(i+1),'worksheet','worksheets/sheet'+(i+1)+'.xml']),['rId'+(sheets.length+1),'styles','styles.xml']]);
 files['xl/styles.xml']=xlStyles();sheets.forEach(([,sheet],i)=>{files['xl/worksheets/sheet'+(i+1)+'.xml']=xlSheet(sheet)});
 files['xl/worksheets/_rels/sheet1.xml.rels']=xlRelationships([['rId1','drawing','../drawings/drawing1.xml']]);
 files['xl/drawings/drawing1.xml']=xlDrawing(charts.length);
 files['xl/drawings/_rels/drawing1.xml.rels']=xlRelationships(charts.map((_,i)=>['rId'+(i+1),'chart','../charts/chart'+(i+1)+'.xml']));
 charts.forEach((chart,i)=>files['xl/charts/chart'+(i+1)+'.xml']=chart);
 return xlZip(files);
}
function exportMonthlyXLSX(){
 const d=monthData(reportMonth),blob=buildMonthlyXlsx(d),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='KUNDEV_informe_mensual_'+d.month+'.xlsx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);notify('Informe Excel preparado');
}
