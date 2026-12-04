import { TODAY, refundableAmount } from './data.js';
import {refundBreakdown} from './data.js';
import { esc, money, option } from './ui.js';

const noteField = (name = 'note', label = '跟进说明', placeholder = '', value = '') =>
  `<label class="form-field">${label}<textarea name="${name}" required maxlength="300" placeholder="${esc(placeholder)}">${esc(value)}</textarea></label>`;
const inputField = (name, label, value, attributes = '') =>
  `<label class="form-field">${label}<input name="${name}" value="${esc(value)}" ${attributes}></label>`;
const selectField = (name, label, choices, defaultValue = '') =>
  `<label class="form-field">${label}<select name="${name}">${choices.map(([value, label]) => option(value, label, defaultValue)).join('')}</select></label>`;
const info = text => `<p class="info-box">${esc(text)}</p>`;
const assignments = ['运营人员', '售后值班'];
const followForm = (title, field = noteField()) => ({
  title, submit: '保存记录', body: field + inputField('next', '下次跟进时间（可选）', '', 'type="datetime-local"')
});

const operations = {
  qualification:{
    kind:'caregiver',setup:item=>({title:'签约与关键技能复审',submit:'保存',body:
      selectField('signed','签约状态',[['yes','已签约'],['no','未签约']],item.signed?'yes':'no')+
      inputField('expiry','体检有效期',item.healthExpiry,'required type="date"')+
      (item.pendingSkill?selectField('skill','复审 '+item.pendingSkill,[['keep','待核实'],['pass','通过'],['reject','驳回']]):'')+noteField('note','核实意见')}),
    run:({item,form,add})=>{
      item.signed=form.get('signed')==='yes';item.healthExpiry=required(form,'expiry');
      if(!item.signed || item.healthExpiry<TODAY){item.live=false;item.accepts=false}
      if(item.pendingSkill && ['pass','reject'].includes(form.get('skill'))){
        if(form.get('skill')==='pass')item.skills=Array.from(new Set((item.skills+'、'+item.pendingSkill).split('、'))).join('、');
        item.pendingSkill='';
      }
      add(item,'签约与资质核实',required(form,'note'));return '审核记录已保存';
    }
  },
  'edit-caregiver': {
    kind: 'caregiver', setup: item => ({
      title: '修改护工资料', submit: '保存资料', body: inputField('name', '护工姓名', item.name, 'required maxlength="24"') +
        inputField('area', '服务区域', item.area, 'required maxlength="60"') +
        inputField('skills', '服务项目', item.skills, 'required maxlength="100"') +
        inputField('proof','关键技能变更证明（修改技能时填写）','','maxlength="120"') +
        inputField('years', '从业年限', item.years, 'type="number" required min="0" max="70" step="1"')
    }),
    run: ({ item, form, add }) => {
      const years = Number(form.get('years'));
      if (!Number.isInteger(years) || years < 0 || years > 70) throw Error('请填写有效的从业年限。');
      const skills = required(form, 'skills');
      if(skills!==item.skills) {
        item.pendingSkill=skills;item.skillProof=required(form,'proof');
      }
      Object.assign(item, { name: required(form, 'name'), area: required(form, 'area'), years });
      add(item, '资料已修改', '更新了基础资料与服务信息。');
      return '护工资料已保存';
    }
  },
  'audit-caregiver': {
    kind: 'caregiver', setup: () => ({
      title: '审核护工资料', submit: '提交审核结果',
      body: selectField('result', '审核结果', [['approved', '通过'], ['rejected', '驳回']]) +
        noteField('note', '审核意见', '说明材料核对结果或需要补充的内容') + info('审核驳回后，已上线的护工会下线并暂停接单。')
    }),
    run: ({ item, form, add }) => {
      const result = form.get('result');
      if (!['approved', 'rejected'].includes(result)) throw Error('请选择审核结果。');
      item.auditNote = required(form, 'note');
      item.audit = result;
      if (result === 'rejected') {
        item.live = false;
        item.accepts = false;
      }
      const title = result === 'approved' ? '审核通过' : '审核驳回';
      add(item, title, item.auditNote);
      return title;
    }
  },
  visibility: {
    kind: 'caregiver', setup: item => ({
      title: item.live ? '下线护工' : '上线护工',
      submit: item.live ? '确认下线' : '确认上线',
      body: `<input type="hidden" name="target" value="${item.live ? 'offline' : 'online'}">` +
        info(item.live ? '下线后，护工会从用户端隐藏并暂停接收新预约。已确认的任务保留。' : '上线后，护工将在用户端展示。可以在档案中管理接单状态。')
    }),
    run: ({ item, form, add }) => {
      const online = form.get('target') === 'online';
      if (online === item.live) throw Error('上线状态已发生变化，请重新打开详情。');
      if(online && (!item.signed || item.healthExpiry<TODAY)) throw Error('请先核对签约与体检有效期');
      if (online && item.audit !== 'approved') throw Error('资料审核通过后才可上线。');
      item.live = online;
      if (!online) item.accepts = false;
      add(item, online ? '护工已上线' : '护工已下线', online ? '对用户端开放展示。' : '停止展示并暂停新接单。');
      return online ? '护工已上线' : '护工已下线';
    }
  },
  accepting: {
    kind: 'caregiver', setup: item => ({
      title: item.accepts ? '暂停接单' : '恢复接单', submit: '确认',
      body: `<input type="hidden" name="target" value="${item.accepts ? 'pause' : 'resume'}">` +
        info(item.accepts ? '暂停接单将影响新预约，已确认的上门仍可继续。' : '恢复后，此护工可接收新预约。')
    }),
    run: ({ item, form, add }) => {
      if (!item.live) throw Error('护工上线后可管理接单状态。');
      const accepts = form.get('target') === 'resume';
      if (accepts === item.accepts) throw Error('接单状态已发生变化，请重新打开详情。');
      item.accepts = accepts;
      const title = accepts ? '已恢复接单' : '已暂停接单';
      add(item, title, '');
      return title;
    }
  },
  'follow-order': {
    kind: 'order', setup: () => followForm('记录订单跟进'),
    run: ({ item, form, add }) => saveFollow(item, form, add, '订单跟进', '订单跟进已保存')
  },
  'follow-visit': {
    kind: 'visit', setup: () => followForm('记录服务跟进'),
    run: ({ item, form, add }) => saveFollow(item, form, add, '服务跟进', '服务跟进已保存')
  },
  'remind-visit': {
    kind: 'visit', setup: () => ({
      ...followForm('催办护工', noteField('note', '催办内容', '', '请确认预计到达时间并反馈运营。')),
      submit: '记录催办'
    }),
    run: ({ item, form, add }) => {
      if (item.status === 'done') throw Error('此任务已完工。');
      return saveFollow(item, form, add, '护工催办（演示）', '催办已记录 · 演示未发送通知');
    }
  },
  'assign-case': {
    kind: 'case', setup: item => ({
      title: item.assignee ? '调整工单指派' : '受理并指派工单', submit: '确认指派',
      body: selectField('assignee', '处理人', assignments.map(person => [person, person]), item.assignee) +
        noteField('note', '处理说明', '记录本次指派的原因或下一步')
    }),
    run: ({ item, form, add }) => {
      if (item.status === 'closed') throw Error('工单已结案。');
      const assignee = form.get('assignee');
      if (!assignments.includes(assignee)) throw Error('请选择处理人。');
      const note = required(form, 'note');
      item.assignee = assignee;
      item.status = 'handling';
      add(item, '已指派给' + assignee, note);
      return '工单已受理并指派';
    }
  },
  'follow-case': {
    kind: 'case', setup: () => followForm('记录工单处理', noteField('note', '处理说明')),
    run: ({ item, form, add }) => {
      if (item.status !== 'handling') throw Error('此工单当前不处于处理状态。');
      return saveFollow(item, form, add, '工单处理', '处理记录已保存');
    }
  },
  'close-case': {
    kind: 'case', setup: () => ({
      title: '工单结案', submit: '确认结案', body: noteField('note', '结案结果', '记录处理结果及与用户或护工的沟通')
    }),
    run: ({ item, form, add }) => {
      if (item.status !== 'handling') throw Error('仅处理中的工单可以结案。');
      const note = required(form, 'note');
      item.status = 'closed';
      add(item, '已结案', note);
      return '工单已结案';
    }
  },
  'request-refund': {
    kind: 'order', setup: (item, state) => {
      const balance = refundableAmount(state, item);
      return {
        title: '发起退款', submit: '提交退款申请',
        body: info('购买时规则 · 已履约 '+refundBreakdown(state,item).used+' 次，已预约未用 '+refundBreakdown(state,item).reserved+' 次，未预约 '+refundBreakdown(state,item).available+' 次。已发生 '+money(refundBreakdown(state,item).incurred)+'，扣除上门费 '+money(refundBreakdown(state,item).fee)+'。') + info('本单可退 ' + money(balance) + '。此操作模拟原路退款，不会实际转账。') +
          inputField('amount', '本次退款金额（元）', balance.toFixed(2), `type="number" required min="0.01" max="${balance}" step="0.01"`) +
          noteField('reason', '退款原因', '记录退款原因')
      };
    },
    run: ({ state, item, form, at, add }) => {
      const raw = (form.get('amount') || '').trim();
      const amount = Number(raw);
      const balance = refundableAmount(state, item);
      if (!/^\d+(\.\d{1,2})?$/.test(raw) || !Number.isFinite(amount) || amount <= 0 || amount > balance) {
        throw Error('请填写有效金额，当前最多可退 ' + money(balance) + '。');
      }
      const reason = required(form, 'reason');
      const id = 'RF-' + (Math.max(4000, ...state.refunds.map(refund => Number(refund.id.split('-')[1]))) + 1);
      const refund = { id, orderId: item.id, amount, reason, status: 'processing', createdAt: at, history: [] };
      add(refund, '已提交退款申请', reason);
      add(item, '已发起退款 ' + id, money(amount) + ' · ' + reason);
      state.refunds.unshift(refund);
      return '退款已提交，等待演示渠道回执';
    }
  },
  'reversal-result': {
    kind:'refund',setup:()=>({title:'模拟分账回退回执',submit:'记录回执',body:info('记录原护理公司收款的服务费回退结果。')}),
    run:({item,at,add})=>{
      if(item.status!=='success' || item.reversalStatus!=='回退处理中') throw Error('没有待处理的分账回退');
      item.reversalStatus='已回退';item.reversalAt=at;item.reversalId='RT-'+item.id;
      add(item,'分账回退到账',item.reversalId);return '已记录分账回退到账';
    }
  },
  'refund-result': {
    kind: 'refund', setup: () => ({
      title: '模拟支付渠道回执', submit: '应用模拟回执',
      body: selectField('result', '渠道返回结果', [['success', '退款成功'], ['failed', '退款失败']]) +
        info('这是本地演示动作，真实业务由支付渠道回调更新。')
    }),
    run: ({ state, item, form, at, add }) => {
      if (item.status !== 'processing') throw Error('该退款已有渠道结果。');
      const result = form.get('result');
      if (!['success', 'failed'].includes(result)) throw Error('请选择退款渠道结果。');
      item.status = result;
      if (result === 'success') {item.successAt=at;item.reversalStatus='回退处理中'}
      const title = result === 'success' ? '退款成功' : '退款失败';
      add(item, title, '已收到演示支付渠道回执。');
      const order = state.orders.find(record => record.id === item.orderId);
      add(order, title + ' ' + item.id, money(item.amount));
      return '已记录演示渠道回执';
    }
  }
};

function required(form, name) {
  const value = (form.get(name) || '').trim();
  if (!value) throw Error('请填写完整后提交。');
  return value;
}
function saveFollow(item, form, add, title, result) {
  const note = required(form, 'note');
  const next = form.get('next');
  add(item, title, note + (next ? ' · 下次跟进 ' + next.replace('T', ' ') : ''));
  return result;
}

export function operationForm(name, kind, item, state) {
  const operation = operations[name];
  return operation?.kind === kind ? operation.setup(item, state) : null;
}

export function applyOperation(name, kind, item, state, form, at, actor = '运营人员') {
  const operation = operations[name];
  if (operation?.kind !== kind) throw Error('此操作不可用。');
  const add = (record, title, note) => record.history.unshift({ at, title:actor+' · '+title, note });
  return operation.run({ item, state, form, at, add });
}

export function demoTimestamp() {
  return TODAY + ' ' + new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(new Date());
}
