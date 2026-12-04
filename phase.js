import {TODAY, DEFAULT_SUPPLIER} from './data.js';
export const menus = {dashboard:'工作台',caregivers:'护工',orders:'订单',visits:'上门',service:'售后',dispatch:'派单与确认',reports:'报表',settings:'平台设置'};
export const powers = {operate:'审核与运营',dispatch:'安排排班',refund:'退款授权',export:'财务导出',manage:'账号与商品配置'};
export const demoNow = TODAY + 'T10:00:00';
const baseSku = {category:'居家照护',content:'生活协助、陪伴与服务交接',minutes:120,fee:0,count:1,
  lead:0,late:2,merchant:'医熙演示护理公司',share:10,on:true};
export function prepare(s) {
  if(s.accounts) return s;
  s.accounts=[{id:'operator',name:'运营人员',role:'operator',active:true},{id:'admin',name:'平台管理员',role:'admin',active:true}];
  s.roles=[{id:'operator',name:'运营人员',menus:Object.keys(menus).filter(k=>!['settings','reports'].includes(k)),powers:['operate','dispatch','refund']},
    {id:'admin',name:'平台管理员',menus:Object.keys(menus),powers:Object.keys(powers)}];
  s.skus=[{...baseSku,id:'S1',name:'短时照护',type:'single',price:198,fee:20},
    {...baseSku,id:'S2',name:'居家照护',type:'bundle',count:30,price:1680},
    {...baseSku,id:'S3',name:'居家照护',type:'card',count:5,price:800}];
  const example={...s.orders[0],customer:'演示家属',area:'浦东新区',caregiverId:'',accepted:false,
    status:'waiting',payment:'paid',serviceDate:TODAY,createdAt:TODAY+' 08:00',history:[]};
  for(const sku of s.skus.slice(1)) {
    const o={...example,history:[],id:'HL-DEMO-'+sku.id,sku:sku.id,service:sku.name,type:sku.type,amount:sku.price};
    s.orders.push(o);
    const count=sku.type==='bundle'?sku.count:1;
    for(let i=0;i<count;i++) {
      const date=new Date(TODAY+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+i);
      s.visits.push({id:o.id+'-'+(i+1),orderId:o.id,date:date.toISOString().slice(0,10),start:sku.type==='card'?'11:30':'14:00',
        end:sku.type==='card'?'13:30':'16:00',status:'unassigned',checkIn:'',actualEnd:'',note:'待安排上门',history:[]});
    }
  }
  for(const o of s.orders) {
    if(!s.visits.some(v=>v.orderId===o.id) && ['waiting','declined'].includes(o.status)) {
      s.visits.push({id:'SV-'+o.id,orderId:o.id,date:o.serviceDate,start:'11:00',end:'13:00',
        status:o.status==='declined'?'declined':'assigned',checkIn:'',actualEnd:'',note:o.declineReason,history:[]});
    }
    const sku=s.skus.find(t=>t.id===o.sku) || s.skus.find(t=>t.type===o.type) || baseSku;
    const count=o.id.startsWith('HL-DEMO')?sku.count:Math.max(1,s.visits.filter(v=>v.orderId===o.id).length);
    o.snapshot={...sku,name:o.service,price:o.amount,count,merchant:baseSku.merchant};
  }
  for(const v of s.visits) {
    const order=s.orders.find(o=>o.id===v.orderId);
    v.worker=order.caregiverId;
    v.confirmed=v.status==='done' && order.status==='completed';
  }
  for(const c of s.caregivers) {
    c.signed=c.audit==='approved';c.healthExpiry='2027-11-30';c.pendingSkill=c.id==='CG-1001'?'助浴服务':'';
    c.skillProof=c.pendingSkill?'护理资质补充材料（演示）':'';
  }
  // A second qualified local caregiver allows the replacement workflow to be exercised.
  const relief=s.caregivers.find(c=>c.id==='CG-1005');
  if(!relief.skills.includes('短时照护')) relief.skills+='、短时照护';
  return s;
}
export function access(s, accountId) {
  const account=s.accounts.find(a=>a.active && a.id===accountId);
  return s.roles.find(r=>r.id===account?.role) || {menus:[],powers:[]};
}
export function queue(s,tab) {
  return s.visits.filter(v=>{
    const mins=(new Date(v.date+'T'+v.start+':00')-new Date(demoNow))/60000;
    if(tab==='urgent') return mins>=0 && mins<=120 && ['unassigned','assigned'].includes(v.status);
    if(tab==='near') return mins>=0 && mins<=120 && v.status==='upcoming';
    if(tab==='late') return mins<0 && !v.checkIn && ['unassigned','assigned','upcoming','enroute'].includes(v.status);
    if(tab==='confirm') return v.status==='done' && !v.confirmed && canConfirm(s,v);
    return tab==='all' || v.status===tab;
  });
}
export function canConfirm(s,v) {
  const o=s.orders.find(t=>t.id===v.orderId);
  if(o.type!=='bundle') return true;
  return s.visits.filter(t=>t.orderId===o.id && t.status!=='cancelled').every(t=>t.status==='done');
}
export function dispute(s,v) {
  return s.cases.some(c=>c.orderId===v.orderId && c.status!=='closed' &&
    ['投诉','完工争议'].includes(c.kind) && (!c.visitId || c.visitId===v.id || s.orders.find(o=>o.id===v.orderId).type==='bundle'));
}
export function confirmDue(s,now=new Date(demoNow)) {
  for(const v of queue(s,'confirm')) {
    if(dispute(s,v)) continue;
    const o=s.orders.find(o=>o.id===v.orderId);
    const group=o.type==='bundle'?s.visits.filter(t=>t.orderId===o.id && t.status==='done'):[v];
    const last=Math.max(...group.map(t=>new Date(t.finishedAt || (t.date+'T'+(t.actualEnd||t.end)+':00')).getTime()));
    if(now-last>=7*86400000) {
      group.forEach(t=>{t.confirmed=true});
      if(s.visits.filter(t=>t.orderId===o.id && t.status!=='cancelled').every(t=>t.confirmed) && (o.type!=='card' || group.length===o.snapshot.count || s.visits.filter(t=>t.orderId===o.id && t.confirmed).length===o.snapshot.count)) o.status='completed';
    }
  }
  return s;
}
export function scopeVisits(s,v,scope) {
  const o=s.orders.find(t=>t.id===v.orderId);
  if(o.type!=='bundle' || scope==='once') return [v];
  return s.visits.filter(t=>t.orderId===o.id && (scope==='whole' || t.date>=v.date) && ['upcoming','declined','unassigned','assigned'].includes(t.status));
}
export function candidates(s,v,scope) {
  const o=s.orders.find(t=>t.id===v.orderId);
  const group=scopeVisits(s,v,scope);
  return s.caregivers.filter(c=>c.audit==='approved' && c.signed && c.live && c.accepts && c.area===o.area && c.skills.includes(o.service) &&
    group.every(t=>!s.visits.some(existing=>existing.worker===c.id && !group.includes(existing) && existing.date===t.date &&
      !['declined','cancelled','unassigned'].includes(existing.status) && existing.start<t.end && existing.end>t.start)));
}
export function assign(s,v,scope,worker,note,actor) {
  if(!['upcoming','unassigned','assigned','declined'].includes(v.status)) throw Error('此任务已进入履约');
  if(!candidates(s,v,scope).some(c=>c.id===worker)) throw Error('技能、区域或档期不匹配');
  if(!note.trim()) throw Error('请记录与家属沟通结果');
  const group=scopeVisits(s,v,scope);
  const batch=String(Date.now());
  group.forEach(t=>{
    t.batch=batch; t.worker=worker;t.status='assigned';
    t.history.unshift({at:demoNow.replace('T',' '),title:actor+' · 排班调整',note});
  });
  const o=s.orders.find(o=>o.id===v.orderId);
  if(o.type!=='bundle' || scope!=='once') o.caregiverId=worker;
  o.history.unshift({at:demoNow.replace('T',' '),title:actor+' · 派单',note:group.length+' 次 · '+note});
}
export function demoResponse(s,v,accept,reason,actor) {
  if(v.status!=='assigned' || !reason.trim()) throw Error('请核实当前状态并填写结果');
  const o=s.orders.find(o=>o.id===v.orderId);
  const group=o.type==='bundle'?s.visits.filter(t=>t.orderId===o.id && t.worker===v.worker && t.status==='assigned' && t.batch===v.batch):[v];
  group.forEach(t=>{t.status=accept?'upcoming':'declined';t.history.unshift({at:demoNow,title:actor+' · 模拟护工回应',note:reason})});
  if(accept) o.accepted=true;
  if(!accept) o.declineReason=reason;
  if(!s.visits.some(t=>t.orderId===o.id && ['serving','done','enroute'].includes(t.status))) o.status=accept?'confirmed':'declined';
}
