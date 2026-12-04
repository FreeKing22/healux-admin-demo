import {queue} from './phase.js';
import { TODAY, labels, paymentStatus } from './data.js';
import { esc, icon, money, typeName, caregiverName, getOrder, shortDay, pill, button, action, openAction, routeAction, detailLink, empty, option, table, panelHeading, pageTitle, asText } from './ui.js';

export const pages = {
  dispatch:{label:'派单与确认',icon:'calendar'},settings:{label:'平台设置',icon:'grid'},
  dashboard: { label: '工作台', icon: 'grid' },
  caregivers: { label: '护工管理', icon: 'users', note: '查看护工资料、审核信息，并管理上线和接单状态。' },
  orders: { label: '订单管理', icon: 'order', note: '跟进预约、支付和售后，查看整笔订单的进度。' },
  visits: { label: '上门服务', icon: 'calendar', note: '按每次上门任务查看签到、完工与异常情况。' },
  service: { label: '售后', icon: 'support', note: '处理投诉、履约异常、服务变更和退款。' },
  reports: { label: '数据报表', icon: 'report', note: '查看预约转化、履约表现和售后数据。' }
};
export const filterDefaults = {
  caregivers: { tab: 'all', query: '', page: 1 },
  orders: { tab: 'all', query: '', type: 'all', page: 1 },
  visits: { tab: 'all', query: '', date: TODAY, page: 1 },
  service: { tab: 'all', query: '', page: 1 },
  reports: { type: 'all', service: 'all', period: '7' }
};

const orderHeader = ['订单编号', '客户 / 服务', '护工', '订单状态', '支付状态', '金额', '操作'];
const orderRow = (state, record) => [
  detailLink('order', record.id) + `<span class="subtext">${esc(record.createdAt)}</span>`,
  esc(record.customer) + `<span class="subtext">${esc(record.service)} · ${typeName(record.type)}</span>`,
  esc(caregiverName(state, record.caregiverId)), pill(record.status), pill(paymentStatus(state, record)),
  record.amount ? money(record.amount) : '—', button('详情', openAction('order', record.id), 'text')
];
const navButton = (label, route, tab, date) => button(label, routeAction(route, tab, date), 'text');
const pictogram = (glyph, tone) => `<span class="pictogram ${tone}">${icon(glyph)}</span>`;
function stat({ label, value, hint, glyph, tone = '', attrs = '' }) {
  const tag = attrs ? 'button' : 'div';
  return `<${tag} class="stat" ${attrs ? 'type="button" ' + attrs : ''}>
    <span class="stat-head"><span class="stat-label">${esc(label)}</span>${pictogram(glyph, tone)}</span>
    <strong class="stat-value">${esc(value)}</strong><span class="stat-foot">${esc(hint)}</span>
  </${tag}>`;
}

