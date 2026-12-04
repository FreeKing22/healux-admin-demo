export const TODAY = '2026-12-01';
export const DEFAULT_SUPPLIER = 'SUP-001';

export const labels = {
  unassigned:'待安排', assigned:'待回应', pending: '待审核', approved: '已通过', rejected: '已驳回',
  online: '已上线', offline: '未上线', accepting: '可接单', paused: '暂停接单',
  waiting: '待接单', confirmed: '待服务', in_service: '服务中', review: '待评价',
  completed: '已完成', declined: '已拒单', cancelled: '已取消',
  upcoming: '待上门', enroute: '上门途中', checked: '已签到', serving: '服务中',
  done: '已完工', exception: '履约异常', late: '即将超时',
  free: '无需支付', unpaid: '待支付', paid: '已支付', partial: '部分退款',
  refunded: '已退款', processing: '处理中', success: '退款成功', failed: '退款失败',
  open: '待处理', handling: '处理中', closed: '已结案'
};

const caregivers = [
  ['CG-1001', '林晓梅', '浦东新区', '居家照护、短时照护', 8, 'approved', true, true, 'jade', '护理员证、健康证明', '2026-11-21'],
  ['CG-1002', '周静怡', '徐汇区', '医院陪护、术后照护', 6, 'approved', true, true, 'lavender', '护理员证、健康证明', '2026-11-22'],
  ['CG-1003', '王书兰', '闵行区', '短时照护、助浴服务', 5, 'pending', false, false, 'amber', '护理员证、健康证明', '2026-11-30'],
  ['CG-1004', '陈玉芳', '杨浦区', '居家照护、医院陪护', 10, 'approved', true, true, 'sky', '护理员证、健康证明', '2026-11-23'],
  ['CG-1005', '李曼青', '浦东新区', '居家照护、术后照护', 7, 'approved', true, true, 'jade', '护理员证、健康证明', '2026-11-23'],
  ['CG-1006', '许晨', '长宁区', '医院陪护', 3, 'pending', false, false, 'sky', '护理员证', '2026-12-01'],
  ['CG-1007', '赵文芳', '静安区', '助浴服务、居家照护', 4, 'rejected', false, false, 'lavender', '健康证明', '2026-11-28'],
  ['CG-1008', '沈丽', '虹口区', '居家照护、短时照护', 9, 'approved', true, false, 'amber', '护理员证、健康证明', '2026-11-25'],
  ['CG-1009', '吴晓芸', '普陀区', '术后照护', 11, 'approved', false, false, 'sky', '护理员证、健康证明', '2026-11-24']
].map(([id, name, area, skills, years, audit, live, accepts, tone, documents, submittedAt]) => ({
  id, supplier_id: DEFAULT_SUPPLIER, name, area, skills, years, audit, live, accepts, tone, documents, submittedAt,
  auditNote: audit === 'approved' ? '演示材料核验通过' : audit === 'rejected' ? '待补交护理员证' : '',
  history: []
}));

