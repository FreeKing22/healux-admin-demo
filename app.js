import { TODAY, makeSeed } from './data.js';
import { esc, icon, button, action, openAction, money, getOrder, caregiverName, empty } from './ui.js';
import { pages, filterDefaults, dashboard, listPage, listResults, reportData, reports } from './views.js';
import { detailCollections, renderDetail } from './details.js';
import { operationForm, applyOperation, demoTimestamp } from './operations.js';

import {prepare,access,confirmDue} from './phase.js';
import {dispatchPage,settingsPage,platformDialog} from './platform.js';
let queueTab='urgent';
const DATA_KEY = 'healux-admin-demo-data-v1';
const ROLE_KEY = 'healux-admin-demo-role-v1';
const roles = { operator: '运营人员', admin: '平台管理员' };
const content = document.querySelector('#content');
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const drawer = document.querySelector('#detail');
const modal = document.querySelector('#modal');
const toast = document.querySelector('#toast');

const stored = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
function persist(key, value) {
  try { localStorage.setItem(key, value); } catch { /* A restricted browser can still use in-memory data. */ }
}
function readState() {
  try {
    const raw = stored(DATA_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
let state = confirmDue(prepare(readState() || makeSeed()));
let role = stored(ROLE_KEY) || 'operator';
if(!state.accounts.some(a=>a.id===role && a.active)) role=state.accounts.find(a=>a.active).id;
const can=p=>access(state,role).powers.includes(p);
const visible=p=>access(state,role).menus.includes(p);
const actor=()=>state.accounts.find(a=>a.id===role)?.name || '';
const detailMenu={caregiver:'caregivers',order:'orders',visit:'visits',case:'service',refund:'service'};
let filters = structuredClone(filterDefaults);
let activePage;
let activeDetail;
let detailTrail = [];
let toastTimer;
let mobileOpen = false;

function currentPage() {
  const requested = location.hash.slice(1);
  return Object.hasOwn(pages, requested) && visible(requested) ? requested : access(state,role).menus[0] || 'locked';
}
function goTo(next, filter, date) {
  if (!visible(next)) return;
  if (filter || date) {
    filters[next] = { ...filterDefaults[next], ...(filter ? { tab: filter } : {}) };
    if (next === 'visits' && date) filters[next].date = date;
  } else if (filters[next]) {
    filters[next] = structuredClone(filterDefaults[next]);
  }
  setMobile(false);
  if (activePage === next) {
    renderPage();
    content.focus({ preventScroll: true });
  } else {
    location.hash = next;
  }
}
function navigation() {
  const nav = route => `<a class="nav-link" href="#${route}" ${activePage === route ? 'aria-current="page"' : ''}>${icon(pages[route].icon)}${pages[route].label}</a>`;
  return `<a class="brand" href="#dashboard" aria-label="医熙照护工作台"><img src="./assets/favicon.png" width="42" height="42" alt="">
    <span><span class="brand-name">医熙照护</span><span class="brand-en">HEALUX</span></span></a>
    <nav aria-label="主菜单"><div class="nav-block"><p class="nav-heading">日常运营</p><div class="nav-list">${['dashboard', 'caregivers', 'orders', 'visits','dispatch', 'service'].filter(visible).map(nav).join('')}</div></div>
    <div class="nav-block"><div class="nav-list">${['reports','settings'].filter(visible).map(nav).join('')}</div></div></nav>
    <div class="sidebar-bottom"><span class="demo-dot" aria-hidden="true"></span>管理端演示</div>`;
}
function header() {
  return `<div class="breadcrumb"><button type="button" class="icon-button mobile-menu" aria-label="打开主菜单" aria-expanded="${mobileOpen}" ${action('mobile-menu')}>${icon('menu')}</button>
    <span>运营管理后台</span><span class="crumb-divider" aria-hidden="true">/</span><strong>${pages[activePage].label}</strong></div>
    <div class="top-actions"><button type="button" class="icon-button" aria-label="全局搜索" title="全局搜索" ${action('search')}>${icon('search')}</button>
    <details class="role-picker"><summary class="role-summary" aria-label="切换演示角色，当前${esc(actor())}"><span class="role-icon">${icon('person', 'small')}</span><span>${esc(actor())}</span>${icon('down', 'small')}</summary>
    <div class="role-menu">${state.accounts.filter(a=>a.active).map(({id:value,name:label}) =>
      `<button type="button" aria-pressed="${role === value}" ${action('role', { value })}>${icon(value === 'admin' ? 'report' : 'person', 'small')}${esc(label)}${role === value ? icon('check', 'small') : ''}</button>`).join('')}
    <hr><button type="button" ${action('reset')}>${icon('reset', 'small')}重置演示数据</button></div></details></div>`;
}
function renderPage({ shell = true } = {}) {
  activePage = currentPage();
  if(activePage==='locked') {
    topbar.innerHTML=state.accounts.filter(a=>a.active).map(a=>button(a.name,action('role',{value:a.id}))).join('');
    sidebar.innerHTML='';content.textContent='该演示账号已停用，请切换账号。';return;
  }
  document.title = pages[activePage].label + ' · 医熙照护';
  if (shell) {
    sidebar.innerHTML = navigation();
    topbar.innerHTML = header();
  }
  content.innerHTML = activePage==='dispatch' ? dispatchPage(state,queueTab,can('dispatch')) :
    activePage==='settings' ? settingsPage(state,can('manage')) : activePage === 'dashboard' ? dashboard(state, role) :
    activePage === 'reports' ? reports(state, filters.reports) : listPage(state, activePage, filters[activePage]);
  if(!can('export')) content.querySelectorAll('[data-task="xlsx"],[data-action="export"]').forEach(b=>b.remove());
}
function renderListResults() {
  const result = content.querySelector('#list-results');
  if (result) result.innerHTML = listResults(state, activePage, filters[activePage]);
}
function setMobile(open) {
  mobileOpen = open;
  document.body.classList.toggle('nav-open', open);
  topbar.querySelector('.mobile-menu')?.setAttribute('aria-expanded', String(open));
}
function notification(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3800);
}
const find = (model, kind, id) => model[detailCollections[kind]]?.find(item => item.id === id);
function showDetail(kind, id, fromHistory = false) {
  if (!visible(detailMenu[kind]) || !find(state, kind, id)) return;
  if (modal.open) modal.close();
  if (activeDetail && drawer.open && !fromHistory && (activeDetail.kind !== kind || activeDetail.id !== id)) detailTrail.push(activeDetail);
  if (!drawer.open) detailTrail = [];
  activeDetail = { kind, id };
  updateDetail(true);
  if (!drawer.open) drawer.showModal();
  drawer.querySelector('h2').focus({ preventScroll: true });
}
function updateDetail(resetScroll = false) {
  if (!activeDetail) return;
  const { kind, id } = activeDetail;
  const item = find(state, kind, id);
  if (!item) {
    if (drawer.open) drawer.close();
    return;
  }
  const scroll = resetScroll ? 0 : drawer.querySelector('.drawer-main')?.scrollTop || 0;
  drawer.innerHTML = renderDetail(state, kind, item, can('operate') || can('refund'));
  drawer.querySelectorAll('[data-form]').forEach(b=>{if(!can(operationPermission(b.dataset.form))) b.remove()});
  if (detailTrail.length) {
    drawer.querySelector('.dialog-head').insertAdjacentHTML('afterbegin',
      button('返回', action('detail-back'), 'text'));
  }
  drawer.querySelector('.drawer-main').scrollTop = scroll;
}
drawer.addEventListener('close', () => {
  if (!drawer.open) {
    activeDetail = null;
    detailTrail = [];
  }
});

function openModal(title, body, submitLabel, onSubmit) {
  modal.innerHTML = `<header class="dialog-head"><div><h2 id="modal-title" tabindex="-1">${esc(title)}</h2></div>
    <button type="button" class="icon-button" aria-label="关闭弹窗" ${action('close-modal')}>${icon('close')}</button></header>
    ${onSubmit ? `<form class="modal-body">${body}<p class="form-error" role="alert" hidden></p>
      <div class="modal-actions">${button('取消', action('close-modal'))}<button class="button primary" type="submit">${esc(submitLabel)}</button></div></form>` :
    `<div class="modal-body">${body}</div>`}`;
  if (onSubmit) {
    const form = modal.querySelector('form');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      const error = form.querySelector('.form-error');
      submit.disabled = true;
      error.hidden = true;
      try {
        await onSubmit(new FormData(form));
        modal.close();
      } catch (caught) {
        error.textContent = caught.message;
        error.hidden = false;
      } finally {
        submit.disabled = false;
      }
    });
  }
  if (!modal.open) modal.showModal();
  (modal.querySelector('input:not([type="hidden"]), select, textarea') || modal.querySelector('h2')).focus({ preventScroll: true });
}
function writeState(update) {
  const write = () => {
    const draft = prepare(structuredClone(readState() || state));
    const result = update(draft);
    state = confirmDue(draft);
    persist(DATA_KEY, JSON.stringify(state));
    renderPage();
    updateDetail();
    return result;
  };
  return navigator.locks ? navigator.locks.request(DATA_KEY, write) : Promise.resolve().then(write);
}
function operationPermission(name) {return ['request-refund','refund-result','reversal-result'].includes(name)?'refund':'operate'}
function showOperation(formName) {
  if (!can(operationPermission(formName)) || !activeDetail) return;
  const { kind, id } = activeDetail;
  const item = find(state, kind, id);
  const configuration = operationForm(formName, kind, item, state);
  if (!configuration) return;
  openModal(configuration.title, configuration.body, configuration.submit, async form => {
    if (!can(operationPermission(formName))) throw Error('当前账号没有操作权限');
    const message = await writeState(draft => {
      if(!access(draft,role).powers.includes(operationPermission(formName))) throw Error('授权已更新');
      const latest = find(draft, kind, id);
      if (!latest) throw Error('此记录已不存在。');
      return applyOperation(formName, kind, latest, draft, form, demoTimestamp(), actor());
    });
    notification(message);
  });
}
function globalSearchResults(query) {
  const key = query.trim().toLowerCase();
  if (!key) return '<p class="quiet">可通过护工、订单、上门任务或工单查找记录。</p>';
  const matches = fields => fields.some(field => String(field || '').toLowerCase().includes(key));
  const records = [
    ...state.caregivers.map(item => ['caregiver', item.id, '护工', [item.name, item.area, item.id]]),
    ...state.orders.map(item => ['order', item.id, '订单', [item.customer + ' · ' + item.service, item.id, caregiverName(state, item.caregiverId)]]),
    ...state.visits.map(item => ['visit', item.id, '上门任务', [getOrder(state, item.orderId).service, item.id, item.date]]),
    ...state.cases.map(item => ['case', item.id, '工单', [item.title, item.id, item.kind]]),
    ...state.refunds.map(item => ['refund', item.id, '退款', [item.reason, item.id, item.orderId]])
  ].filter(([kind, , , fields]) => visible(detailMenu[kind]) && matches(fields)).slice(0, 12);
  return records.length ? records.map(([kind, id, label, fields]) =>
    `<button type="button" class="search-result" ${openAction(kind, id)}>${esc(label)} · ${esc(fields[0])}<span class="subtext">${esc(id)}</span></button>`).join('') :
    empty('未找到相关记录', '可以换一个关键词。');
}
function showSearch() {
  openModal('全局搜索', `<label class="search-field">${icon('search', 'small')}<input aria-label="搜索关键词" type="search" data-global-search placeholder="输入编号、护工或关键词"></label>
    <div class="search-results" id="search-results">${globalSearchResults('')}</div>`);
  modal.querySelector('input').focus();
}
function showReportDay(day) {
  if (!visible('reports')) return;
  const records = reportData(state, filters.reports);
  const groups = [
    ['order', '新增订单', records.orders.filter(item => item.createdAt.startsWith(day)), item => item.customer + ' · ' + item.service],
    ['visit', '完工任务', records.visits.filter(item => item.date === day && item.status === 'done'), item => getOrder(state, item.orderId).service + ' · ' + item.start],
    ['visit', '履约异常', records.visits.filter(item => item.date === day && item.status === 'exception'), item => getOrder(state, item.orderId).service + ' · ' + item.start],
    ['case', '投诉工单', records.cases.filter(item => item.kind === '投诉' && item.createdAt.startsWith(day)), item => item.title],
    ['refund', '成功退款', records.refunds.filter(item => item.successAt.startsWith(day)), item => money(item.amount)]
  ];
  const items = groups.flatMap(([kind, label, group, describe]) => group.map(item =>
    `<button type="button" class="search-result" ${openAction(kind, item.id)}>${esc(label)} · ${esc(describe(item))}<span class="subtext">${esc(item.id)}</span></button>`));
  openModal(day + ' 业务明细', `<div class="search-results">${items.join('') || empty('当日无业务记录', '可选择其他统计日期。')}</div>`);
}
function exportReport() {
  if (!visible('reports') || !can('export')) return;
  const { daily } = reportData(state, filters.reports);
  const csv = [['日期', '新增订单', '护工接单', '上门完工', '履约异常', '投诉', '成功退款金额（元）'],
    ...daily.map(row => [row.day, row.orders, row.accepted, row.done, row.exception, row.complaints, row.refunds.toFixed(2)])]
    .map(row => row.join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = '医熙照护报表-' + TODAY + '.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notification('报表已导出');
}
function switchRole(value) {
  if (!state.accounts.some(a=>a.id===value && a.active)) return;
  role = value;
  persist(ROLE_KEY, role);
  renderPage();
  goTo(visible('reports') ? 'reports' : access(state,role).menus[0]);
  notification('已切换为' + actor());
}
function confirmReset() {
  topbar.querySelector('.role-picker').open = false;
  openModal('重置演示数据', '<p class="info-box">恢复预置样例，并清除在当前浏览器保存的演示改动。</p>', '确认重置', async () => {
    await writeState(draft => { Object.assign(draft, prepare(makeSeed())); });
    filters = structuredClone(filterDefaults);
    renderPage();
    notification('已恢复预置样例');
  });
}
const handlers = {
  queue:({key})=>{queueTab=key;goTo('dispatch')},
  platform:({task,id})=>platformDialog({s:state,can,actor:actor(),modal:openModal,write:writeState,allowed:(d,p)=>access(d,role).powers.includes(p)},task,id),
  route: ({ route, filter, date }) => goTo(route, filter, date),
  role: ({ value }) => switchRole(value),
  open: ({ kind, id }) => showDetail(kind, id),
  'detail-back': () => {
    const previous = detailTrail.pop();
    if (previous) showDetail(previous.kind, previous.id, true);
  },
  'close-detail': () => drawer.close(),
  'close-modal': () => modal.close(),
  'mobile-menu': () => setMobile(!mobileOpen),
  'filter-tab': ({ value }, target) => {
    filters[activePage].tab = value;
    filters[activePage].page = 1;
    for (const tab of content.querySelectorAll('[data-action="filter-tab"]')) tab.setAttribute('aria-pressed', String(tab === target));
    renderListResults();
  },
  'toggle-date': () => {
    filters.visits.date = filters.visits.date ? '' : TODAY;
    filters.visits.page = 1;
    renderPage({ shell: false });
    content.querySelector('[data-action="toggle-date"]').focus();
  },
  pagination: ({ value }) => {
    filters[activePage].page = Number(value);
    renderListResults();
    content.querySelector('.table-foot').setAttribute('tabindex', '-1');
    content.querySelector('.table-foot').focus({ preventScroll: true });
  },
  form: ({ form }) => showOperation(form),
  search: showSearch,
  reset: confirmReset,
  export: exportReport,
  'report-day': ({ value }) => showReportDay(value)
};
document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  const menu = topbar.querySelector('.role-picker');
  if (menu?.open && !menu.contains(event.target)) menu.open = false;
  if (mobileOpen && !sidebar.contains(event.target) && !event.target.closest('.mobile-menu')) setMobile(false);
  if (event.target.closest('.nav-link, .brand')) setMobile(false);
  if (target && Object.hasOwn(handlers, target.dataset.action)) handlers[target.dataset.action](target.dataset, target);
});
document.addEventListener('input', event => {
  const target = event.target;
  if (target.hasAttribute('data-global-search')) {
    modal.querySelector('#search-results').innerHTML = globalSearchResults(target.value);
  } else if (target.dataset.filter === 'query') {
    filters[activePage].query = target.value;
    filters[activePage].page = 1;
    renderListResults();
  }
});
document.addEventListener('change', event => {
  const { filter } = event.target.dataset;
  if (!filter || filter === 'query') return;
  filters[activePage][filter] = event.target.value;
  if (activePage === 'reports' || filter === 'date') {
    if (filter === 'date') filters[activePage].page = 1;
    renderPage({ shell: false });
    content.querySelector('[data-filter="' + filter + '"]').focus();
  } else {
    filters[activePage].page = 1;
    renderListResults();
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileOpen) setMobile(false);
});
window.addEventListener('hashchange', () => {
  if (drawer.open) drawer.close();
  if (modal.open) modal.close();
  renderPage();
  window.scrollTo(0, 0);
  content.focus({ preventScroll: true });
});
window.addEventListener('storage', event => {
  if (event.key !== DATA_KEY) return;
  state = confirmDue(prepare(readState() || makeSeed()));
  renderPage();
  updateDetail();
});
renderPage();