export function dashboard(state, role) {
  const todayVisits = state.visits.filter(item => item.date === TODAY).sort((a, b) => a.start.localeCompare(b.start));
  const casesOpen = state.cases.filter(item => item.status !== 'closed').length;
  const pendingCaregivers = state.caregivers.filter(item => item.audit === 'pending').length;
  const pendingOrders = state.orders.filter(item => item.status === 'waiting').length;
  const missingVisits = todayVisits.filter(item => item.status === 'exception' || item.status === 'late').length;
  const pendingRefunds = state.refunds.filter(item => item.status === 'processing').length;
  const stats = [
    { label: '待接预约', value: pendingOrders, hint: '等待护工确认接单', glyph: 'order', attrs: routeAction('orders', 'waiting') },
    { label: '今日上门', value: todayVisits.length, hint: `已完工 ${todayVisits.filter(item => item.status === 'done').length} 次`, glyph: 'calendar', tone: 'sky', attrs: routeAction('visits', 'all', TODAY) },
    { label: '待审核护工', value: pendingCaregivers, hint: '待核对资料与资质', glyph: 'verify', tone: 'lavender', attrs: routeAction('caregivers', 'pending') },
    { label: '待处理工单', value: casesOpen, hint: `含 ${state.cases.filter(item => item.status !== 'closed' && item.priority === '紧急').length} 件紧急事项`, glyph: 'support', tone: 'amber', attrs: routeAction('service', 'active') }
  ];
  const tasks = [
    ['两小时内待派 / 待回应','按服务开始时间筛选',queue(state,'urgent').length,'clock','amber',action('queue',{key:'urgent'})],
    ['待安排服务','尚未指定护工',queue(state,'unassigned').length,'order','amber',action('queue',{key:'unassigned'})],
    ['拒单重派','为原服务单重新安排人员',queue(state,'declined').length,'users','rose',action('queue',{key:'declined'})],
    ['临近上门','两小时内将开始的服务',queue(state,'near').length,'calendar','sky',action('queue',{key:'near'})],
    ['超时未到场','跟进实际到场结果',queue(state,'late').length,'alert','rose',action('queue',{key:'late'})],
    ['跟进接单', '确认待接预约的进度', pendingOrders, 'clock', 'amber', routeAction('orders', 'waiting')],
    ['处理履约异常', '查看异常与超时上门任务', missingVisits, 'alert', 'rose', routeAction('visits', 'exception', TODAY)],
    ['审核护工资料', '核对新提交的资质材料', pendingCaregivers, 'verify', 'lavender', routeAction('caregivers', 'pending')],
    ['跟进退款', '查看待返回结果的退款', pendingRefunds, 'wallet', 'sky', routeAction('service', 'refunds')]
  ];
  const agenda = todayVisits.slice(0, 4).map(item => {
    const order = getOrder(state, item.orderId);
    const tone = { exception: 'rose', enroute: 'sky', upcoming: 'amber' }[item.status] || '';
    return `<button type="button" class="agenda-row" ${openAction('visit', item.id)}>
      <span class="agenda-time"><strong>${item.start}</strong><small>${item.end}</small></span>
      <span class="agenda-line ${tone}" aria-hidden="true"></span>
      <span class="agenda-info"><strong>${esc(order.service)}</strong><small>${esc(caregiverName(state, item.worker ?? order.caregiverId))} · ${esc(order.area)} · ${esc(order.customer)}</small></span>${pill(item.status)}
    </button>`;
  }).join('');
  return pageTitle('工作台', role === 'admin' ? '查看今日运营概况及业务进度。' : '查看今天的运营待办和上门安排。',
    `<div class="date-pill">${icon('calendar','small')}<span>2026 年 12 月 1 日 · 周二</span></div>`) +
    `<section class="metrics" aria-label="今日运营概况">${stats.map(stat).join('')}</section>
    <div class="dashboard-grid">
      <section class="panel">${panelHeading('今日服务安排', '', navButton('全部服务', 'visits', 'all', TODAY))}<div class="agenda">${agenda || empty('今日暂无上门服务', '可以在上门服务查看其他日期。')}</div></section>
      <section class="panel">${panelHeading('运营待办', '')}<div class="todo-list">${tasks.map(([label, hint, count, glyph, tone, attrs]) =>
        `<button type="button" class="todo-row" ${attrs}>${pictogram(glyph, tone)}<span><strong>${label}</strong><small>${hint}</small></span><span class="todo-number">${count}</span></button>`).join('')}</div></section>
    </div>
    <section class="panel">${panelHeading('最新订单', '', navButton('全部订单', 'orders'))}${table(orderHeader, state.orders.slice(0, 4).map(order => orderRow(state, order)))}</section>`;
}

const tabs = {
  caregivers: [['all', '全部'], ['pending', '待审核'], ['approved', '已通过'], ['rejected', '已驳回'], ['online', '已上线'], ['offline', '未上线']],
  orders: [['all', '全部'], ['waiting', '待接单'], ['confirmed', '待服务'], ['in_service', '服务中'], ['review', '待评价'], ['completed', '已完成'], ['declined', '已拒单'], ['cancelled', '已取消']],
  visits: [['all', '全部'], ['upcoming', '待上门'], ['progress', '进行中'], ['exception', '异常 / 超时'], ['done', '已完工']],
  service: [['all', '全部工单'], ['active', '待处理'], ['complaints', '投诉'], ['exception', '履约异常'], ['closed', '已结案'], ['refunds', '退款记录']]
};
const place = { caregivers: '搜索护工姓名、编号或服务区域', orders: '搜索订单编号、客户或护工', visits: '搜索服务单号、服务项目或护工', service: '搜索工单 / 退款编号、订单或关键词' };
const byQuery = (query, fields) => fields.some(value => String(value || '').toLowerCase().includes(query));