const orderRows = [
  ['1201', '王女士', '短时照护', 'CG-1001', 'waiting', 'free', 0, 'single', '12-01', '09:42', '12-02', '浦东新区'],
  ['1202', '赵先生', '居家照护', 'CG-1005', 'confirmed', 'paid', 1680, 'bundle', '12-01', '09:15', '12-01', '浦东新区'],
  ['1203', '沈女士', '医院陪护', 'CG-1002', 'in_service', 'paid', 360, 'single', '12-01', '08:53', '12-01', '徐汇区'],
  ['1204', '徐先生', '助浴服务', 'CG-1004', 'cancelled', 'paid', 268, 'single', '12-01', '08:12', '12-01', '杨浦区'],
  ['1205', '俞女士', '短时照护', 'CG-1001', 'waiting', 'paid', 198, 'single', '12-01', '07:54', '12-02', '浦东新区'],
  ['1129', '贺女士', '居家照护', 'CG-1004', 'confirmed', 'paid', 1680, 'bundle', '11-30', '18:12', '12-01', '杨浦区'],
  ['1128', '顾先生', '短时照护', 'CG-1001', 'review', 'free', 0, 'single', '11-30', '14:05', '12-01', '浦东新区'],
  ['1127', '张女士', '医院陪护', 'CG-1002', 'declined', 'free', 0, 'single', '11-30', '10:40', '12-01', '徐汇区'],
  ['1126', '何女士', '术后照护', 'CG-1005', 'waiting', 'free', 0, 'single', '11-29', '15:18', '12-03', '浦东新区'],
  ['1125', '周先生', '短时照护', 'CG-1001', 'completed', 'paid', 198, 'single', '11-29', '11:25', '11-30', '浦东新区'],
  ['1124', '曹女士', '居家照护', 'CG-1005', 'completed', 'paid', 1680, 'bundle', '11-28', '14:11', '11-29', '浦东新区'],
  ['1123', '许先生', '医院陪护', 'CG-1002', 'completed', 'paid', 360, 'single', '11-28', '10:36', '11-29', '徐汇区'],
  ['1122', '袁女士', '助浴服务', 'CG-1004', 'cancelled', 'paid', 268, 'single', '11-27', '16:21', '11-29', '杨浦区'],
  ['1121', '孙女士', '短时照护', 'CG-1001', 'completed', 'free', 0, 'single', '11-26', '09:32', '11-27', '浦东新区'],
  ['1120', '应先生', '居家照护', 'CG-1004', 'completed', 'paid', 480, 'single', '11-25', '14:57', '11-26', '杨浦区'],
  ['1119', '谢女士', '医院陪护', 'CG-1002', 'completed', 'paid', 360, 'single', '11-25', '11:31', '11-26', '徐汇区']
];
const date = value => '2026-' + value;
const orderDates = new Map(orderRows.map(([code, , , , , , , , created]) => [code, date(created).replaceAll('-', '')]));
const orderId = code => 'HL' + orderDates.get(code) + '-' + code.slice(2);
const orders = orderRows.map(([code, customer, service, caregiverId, status, payment, amount, type, created, time, serviceDate, area]) => ({
  id: orderId(code), supplier_id: DEFAULT_SUPPLIER, customer, service, caregiverId, status, payment, amount,
  type, createdAt: date(created) + ' ' + time, serviceDate: date(serviceDate), area, accepted: ['confirmed', 'in_service', 'review', 'completed'].includes(status),
  declineReason: status === 'declined' ? '护工当日已另有服务安排' : '', history: []
}));

const visits = [
  ['1203', '12-01', '09:00', '12:00', 'serving', '09:01', '', '协助日常照料，记录本次服务小结'],
  ['1202', '12-01', '10:30', '12:30', 'enroute', '', '', '家属已确认上门时段'],
  ['1129', '12-01', '11:00', '13:00', 'exception', '', '', '护工上报：暂时无法联系到家属'],
  ['1128', '12-01', '08:00', '09:00', 'done', '08:02', '09:03', '已完成服务清单并提交小结'],
  ['1129', '12-01', '14:00', '16:00', 'upcoming', '', '', '包月照护常规上门'],
  ['1202', '12-01', '16:00', '18:00', 'upcoming', '', '', '包月照护常规上门'],
  ['1202', '12-03', '10:30', '12:30', 'upcoming', '', '', '包月照护常规上门'],
  ['1129', '12-03', '14:00', '16:00', 'upcoming', '', '', '包月照护常规上门'],
  ['1129', '11-30', '10:00', '12:00', 'done', '10:01', '12:03', '已完成服务清单并提交小结'],
  ['1125', '11-30', '09:30', '11:30', 'done', '09:29', '11:30', '已完成服务清单并提交小结'],
  ['1124', '11-29', '09:00', '11:00', 'done', '09:00', '11:05', '已完成服务清单并提交小结'],
  ['1124', '11-29', '14:00', '16:00', 'done', '14:03', '16:01', '已完成服务清单并提交小结'],
  ['1123', '11-29', '08:00', '15:00', 'done', '08:00', '15:00', '已完成服务清单并提交小结'],
  ['1121', '11-27', '15:00', '17:00', 'done', '15:01', '17:00', '已完成服务清单并提交小结'],
  ['1120', '11-26', '10:00', '13:00', 'done', '10:02', '13:01', '已完成服务清单并提交小结'],
  ['1119', '11-26', '09:00', '11:00', 'done', '09:00', '11:03', '已完成服务清单并提交小结']
].map(([code, day, start, end, status, checkIn, actualEnd, note], index) => ({
  id: 'SV-' + (2101 + index), orderId: orderId(code), date: date(day), start, end, status, checkIn, actualEnd, note, history: []
}));

