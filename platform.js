import {esc,action,button,table,panelHeading,pageTitle,option,detailLink,caregiverName,money,typeName} from './ui.js';
import {menus,powers,queue,candidates,scopeVisits,assign,demoResponse,dispute,confirmDue,demoNow} from './phase.js';
import {TODAY,labels,DEFAULT_SUPPLIER} from './data.js';
import {workbook,ledger} from './excel.js';
const tool=(text,task,id='')=>button(text,action('platform',{task,id}),'text');
const input=(name,label,value='',attrs='required')=>`<label class="form-field">${esc(label)}<input name="${esc(name)}" value="${esc(value)}" ${attrs}></label>`;
const select=(name,label,entries,current)=>`<label class="form-field">${esc(label)}<select name="${name}">${entries.map(([k,v])=>option(k,v,current)).join('')}</select></label>`;
const checks=(key,items,current)=>Object.entries(items).map(([id,title])=>`<label><input type="checkbox" name="${key}" value="${id}" ${current.includes(id)?'checked':''}>${esc(title)}</label> `).join('');
const panel=(title,body,tools='')=>'<section class="panel">'+panelHeading(title,'',tools)+body+'</section>';
const tabs={all:'全部',unassigned:'待安排',assigned:'待回应',declined:'已拒单',urgent:'两小时内待安排 / 回应',near:'临近上门',late:'超时未到场',exception:'履约异常',confirm:'完工待确认'};
export function dispatchPage(s,filter,authorized) {
  const list=queue(s,filter);
  return pageTitle('派单与完工确认','演示业务时钟 · 12 月 1 日 10:00')+panel('服务单',
    '<div class="tab-strip">'+Object.entries(tabs).map(([key,title])=>`<button type="button" aria-pressed="${filter===key}" ${action('queue',{key})}>${title}</button>`).join('')+'</div>'+
    table(['上门日期','服务 / 订单','护工','状态','办理'],list.map(v=>{
      const o=s.orders.find(o=>o.id===v.orderId);
      const ops=[detailLink('visit',v.id,'记录')];
      if(authorized && ['assigned','unassigned','declined','upcoming'].includes(v.status)) ops.push(tool('安排人员','assign',v.id));
      if(authorized && v.status==='assigned') ops.push(tool('模拟护工回应','respond',v.id));
      if(authorized && v.status==='done' && !v.confirmed) ops.push(tool('回访与争议','confirm',v.id));
      return [esc(v.date+' '+v.start),detailLink('order',o.id,o.service+' · '+typeName(o.type)),esc(caregiverName(s,v.worker)),
        esc(v.confirmed?'已确认':dispute(s,v)?'争议核实中':labels[v.status]||v.status),ops.join(' ')];
    })));
}
export function settingsPage(s,manage) {
  if(!manage) return pageTitle('平台设置','当前账号仅可查看授权菜单。');
  return pageTitle('平台设置','账号、角色与服务套餐')+
    panel('后台账号',table(['账号','角色','状态','操作'],s.accounts.map(a=>[esc(a.name),esc(s.roles.find(r=>r.id===a.role)?.name),a.active?'启用':'停用',a.id==='admin'?'系统管理员':tool('编辑','account',a.id)])),tool('开通账号','account'))+
    panel('角色权限',table(['角色','菜单','操作权限',''],s.roles.map(r=>[esc(r.name),r.menus.map(k=>menus[k]).join('、'),r.powers.map(k=>powers[k]).join('、'),r.id==='admin'?'系统管理员':tool('编辑','role',r.id)])),tool('新建角色','role'))+
    panel('服务与 SKU',table(['套餐','购买方式','价格','状态','操作'],s.skus.map(t=>[esc(t.name),typeName(t.type),money(t.price),t.on?'已上架':'已下架',tool('编辑','sku',t.id)+(t.on?tool('模拟成交','purchase',t.id):'')])),tool('新增套餐','sku'));
}
const number=(f,k,min,max)=>{
  const raw=f.get(k), n=Number(raw);
  if(raw==null || raw.trim()==='' || !Number.isFinite(n) || n<min || n>max) throw Error('请核对数值范围');
  return n;
};
const val=(f,k)=>{const v=String(f.get(k)||'').trim();if(!v)throw Error('请补全必填项');return v};
const history=(item,who,title,note)=>item.history.unshift({at:demoNow.replace('T',' '),title:who+' · '+title,note});
export function platformDialog(ctx,task,id) {
  const {s,can,modal,write,actor}=ctx;
  const perm=['account','role','sku','purchase'].includes(task)?'manage':task==='xlsx'?'export':'dispatch';
  if(!can(perm)) return;
  const save=(title,body,fn)=>modal(title,body,'确认',async f=>write(d=>{
    if(!ctx.allowed(d,perm)) throw Error('当前账号没有操作权限');
    fn(d,f);
  }));
  if(task==='role') {
    const r=s.roles.find(r=>r.id===id)||{name:'',menus:['dashboard'],powers:[]};
    if(id==='admin') return;
    return save('维护角色',input('name','角色名称',r.name)+'<h3>菜单权限</h3>'+checks('menus',menus,r.menus)+'<h3>操作权限</h3>'+checks('powers',powers,r.powers),(d,f)=>{
      const selected=f.getAll('menus');if(!selected.length) throw Error('至少选择一个菜单');
      const changed={id:id||'R'+Date.now(),name:val(f,'name'),menus:selected,powers:f.getAll('powers')};
      const prev=d.roles.find(r=>r.id===id);if(prev) Object.assign(prev,changed);else d.roles.push(changed);
    });
  }
  if(task==='account') {
    if(id==='admin') return;
    const a=s.accounts.find(a=>a.id===id)||{name:'',role:'operator',active:true};
    return save('维护后台账号',input('name','显示名称',a.name)+select('role','授权角色',s.roles.map(r=>[r.id,r.name]),a.role)+select('active','状态',[['yes','启用'],['no','停用']],a.active?'yes':'no'),(d,f)=>{
      const changed={id:id||'A'+Date.now(),name:val(f,'name'),role:val(f,'role'),active:f.get('active')==='yes'};
      const prev=d.accounts.find(a=>a.id===id);if(prev)Object.assign(prev,changed);else d.accounts.push(changed);
    });
  }
  if(task==='sku') {
    const t=s.skus.find(t=>t.id===id)||{...s.skus[0],name:'',on:false};
    const numeric=[['minutes','每次时长（分钟）',1,1440],['price','服务总价（元）',0,999999],['fee','每次上门费（元）',0,9999],['count','次数 / 周期天数',1,366],['lead','最少提前小时',0,720],['late','取消扣上门费的提前小时数',0,168],['share','平台服务费比例（%）',0,100]];
    return save('维护服务套餐',input('name','名称',t.name)+input('category','分类',t.category)+input('content','服务清单',t.content)+select('type','购买方式',[['single','单次'],['card','次卡'],['bundle','包月']],t.type)+numeric.map(([k,n,min,max])=>input(k,n,t[k],`type="number" required min="${min}" max="${max}" step="${['price','fee','share'].includes(k)?'0.01':'1'}"`)).join('')+input('merchant','收款护理公司',t.merchant)+select('on','上架状态',[['yes','上架'],['no','下架']],t.on?'yes':'no'),(d,f)=>{
      const changed={id:id||'SKU'+Date.now(),type:val(f,'type'),on:f.get('on')==='yes'};
      for(const k of ['name','content','category','merchant']) changed[k]=val(f,k);
      for(const [k,,min,max] of numeric) changed[k]=number(f,k,min,max);
      if(changed.type==='single') changed.count=1;
      const prev=d.skus.find(t=>t.id===id);if(prev)Object.assign(prev,changed);else d.skus.push(changed);
    });
  }
  if(task==='purchase') {
    const t=s.skus.find(t=>t.id===id);
    return save('模拟套餐成交',input('customer','演示预约人','演示家属')+input('area','服务区域','浦东新区')+input('date','服务起始日',TODAY,'required type="date"')+input('time','常规时段','14:00','required type="time"')+'<p>收款方 '+esc(t.merchant)+' · 合计 '+money(t.price+t.fee*t.count)+'</p>',(d,f)=>{
      const sku=d.skus.find(t=>t.id===id);
      if(!sku.on || JSON.stringify(sku)!==JSON.stringify(t)) throw Error('套餐已更新，请重新核对价格与规则');
      const day=val(f,'date'), start=val(f,'time');
      if(new Date(day+'T'+start)-new Date(demoNow)<sku.lead*3600000) throw Error('不满足可约条件');
      const o={id:'HL-'+Date.now(),sku:id,supplier_id:DEFAULT_SUPPLIER,customer:val(f,'customer'),area:val(f,'area'),service:sku.name,type:sku.type,amount:sku.price+sku.fee*sku.count,
        payment:'paid',serviceDate:day,createdAt:demoNow.replace('T',' '),status:'waiting',accepted:false,caregiverId:'',history:[],snapshot:{...sku}};
      d.orders.unshift(o);
      const count=sku.type==='bundle'?sku.count:sku.type==='card'?0:1;
      for(let i=0;i<count;i++){
        const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+i);
        const minutes=Number(start.slice(0,2))*60+Number(start.slice(3))+sku.minutes;
        d.visits.push({id:o.id+'-'+i,orderId:o.id,date:date.toISOString().slice(0,10),start,end:[Math.floor(minutes/60)%24,minutes%60].map(n=>String(n).padStart(2,'0')).join(':'),status:'unassigned',worker:'',checkIn:'',actualEnd:'',note:'待派单',history:[]});
      }
    });
  }
  if(task==='xlsx') return modal('导出 Excel 明细',input('from','开始日期','2026-11-01','required type="date"')+input('to','结束日期',TODAY,'required type="date"')+select('worker','服务明细按实际护工',[['','全部'],...s.caregivers.map(c=>[c.id,c.name])],''),'导出',async f=>{
    if(f.get('from')>f.get('to')) throw Error('结束日期须晚于开始日期');
    const blob=await workbook(ledger(s,f.get('from'),f.get('to'),f.get('worker')));
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='医熙服务与金额明细.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const v=s.visits.find(t=>t.id===id);
  if(!v) return;
  const o=s.orders.find(o=>o.id===v.orderId);
  if(task==='assign') {
    const whole=o.type==='bundle' && !o.accepted;
    const scopes=whole?[['whole','整期主护工']]:o.type==='bundle'?[['once','仅本次替班'],['future','从 '+v.date+' 更换主护工']]:[['once','本次派单']];
    const choices=scope=>candidates(s,v,scope).map(c=>[c.id,c.name+' · '+c.area]);
    save('安排上门人员',select('scope','生效范围',scopes,scopes[0][0])+select('worker','符合技能、区域与档期的护工',choices(scopes[0][0]))+input('note','家属沟通结果'),(d,f)=>assign(d,d.visits.find(t=>t.id===id),val(f,'scope'),val(f,'worker'),val(f,'note'),actor));
    const scope=document.querySelector('#modal [name="scope"]'), worker=document.querySelector('#modal [name="worker"]');
    scope.onchange=()=>{worker.innerHTML=choices(scope.value).map(([id,n])=>option(id,n)).join('')};
  }
  if(task==='respond') return save('模拟护工回应',select('result','接单结果',[['yes','确认接单'],['no','拒绝']])+input('note','回应说明 / 拒单原因'),(d,f)=>demoResponse(d,d.visits.find(v=>v.id===id),f.get('result')==='yes',val(f,'note'),actor));
  if(task==='confirm') return save('完工提醒与争议',select('result','处理方式',[['call','提醒家属 / 电话回访'],['dispute','登记未到场或未完工争议'],['resolve','核实并解决完工争议']])+input('note','沟通与核实结果'),(d,f)=>{
    const visit=d.visits.find(v=>v.id===id), note=val(f,'note'),result=val(f,'result');
    if(visit.confirmed) throw Error('已确认');
    if(result==='dispute') d.cases.unshift({id:'CS-'+Date.now(),orderId:o.id,visitId:id,kind:'完工争议',title:'家属反馈完工争议',description:note,status:'handling',priority:'紧急',createdAt:demoNow.replace('T',' '),assignee:actor,history:[]});
    if(result==='resolve') {
      const cases=d.cases.filter(c=>c.visitId===id && c.kind==='完工争议' && c.status!=='closed');
      if(!cases.length) throw Error('没有待核实的完工争议');
      cases.forEach(c=>{c.status='closed';history(c,actor,'核实结案',note)});
    }
    history(visit,actor,'家属回访',note);confirmDue(d);
  });
}