export function listPage(state, page, filter) {
  const config = pages[page];
  const pageTabs = tabs[page].map(([value, label]) =>
    `<button type="button" aria-pressed="${value === filter.tab}" ${action('filter-tab', { value })}>${label}</button>`).join('');
  const type = page === 'orders' ? `<select data-filter="type" aria-label="订单类型">${option('all', '全部类型', filter.type)}${option('single', '单次', filter.type)}${option('card','次卡',filter.type)}${option('bundle', '包月', filter.type)}</select>` : '';
  const date = page === 'visits' ? `<input class="date-field" type="date" value="${esc(filter.date)}" data-filter="date" aria-label="上门日期">${button(filter.date ? '全部日期' : '回到今日', action('toggle-date'), 'secondary')}` : '';
  return pageTitle(config.label, config.note) + `<section class="panel" aria-label="${config.label}列表">
    <div class="tab-strip" aria-label="状态筛选">${pageTabs}</div>
    <div class="toolbar">
      <label class="search-field">${icon('search', 'small')}<input type="search" data-filter="query" value="${esc(filter.query)}" aria-label="${place[page]}" placeholder="${place[page]}"></label>${type}${date}
    </div><div id="list-results">${listResults(state, page, filter)}</div>
  </section>`;
}

export function listResults(state, page, filter) {
  const query = filter.query.trim().toLowerCase();
  const { tab } = filter;
  let records;
  let columns;
  let buildRow;
  if (page === 'caregivers') {
    records = state.caregivers.filter(item => {
      const matches = tab === 'all' || item.audit === tab || (tab === 'online' && item.live) || (tab === 'offline' && !item.live);
      return matches && byQuery(query, [item.id, item.name, item.area, item.skills]);
    });
    columns = ['护工', '服务区域', '服务项目', '从业', '审核', '上线', '接单', '操作'];
    buildRow = item => [
      `<div class="inline-profile"><span class="avatar ${item.tone}">${esc(item.name[0])}</span><div><strong>${esc(item.name)}</strong><span class="subtext">${item.id}</span></div></div>`,
      esc(item.area), esc(item.skills), `${item.years} 年`, pill(item.audit), pill(item.live ? 'online' : 'offline'),
      pill(item.accepts ? 'accepting' : 'paused'), button('档案', openAction('caregiver', item.id), 'text')
    ];
  }
  if (page === 'orders') {
    records = state.orders.filter(item => (tab === 'all' || item.status === tab) && (filter.type === 'all' || filter.type === item.type) &&
      byQuery(query, [item.id, item.customer, item.service, caregiverName(state, item.caregiverId)]));
    columns = orderHeader;
    buildRow = item => orderRow(state, item);
  }
  if (page === 'visits') {
    records = state.visits.filter(item => {
      const order = getOrder(state, item.orderId);
      const matches = tab === 'all' || item.status === tab || (tab === 'progress' && ['enroute', 'checked', 'serving'].includes(item.status)) ||
        (tab === 'exception' && item.status === 'late');
      return matches && (!filter.date || filter.date === item.date) &&
        byQuery(query, [item.id, order.id, order.service, caregiverName(state, item.worker ?? order.caregiverId), order.customer]);
    }).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
    columns = ['上门服务单', '约定时段', '护工 / 区域', '状态', '实际签到', '操作'];
    buildRow = item => {
      const order = getOrder(state, item.orderId);
      return [detailLink('visit', item.id) + `<span class="subtext">${esc(order.service)}</span>`,
        asText(item.start + '–' + item.end) + `<span class="subtext">${esc(item.date)}</span>`,
        esc(caregiverName(state, item.worker ?? order.caregiverId)) + `<span class="subtext">${esc(order.area)}</span>`,
        pill(item.status), asText(item.checkIn), button('详情', openAction('visit', item.id), 'text')];
    };
  }
  if (page === 'service' && tab !== 'refunds') {
    records = state.cases.filter(item => (tab === 'all' || (tab === 'active' && item.status !== 'closed') || (tab === 'complaints' && item.kind === '投诉') ||
      (tab === 'exception' && item.kind === '履约异常') || (tab === 'closed' && item.status === 'closed')) &&
      byQuery(query, [item.id, item.title, item.kind, item.orderId]));
    columns = ['工单', '关联订单', '类型', '优先级', '状态', '处理人', '操作'];
    buildRow = item => [
      detailLink('case', item.id, item.title) + `<span class="subtext">${esc(item.id)} · ${esc(item.createdAt)}</span>`,
      detailLink('order', item.orderId), esc(item.kind), pill(item.priority === '紧急' ? 'exception' : '', item.priority),
      pill(item.status), asText(item.assignee), button('详情', openAction('case', item.id), 'text')
    ];
  }
  if (page === 'service' && tab === 'refunds') {
    records = state.refunds.filter(item => byQuery(query, [item.id, item.orderId, item.reason, labels[item.status]]));
    columns = ['退款编号', '关联订单', '退款金额', '状态', '申请时间', '操作'];
    buildRow = item => [detailLink('refund', item.id), detailLink('order', item.orderId), money(item.amount), pill(item.status),
      esc(item.createdAt), button('详情', openAction('refund', item.id), 'text')];
  }
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
  const number = Math.min(totalPages, filter.page);
  const current = records.slice((number - 1) * pageSize, number * pageSize);
  const pager = (label, value, disabled) => `<button type="button" class="button secondary" ${action('pagination', { value })}${disabled ? ' disabled' : ''}>${label}</button>`;
  return table(columns, current.map(buildRow)) + `<div class="table-foot"><span>共 ${records.length} 条</span><div class="pager">
    ${pager('上一页', number - 1, number === 1)}<span>${number} / ${totalPages}</span>${pager('下一页', number + 1, number === totalPages)}</div></div>`;
}