const cases = [
  { id: 'CS-3001', orderId: orderId('1129'), visitId: 'SV-2103', kind: '履约异常', title: '护工暂时无法联系家属', status: 'open', priority: '紧急', createdAt: TODAY + ' 10:36', assignee: '', description: '护工反馈已尝试联系家属，暂时无法接通。请协助确认上门安排。', history: [] },
  { id: 'CS-3002', orderId: orderId('1128'), visitId: 'SV-2104', kind: '投诉', title: '家属反馈服务项目需要核对', status: 'open', priority: '普通', createdAt: TODAY + ' 09:48', assignee: '', description: '家属希望核对本次服务清单，并收到运营回复。', history: [] },
  { id: 'CS-3003', orderId: orderId('1202'), visitId: 'SV-2107', kind: '服务变更', title: '家属申请调整后续上门时段', status: 'handling', priority: '普通', createdAt: TODAY + ' 09:10', assignee: '运营人员', description: '家属希望将下一次上门调整为下午，待与护工核实时间。', history: [{ at: TODAY + ' 09:24', title: '开始处理', note: '已收到申请，待确认护工档期。' }] },
  { id: 'CS-3004', orderId: orderId('1121'), visitId: 'SV-2114', kind: '投诉', title: '家属咨询服务完成记录', status: 'closed', priority: '普通', createdAt: '2026-11-27 18:12', assignee: '运营人员', description: '家属希望了解服务记录查询入口。', history: [{ at: '2026-11-27 18:23', title: '已结案', note: '已说明服务记录入口，家属确认收到。' }] }
];
const refunds = [
  { id: 'RF-4002', orderId: orderId('1120'), amount: 80, reason: '已完成服务的差额退回。', status: 'processing', createdAt: TODAY + ' 09:58', history: [{ at: TODAY + ' 09:58', title: '已提交退款申请', note: '等待演示支付渠道返回结果。' }] },
  { id: 'RF-4001', orderId: orderId('1122'), amount: 268, reason: '家属取消服务，原路退回。', status: 'success', createdAt: '2026-11-27 17:10', successAt: '2026-11-27 17:12', history: [{ at: '2026-11-27 17:12', title: '退款成功', note: '已收到演示支付渠道成功回执。' }] }
];

export function makeSeed() {
  return structuredClone({
    suppliers: [{ id: DEFAULT_SUPPLIER, name: 'HEALUX 演示供应商' }],
    caregivers, orders, visits, cases, refunds
  });
}

export function paymentStatus(state, order) {
  if (order.payment !== 'paid') return order.payment;
  const total = state.refunds.filter(item => item.orderId === order.id && item.status === 'success')
    .reduce((sum, item) => sum + item.amount, 0);
  return total >= order.amount ? 'refunded' : total > 0 ? 'partial' : 'paid';
}

export function refundableAmount(state, order) {
  if (order.payment !== 'paid') return 0;
  return Math.max(0, Math.round((order.snapshot ? refundBreakdown(state,order).max : order.amount) * 100 - state.refunds
    .filter(item => item.orderId === order.id && ['processing', 'success'].includes(item.status))
    .reduce((sum, item) => sum + Math.round(item.amount * 100), 0)) / 100);
}

export function refundBreakdown(s,o) {
  const valid=s.visits.filter(t=>t.orderId===o.id && t.status!=='cancelled');
  const used=valid.filter(t=>['serving','done'].includes(t.status));
  const reserved=valid.filter(t=>!used.includes(t));
  const terms=o.snapshot;
  const incurred=used.length*o.amount/terms.count;
  const fee=reserved.filter(v=>new Date(v.date+'T'+v.start+':00')-new Date(TODAY+'T10:00:00')<terms.late*3600000).length*terms.fee;
  return {used:used.length,reserved:reserved.length,available:Math.max(0,terms.count-valid.length),incurred,fee,max:Math.max(0,Math.round((o.amount-incurred-fee)*100)/100)};
}
