import { esc } from '../core/ui.js';
import { t } from '../core/i18n.js';

export function table(headers, rows) {
  return `<div style="overflow:auto"><table class="tbl"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : `<tr><td colspan="${headers.length}"><div class="empty">${t('noData')}</div></td></tr>`}</tbody></table></div>`;
}