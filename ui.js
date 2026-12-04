import { labels } from './data.js';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, symbol => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[symbol]));
export const icon = (name, size = '') => `<span aria-hidden="true" class="icon ${size}" style="--glyph:url('./assets/${name}.png')"></span>`;
export const money = value => '¥' + Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const typeName = type => type === 'bundle' ? '包月' : type==='card'?'次卡':'单次';
export const caregiverName = (state, id) => state.caregivers.find(person => person.id === id)?.name || '待安排';
export const getOrder = (state, id) => state.orders.find(order => order.id === id);
export const shortDay = day => day.slice(5).replace('-', '/');

const tones = {
  approved: 'green', online: 'green', accepting: 'green', confirmed: 'sky', paid: 'green',
  in_service: 'green', serving: 'green', completed: 'green', done: 'green', success: 'green',
  waiting: 'amber', pending: 'amber', review: 'lavender', paused: 'amber', unpaid: 'amber',
  partial: 'lavender', refunded: 'lavender', processing: 'sky', late: 'amber', open: 'amber',
  checked: 'green', upcoming: 'amber', enroute: 'sky', rejected: 'rose', exception: 'rose',
  declined: 'rose', failed: 'rose', handling: 'sky', closed: 'green'
};
export const pill = (status, text = labels[status] || status) => `<span class="pill ${tones[status] || ''}">${esc(text)}</span>`;
export function button(label, action, tone = 'secondary', extra = '') {
  return `<button type="button" class="${tone === 'text' ? 'text-button' : 'button ' + tone}" ${action}>${extra}${esc(label)}</button>`;
}
export const action = (name, data = {}) => Object.entries({ action: name, ...data })
  .map(([key, value]) => `data-${key}="${esc(value)}"`).join(' ');
export const openAction = (kind, id) => action('open', { kind, id });
export const routeAction = (route, filter, date) => action('route', { route, ...(filter ? { filter } : {}), ...(date ? { date } : {}) });
export const detailLink = (kind, id, label = id) =>
  `<button type="button" class="record-id" ${openAction(kind, id)}>${esc(label)}</button>`;
export const empty = (title = '暂无匹配记录', description = '可以调整筛选条件后重试。') =>
  `<div class="empty">${icon('file')}<strong>${esc(title)}</strong><p>${esc(description)}</p></div>`;
export const option = (value, label, current) =>
  `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;
export const table = (header, rows, emptyState = empty()) => rows.length ? `<div class="table-scroll"><table>
  <thead><tr>${header.map(value => `<th scope="col">${esc(value)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(cells => '<tr>' + cells.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('')}</tbody>
</table></div>` : emptyState;
export const panelHeading = (title, note, tool = '') => `<header class="panel-head"><div><h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ''}</div>${tool}</header>`;
export const pageTitle = (title, note, tools = '') => `<div class="page-title"><div><h1>${esc(title)}</h1><p>${esc(note)}</p></div>${tools ? `<div class="page-tools">${tools}</div>` : ''}</div>`;
export const asText = value => esc(value || '—');
