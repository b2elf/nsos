import { t, getLang } from './i18n.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const uid = p => p + '_' + Math.random().toString(36).slice(2, 8);
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const fmtDate = iso => { if (!iso) return '—'; const d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString(getLang() === 'ur' ? 'ur-PK' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

export function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const icons = { ok: '✅ ', bad: '⚠️ ', warn: '⏳ ' };
  el.innerHTML = (icons[type] || '💬 ') + esc(msg);
  document.getElementById('toast').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; setTimeout(() => el.remove(), 300); }, 2600);
}

export function confetti() {
  const root = document.createElement('div'); root.className = 'confetti';
  const colors = ['#4f6bff', '#00c2a8', '#ff9f43', '#ff5fa2', '#22c55e', '#8b5cf6', '#f5b301'];
  for (let i = 0; i < 70; i++) {
    const s = document.createElement('i');
    s.style.left = (Math.random() * 100) + 'vw';
    s.style.top = '-20px';
    s.style.background = colors[i % colors.length];
    s.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
    s.style.animationDelay = (Math.random() * 0.4) + 's';
    root.appendChild(s);
  }
  document.body.appendChild(root);
  setTimeout(() => root.remove(), 3600);
}

export function modal(title, body, footer = '') {
  document.getElementById('modal-root').innerHTML = `<div class="overlay" data-act="closeModal"><div class="modal" onclick="event.stopPropagation()"><div class="modal-h"><h3>${title}</h3><button class="btn sm ghost" data-act="closeModal">✕</button></div><div class="modal-b">${body}</div>${footer ? `<div class="modal-b" style="border-top:1px solid var(--line);padding-top:12px">${footer}</div>` : ''}</div></div>`;
}

export function closeModal() { document.getElementById('modal-root').innerHTML = ''; }