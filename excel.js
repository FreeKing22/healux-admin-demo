import {caregiverName,esc} from './ui.js';
import {labels} from './data.js';
export function ledger(s,start,end,worker) {
  const within=d=>d && d.slice(0,10)>=start && d.slice(0,10)<=end;
  const visits=[['服务单','订单','日期','开始','结束','实际护工','状态','服务记录','本次服务金额（元）']];
  const money=[['流水号','订单','日期','类型','收款方','金额','平台分账 / 回退','状态']];
  for(const v of s.visits.filter(v=>within(v.date) && (!worker || worker===v.worker))) {
    const order=s.orders.find(o=>o.id===v.orderId);
    const perVisit=Math.round(order.amount*100/order.snapshot.count)/100;
    visits.push([v.id,v.orderId,v.date,v.start,v.end,caregiverName(s,v.worker),labels[v.status]||v.status,v.note,perVisit]);
  }
  for(const o of s.orders) {
    if(o.payment==='paid' && within(o.createdAt)) money.push(['WX-'+o.id,o.id,o.createdAt,'收款',o.snapshot.merchant,o.amount,Math.round(o.amount*o.snapshot.share)/100,'已收款']);
    for(const r of s.refunds.filter(r=>r.orderId===o.id && within(r.successAt || r.createdAt))) {
      money.push([r.id,o.id,r.successAt||r.createdAt,'退款',o.snapshot.merchant,r.status==='success'?-r.amount:0,
        r.status==='success' && (!r.reversalStatus || r.reversalStatus==='已回退')?-Math.round(r.amount*o.snapshot.share)/100:0,labels[r.status]]);
    }
  }
  return [visits,money];
}
export async function workbook(tables) {
  const zip=new globalThis.JSZip();
  const root='http://schemas.openxmlformats.org';
  const main=root+'/spreadsheetml/2006/main', rel=root+'/officeDocument/2006/relationships';
  const names=['服务明细','金额明细'];
  const relationships=rows=>'<Relationships xmlns="'+root+'/package/2006/relationships">'+rows.map(([id,type,target])=>'<Relationship Id="'+id+'" Type="'+rel+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>';
  zip.file('_rels/.rels',relationships([['rId1','officeDocument','xl/workbook.xml']]));
  zip.file('xl/_rels/workbook.xml.rels',relationships(names.map((_,i)=>['rId'+(i+1),'worksheet','worksheets/sheet'+(i+1)+'.xml'])));
  zip.file('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+names.map((n,i)=>'<sheet name="'+n+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
  const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const override=(path,kind)=>'<Override PartName="/xl/'+path+'" ContentType="'+mime+kind+'+xml"/>';
  zip.file('[Content_Types].xml','<Types xmlns="'+root+'/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+override('workbook.xml','sheet.main')+names.map((_,i)=>override('worksheets/sheet'+(i+1)+'.xml','worksheet')).join('')+'</Types>');
  tables.forEach((rows,i)=>{
    const data=rows.map((row,n)=>'<row r="'+(n+1)+'">'+row.map((v,j)=>{
      const ref=String.fromCharCode(65+j)+(n+1);
      return typeof v==='number'?'<c r="'+ref+'"><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t>'+esc(v)+'</t></is></c>';
    }).join('')+'</row>').join('');
    zip.file('xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+main+'"><sheetData>'+data+'</sheetData></worksheet>');
  });
  return zip.generateAsync({type:'blob',mimeType:mime+'sheet'});
}
