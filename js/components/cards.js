import { esc } from '../core/ui.js';

export function stat(k, v, s, accent = '#eef1ff') {
  return `<div class="stat" style="--accent:${accent}"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div><div class="s">${esc(s || '')}</div></div>`;
}
export function chip(text, cls = '') { return `<span class="chip ${cls}">${text}</span>`; }
export function bar(pct, color) {
  return `<div class="bar"><i style="width:${Math.max(0, Math.min(100, pct))}%;${color ? `background:${color}` : ''}"></i></div>`;
}
export function ring(pct, color, label) {
  return `<div class="ring" style="--p:${Math.max(0, Math.min(100, pct))};--c:${color || 'var(--brand)'}"><span>${label ?? pct + '%'}</span></div>`;
}
export function lockedBox(title, msg) {
  return `<div class="locked"><div class="ic">🔒</div><h4>${esc(title)}</h4><div class="small muted">${esc(msg)}</div></div>`;
}
export function avatar(p, cls = '') {
  if (!p) return `<div class="avatar ${cls}">❓</div>`;
  return `<div class="avatar ${cls}">${p.emoji || '👤'}</div>`;
}
export function card(title, body, opts = {}) {
  return `<section class="card ${opts.cls || ''}"><div class="card-h"><h3>${title}</h3><div class="row">${opts.right || ''}</div></div><div class="card-b">${body}</div></section>`;
}