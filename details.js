import { paymentStatus, refundableAmount } from './data.js';
import { esc, icon, money, typeName, caregiverName, getOrder, pill, button, action, openAction, detailLink, asText } from './ui.js';

export const detailCollections = { caregiver: 'caregivers', order: 'orders', visit: 'visits', case: 'cases', refund: 'refunds' };
const section = (title, content) => `<section class="detail-section"><h3>${esc(title)}</h3>${content}</section>`;
const fields = entries => `<dl class="data-grid">${entries.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
const info = text => `<p class="info-box">${esc(text)}</p>`;
const history = (records, fallback = '暂无跟进记录。') => records.length ? `<ol class="history">${records.map(item => `<li>
  <strong>${esc(item.title)}</strong> <time>${esc(item.at)}</time>${item.note ? `<p>${esc(item.note)}</p>` : ''}
</li>`).join('')}</ol>` : `<p class="quiet">${esc(fallback)}</p>`;
const list = (rows, fallback) => rows.length ? `<div class="detail-list">${rows.map(([leading, trailing]) =>
  `<div class="detail-row"><span>${leading}</span><span>${trailing}</span></div>`).join('')}</div>` : `<p class="quiet">${esc(fallback)}</p>`;
const operation = (label, form, tone = 'secondary') => button(label, action('form', { form }), tone);

function caregiverDetails(item, canOperate) {
  const options = [operation('签约与技能复审','qualification'),operation('修改资料', 'edit-caregiver'), operation('审核资料', 'audit-caregiver')];
  if (item.live) options.push(operation(item.accepts ? '暂停接单' : '恢复接单', 'accepting'));
  if (item.audit === 'approved' || item.live) options.push(operation(item.live ? '下线护工' : '上线护工', 'visibility', item.live ? 'danger' : 'primary'));
  return {
    title: item.name, subtitle: `护工档案 · ${item.id}`,
    body: section('资料与服务状态', fields([
      ['所属供应商',asText(item.supplier_id)],['签约',item.signed?'已签约':'未签约'],['体检有效期',asText(item.healthExpiry)],['待复审技能',asText(item.pendingSkill)],['技能材料',asText(item.skillProof)],['服务区域', asText(item.area)], ['从业年限', `${item.years} 年`], ['服务项目', asText(item.skills)],
      ['审核状态', pill(item.audit)], ['上线状态', pill(item.live ? 'online' : 'offline')],
      ['接单状态', pill(item.accepts ? 'accepting' : 'paused')]
    ])) + section('审核材料', fields([
      ['已提交材料', asText(item.documents)], ['提交时间', asText(item.submittedAt)], ['审核意见', asText(item.auditNote)]
    ])) + (canOperate && item.audit !== 'approved' && !item.live ? section('上线条件', info('资料审核通过后，可操作护工上线。')) : '') +
      section('操作记录', history(item.history, '暂无操作记录。')),
    buttons: canOperate ? options : []
  };
}

function orderDetails(state, item, canOperate) {
  const visits = state.visits.filter(visit => visit.orderId === item.id).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const cases = state.cases.filter(record => record.orderId === item.id);
  const refunds = state.refunds.filter(refund => refund.orderId === item.id);
  const done = visits.filter(visit => visit.status === 'done').length;
  const balance = refundableAmount(state, item);
  const options = [operation('记录订单跟进', 'follow-order', 'primary')];
  if (balance > 0) options.unshift(operation('发起退款', 'request-refund'));
  return {
    title: '订单详情', subtitle: item.id,
    body: section('预约信息', fields([
      ['服务项目', `${esc(item.service)} · ${typeName(item.type)}`], ['预约人', asText(item.customer)],
      ['所属供应商',asText(item.supplier_id)],['签约',item.signed?'已签约':'未签约'],['体检有效期',asText(item.healthExpiry)],['待复审技能',asText(item.pendingSkill)],['技能材料',asText(item.skillProof)],['服务区域', asText(item.area)], ['护工', asText(caregiverName(state, item.caregiverId))],
      ['订单状态', pill(item.status)], ['创建时间', asText(item.createdAt)],
      ...(item.declineReason ? [['拒单原因', asText(item.declineReason)]] : [])
    ])) + section('支付与退款', fields([
      ['原收款方',asText(item.snapshot.merchant)],['成交规则',asText('共 '+item.snapshot.count+' 次，临近 '+item.snapshot.late+' 小时取消扣上门费')],['平台分账',money(item.amount*item.snapshot.share/100)],['支付流水',item.payment==='paid'?asText('WX-'+item.id):'—'],['支付状态', pill(paymentStatus(state, item))], ['原支付金额', item.payment === 'paid' ? money(item.amount) : '—'],
      ['可退金额', item.payment === 'paid' ? money(balance) : '—'],
      ['支付渠道', item.payment === 'paid' ? '微信支付（演示）' : '—']
    ]) + (refunds.length ? `<div class="detail-section">${list(refunds.map(record =>
      [detailLink('refund', record.id) + ' · ' + money(record.amount), pill(record.status)]), '')}</div>` : '')) +
      section(item.type==='card'?'次卡记录 · 已用 '+done+' / 已约 '+(visits.length-done)+' / 可用 '+Math.max(0,item.snapshot.count-visits.length):item.type === 'bundle' ? `上门进度 · ${done}/${visits.length} 次已完工` : '上门任务', list(visits.map(visit => [
        detailLink('visit', visit.id, `${visit.date} ${visit.start}–${visit.end}`), pill(visit.status)
      ]), '护工确认接单后可查看上门任务。')) +
      section('关联售后', list(cases.map(record => [detailLink('case', record.id, record.title), pill(record.status)]), '暂无关联工单。')) +
      section('订单跟进记录', history(item.history)),
    buttons: canOperate ? options : []
  };
}

function visitDetails(state, item, canOperate) {
  const order = getOrder(state, item.orderId);
  const cases = state.cases.filter(record => record.visitId === item.id);
  const options = [operation('记录跟进', 'follow-visit')];
  if (item.status !== 'done') options.push(operation('催办护工', 'remind-visit', 'primary'));
  return {
    title: order.service, subtitle: `上门服务单 · ${item.id}`,
    body: section('服务信息', fields([
      ['上门日期', asText(item.date)], ['约定时段', asText(item.start + '–' + item.end)],
      ['指派护工', asText(caregiverName(state, item.worker ?? order.caregiverId))], ['预约人 / 区域', asText(order.customer + ' · ' + order.area)],
      ['任务状态', pill(item.status)], ['关联订单', detailLink('order', order.id)],
      ['实际到场', asText(item.checkIn)],['实际开工',asText(item.startedAt || (item.checkIn && ['serving','done'].includes(item.status)?item.date+' '+item.checkIn:''))], ['实际完工', asText(item.actualEnd)]
    ])) + section('履约备注', info(item.note)) +
      section('关联工单', list(cases.map(record => [detailLink('case', record.id, record.title), pill(record.status)]), '暂无关联工单。')) +
      section('运营跟进记录', history(item.history)),
    buttons: canOperate ? options : []
  };
}

function caseDetails(state,item, canOperate) {
  const options = item.status === 'closed' ? [] : [
    operation(item.assignee ? '调整指派' : '受理并指派', 'assign-case', item.status === 'open' ? 'primary' : 'secondary'),
    ...(item.status === 'handling' ? [operation('记录处理', 'follow-case'), operation('结案', 'close-case', 'primary')] : [])
  ];
  return {
    title: item.title, subtitle: `售后工单 · ${item.id}`,
    body: section('工单信息', fields([
      ['问题类型', asText(item.kind)], ['当前状态', pill(item.status)],
      ['优先级', pill(item.priority === '紧急' ? 'exception' : '', item.priority)], ['处理人', asText(item.assignee)],
      ['关联订单', detailLink('order', item.orderId)], ['关联上门任务', item.visitId ? detailLink('visit', item.visitId) : '—'],
      ['涉诉护工', asText(caregiverName(state,state.visits.find(v=>v.id===item.visitId)?.worker || getOrder(state,item.orderId).caregiverId))],
      ['关联退款',state.refunds.filter(r=>r.orderId===item.orderId).map(r=>detailLink('refund',r.id)).join(' ') || '—'], ['创建时间', asText(item.createdAt)]
    ])) + section('问题说明', info(item.description)) + section('处理记录', history(item.history)),
    buttons: canOperate ? options : []
  };
}

function refundDetails(state,item, canOperate) {
  return {
    title: '退款详情', subtitle: item.id,
    body: section('退款信息', fields([
      ['关联订单', detailLink('order', item.orderId)], ['退款金额', money(item.amount)],
      ['当前结果', pill(item.status)], ['申请时间', asText(item.createdAt)],
      ['收款方',asText(getOrder(state,item.orderId).snapshot.merchant)],['平台分账回退',(item.reversalStatus || (item.status==='success'?'已回退':'待退款回执'))+' · '+money(item.amount*getOrder(state,item.orderId).snapshot.share/100)],['原退款渠道', '微信支付（演示）'], ['成功回执时间', asText(item.successAt)]
    ])) + section('退款原因', info(item.reason)) + section('处理记录', history(item.history)) +
      (item.status === 'processing' ? section('演示回执', info('可模拟支付渠道返回成功或失败。此操作只更新本地演示数据。')) : ''),
    buttons: canOperate && item.reversalStatus==='回退处理中' ? [operation('模拟分账回退回执','reversal-result','primary')] : canOperate && item.status === 'processing' ? [operation('模拟渠道回执', 'refund-result', 'primary')] : []
  };
}

export function renderDetail(state, kind, item, canOperate) {
  const build = { caregiver: () => caregiverDetails(item, canOperate), order: () => orderDetails(state, item, canOperate),
    visit: () => visitDetails(state, item, canOperate), case: () => caseDetails(state,item, canOperate), refund: () => refundDetails(state,item, canOperate) };
  const { title, subtitle, body, buttons } = build[kind]();
  return `<header class="dialog-head"><div><h2 id="detail-title" tabindex="-1">${esc(title)}</h2><p>${esc(subtitle)}</p></div>
  <button type="button" class="icon-button" aria-label="关闭详情" ${action('close-detail')}>${icon('close')}</button></header>
  <div class="drawer-main">${body}</div>${buttons.length ? `<div class="drawer-actions">${buttons.join('')}</div>` : ''}`;
}
