import { t } from '../core/i18n.js';
import { toast } from '../core/ui.js';

export function whatsappShare(text) {
  const url = 'https://wa.me/?text=' + encodeURIComponent(text);
  window.open(url, '_blank');
}

export function sharePDF(html, filename) {
  // Opens a print dialog — user chooses "Save as PDF" then shares via WhatsApp.
  // This is the honest offline approach: no server, no lib.
  const w = window.open('', '_blank');
  w.document.write(`<html><head><title>${filename}</title><style>body{font-family:system-ui;padding:24px}@media print{@page{margin:16mm}}</style></head><body>${html}</body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 300);
  toast('Use "Save as PDF" then share via WhatsApp', 'ok');
}

export function shareToWhatsAppButton(getText) {
  return `<button class="btn sm" data-act="waShare" data-text="${encodeURIComponent(getText())}">💬 ${t('whatsappShare')}</button>`;
}