function relativeDay(days) {
  const date = new Date(TODAY + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function reportData(state, filter) {
  const days = Array.from({ length: Number(filter.period) }, (_, i) => relativeDay(i + 1 - Number(filter.period)));
  const allOrders = state.orders.filter(order => (filter.type === 'all' || order.type === filter.type) &&
    (filter.service === 'all' || order.service === filter.service));
  const ids = new Set(allOrders.map(item => item.id));
  const matches = date => date >= days[0] && date <= TODAY;
  const createdOn = item => item.createdAt.slice(0, 10);
  const orders = allOrders.filter(item => matches(createdOn(item)));
  const visits = state.visits.filter(item => ids.has(item.orderId) && matches(item.date));
  const cases = state.cases.filter(item => ids.has(item.orderId) && matches(createdOn(item)));
  const refunds = state.refunds.filter(item => ids.has(item.orderId) && item.status === 'success' && matches(item.successAt.slice(0, 10)));
  const totals = {
    orders: orders.length, accepted: orders.filter(item => item.accepted).length, planned: visits.length,
    done: visits.filter(item => item.status === 'done').length, exception: visits.filter(item => item.status === 'exception').length,
    complaints: cases.filter(item => item.kind === '投诉').length,
    refunds: refunds.reduce((sum, item) => sum + item.amount, 0)
  };
  const daily = days.map(day => ({
    day,
    orders: orders.filter(item => createdOn(item) === day).length,
    accepted: orders.filter(item => createdOn(item) === day && item.accepted).length,
    done: visits.filter(item => item.date === day && item.status === 'done').length,
    exception: visits.filter(item => item.date === day && item.status === 'exception').length,
    complaints: cases.filter(item => createdOn(item) === day && item.kind === '投诉').length,
    refunds: refunds.filter(item => item.successAt.startsWith(day)).reduce((sum, item) => sum + item.amount, 0)
  }));
  return { totals, daily, orders, visits, cases, refunds };
}
const share = (part, whole) => whole ? Math.round(part / whole * 100) + '%' : '—';

export function reports(state, filter) {
  const { totals, daily, orders } = reportData(state, filter);
  const peak = Math.max(4, Math.ceil(Math.max(...daily.flatMap(row => [row.orders, row.done])) / 4) * 4);
  const chart = `<div class="chart-body">
    <div class="chart-legend"><span class="legend-key"><span class="color-key"></span>新增订单</span><span class="legend-key"><span class="color-key light"></span>完工任务</span></div>
    <div class="bar-chart" role="img" aria-label="订单与上门完工趋势，明细见下方数据表">
      <div class="axis">${[4, 3, 2, 1, 0].map(tick => `<span>${peak * tick / 4}</span>`).join('')}</div>
      <div class="plot"><div class="plot-bars">${daily.map(row => `<div class="bar-pair" title="${row.day}，新增 ${row.orders}，完工 ${row.done}"><span class="bar" style="height:${row.orders / peak * 100}%"></span><span class="bar light" style="height:${row.done / peak * 100}%"></span></div>`).join('')}</div>
      <div class="x-labels">${daily.map((row, index) => `<span>${daily.length <= 7 || index % 2 === 0 || index === daily.length - 1 ? shortDay(row.day) : ''}</span>`).join('')}</div></div>
    </div></div>`;
  const distribution = [...new Set(orders.map(item => item.service))].map(service => [service, orders.filter(item => item.service === service).length]).sort((a, b) => b[1] - a[1]);
  const stats = [
    { label: '新增订单', value: totals.orders, hint: '选定期间提交的订单', glyph: 'order' },
    { label: '护工接单率', value: share(totals.accepted, totals.orders), hint: `${totals.accepted} / ${totals.orders} 笔订单已接单`, glyph: 'users', tone: 'sky' },
    { label: '上门完工率', value: share(totals.done, totals.planned), hint: `${totals.done} / ${totals.planned} 次排定上门`, glyph: 'check', tone: 'lavender' },
    { label: '成功退款金额', value: money(totals.refunds), hint: `投诉 ${totals.complaints} 件 · 履约异常 ${totals.exception} 次`, glyph: 'wallet', tone: 'amber' }
  ];
  return pageTitle('数据报表', pages.reports.note, button('导出 Excel 明细',action('platform',{task:'xlsx'}),'secondary',icon('download','small')) + button('导出汇总 CSV', action('export'), 'secondary')) +
    `<div class="panel report-filter" aria-label="报表筛选">
      <div class="filter-field"><label for="report-period">统计周期</label><select id="report-period" data-filter="period">${option('7', '最近 7 天', filter.period)}${option('14', '最近 14 天', filter.period)}</select></div>
      <div class="filter-field"><label for="report-type">订单类型</label><select id="report-type" data-filter="type">${option('all', '全部类型', filter.type)}${option('single', '单次', filter.type)}${option('card','次卡',filter.type)}${option('bundle', '包月', filter.type)}</select></div>
      <div class="filter-field"><label for="report-service">服务项目</label><select id="report-service" data-filter="service">${option('all', '全部项目', filter.service)}${[...new Set(state.orders.map(item => item.service))].map(service => option(service, service, filter.service)).join('')}</select></div>
      <span class="quiet">${daily[0].day} 至 ${TODAY}</span>
    </div>
    <section class="metrics" aria-label="报表指标">${stats.map(stat).join('')}</section>
    <div class="report-grid">
      <section class="panel">${panelHeading('订单与上门趋势')}${chart}</section>
      <section class="panel">${panelHeading('服务项目分布', '按新增订单数统计')}<div class="distribution">
        ${distribution.map(([label, count]) => `<div class="distribution-line"><span>${esc(label)}</span><span class="distribution-track"><span class="distribution-fill" style="width:${count / distribution[0][1] * 100}%"></span></span><strong>${count}</strong></div>`).join('') || empty('暂无订单', '可调整统计条件。')}
      </div></section>
    </div>
    <section class="panel">${panelHeading('按日明细')}${table(['日期', '新增订单', '护工接单', '上门完工', '履约异常', '投诉', '成功退款'],
      [...daily].reverse().map(row => [button(row.day, action('report-day', { value: row.day }), 'text'), row.orders, row.accepted, row.done, row.exception, row.complaints, money(row.refunds)]))}</section>`;
}
