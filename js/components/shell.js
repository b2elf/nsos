import { getDB } from '../core/store.js';
import { t, getLang } from '../core/i18n.js';
import { buildNav } from '../core/router.js';
import { esc, fmtDate, todayISO } from '../core/ui.js';
import { person, classOf, subjectOf } from '../core/permissions.js';

function personName(id) {
  const p = person(id);
  if (!p) return '—';
  return getLang() === 'ur' ? (p.nameUr || p.name) : p.name;
}

function initials(name) {
  return (name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

export function shell(actor, view, hash) {
  const nav = buildNav(actor.role);
  const school = getDB().school;
  const roleLabel = { student: t('student'), teacher: t('teacher'), parent: t('parent'), principal: t('principal') }[actor.role];
  const mobileLimit = 5;
  return `<div class="app">
    <aside class="side">
      <div class="brand">
        <div class="logo"><img src="assets/logo.svg" alt=""></div>
        <div><b>${esc(school.name)}</b><span>${esc(school.campus)} · ${esc(school.year)}</span></div>
      </div>
      <nav class="nav">
        ${nav.map(([r, i, k]) => `<a href="#/${r}" class="${hash === r ? 'on' : ''}"><span class="ico">${i}</span><span>${t(k)}</span></a>`).join('')}
      </nav>
      <div class="side-foot">
        <div class="who"><div class="av">${actor.emoji || initials(personName(actor.id))}</div><div><b>${esc(personName(actor.id))}</b><span>${esc(roleLabel)}</span></div></div>
        <button class="btn sm ghost" data-act="lang">🌐 ${t('language')}: ${getLang() === 'en' ? 'EN' : 'اردو'}</button>
        <button class="btn sm ghost" data-act="reset">♻️ ${t('reset')}</button>
        <button class="btn sm ghost" data-act="logout">🚪 ${t('logout')}</button>
        <button class="credit" data-act="exoriosModal">Built by Exorios</button>
      </div>
    </aside>
    <div class="main">
      <header class="top">
        <div>
          <div class="crumb">${esc(school.name)} · ${esc(school.year)}</div>
          <h1>${esc(view.title)}</h1>
        </div>
        <div class="row" style="margin-inline-start:auto">
          <span class="chip sim">${t('sim')}</span>
          ${`<span class="chip info">🎭 ${esc(roleLabel)}</span>`}
          ${`<span class="chip">🗓️ ${fmtDate(todayISO())}</span>`}
        </div>
      </header>
      <div class="content">${view.html}</div>
    </div>
  </div>
  <nav class="mobile-nav no-print">
    ${nav.slice(0, mobileLimit).map(([r, i, k]) => `<a href="#/${r}" class="${hash === r ? 'on' : ''}"><span class="ico">${i}</span><span>${t(k)}</span></a>`).join('')}
  </nav>`;
}