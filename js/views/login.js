import { getDB } from '../core/store.js';
import { t, getLang } from '../core/i18n.js';
import { person } from '../core/permissions.js';

export function landingView() {
  return `<div class="landing">
    <nav class="landing-nav">
      <div class="row"><div class="brand" style="padding:0"><div class="logo"><img src="assets/logo.svg" alt=""></div><div><b>NSOS</b><span style="color:var(--muted)">Neighbourhood School OS</span></div></div></div>
      <div class="row">
        <button class="btn sm ghost" data-act="lang">${getLang() === 'en' ? 'اردو' : 'English'}</button>
        <a class="btn sm primary" href="#/login">${t('signInTitle')}</a>
      </div>
    </nav>
    <section class="landing-hero">
      <div>
        <span class="chip info">${t('sim')}</span>
        <h1 class="headline">${t('heroHeadline')}</h1>
        <p class="lede">${t('heroLede')}</p>
        <div class="row" style="margin-top:22px">
          <a class="btn primary" href="#/login">${t('signInTitle')} →</a>
          <a class="btn" href="#landing-features">${t('features')}</a>
        </div>
        <div class="row" style="margin-top:16px">
          <span class="chip">📱 PWA</span><span class="chip">🌐 EN + اردو</span><span class="chip">💬 WhatsApp</span><span class="chip">🔒 Privacy-first</span>
        </div>
      </div>
      <div style="background:linear-gradient(160deg,#111a3a,#1b2a63);border-radius:26px;padding:30px;color:#fff;box-shadow:0 40px 90px rgba(20,30,80,.25)">
        <div class="row"><div class="avatar lg" style="background:#22306a">🎓</div><div><b style="font-size:17px">${getDB().school.name}</b><div class="small" style="color:#b9c6ee">${getDB().school.campus}</div></div></div>
        <div class="hr" style="background:#2a3560"></div>
        <div class="grid g2" style="margin-top:6px">
          <div><div class="tiny" style="color:#8fa1cc">Students</div><b style="font-size:20px">${getDB().people.filter(p => p.role === 'student').length}</b></div>
          <div><div class="tiny" style="color:#8fa1cc">Staff</div><b style="font-size:20px">${getDB().people.filter(p => p.role === 'teacher').length + 1}</b></div>
          <div><div class="tiny" style="color:#8fa1cc">Classes</div><b style="font-size:20px">${getDB().school.classes.length}</b></div>
          <div><div class="tiny" style="color:#8fa1cc">Subjects</div><b style="font-size:20px">${getDB().school.subjects.length}</b></div>
        </div>
      </div>
    </section>
    <section id="landing-features" class="landing-features">
      ${[['feat1','🌐','Bilingual by default'],['feat2','💬','WhatsApp-native'],['feat3','📱','Offline-capable PWA'],['feat4','🌟','Whole student record'],['feat5','🛡️','Safeguarding first'],['feat6','📚','One school, one truth']].map(([k, ic, title]) => `<div class="feat-card"><div class="ic">${ic}</div><b>${t(k)}</b><span>${t(k + 's')}</span></div>`).join('')}
    </section>
    <footer class="center" style="margin-top:40px;padding:20px;color:var(--muted);font-size:12.5px">
      <button class="credit" data-act="exoriosModal">Built by Exorios</button>
    </footer>
  </div>`;
}

export function loginView() {
  const demoPeople = [
    { id: 's1', label: 'Student — Ali Raza', sub: 'Grade 4 Blue · sees own learning' },
    { id: 'u_t1', label: 'Teacher — Ayesha Khan', sub: 'Class teacher · Grade 4 Blue' },
    { id: 'g1', label: 'Parent — Tariq Mahmood', sub: 'Guardian of Ali & Bilal' },
    { id: 'u_admin', label: 'Principal — Zarina Begum', sub: 'School administration' },
  ];
  return `<div class="login">
    <div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>
    <div class="login-card">
      <div class="login-left">
        <div class="brand" style="padding:0"><div class="logo"><img src="assets/logo.svg" alt=""></div><div><b>NSOS</b><span style="color:#8fa1cc">Neighbourhood School OS</span></div></div>
        <div class="big">${t('tagline')}</div>
        <div class="sub">${t('demo')}</div>
        <div style="margin-top:auto;display:flex;flex-direction:column;gap:10px">
          <div class="row"><span class="chip">🔒 Role-based</span><span class="chip">🛡️ Consent-aware</span><span class="chip">📊 Learning beyond exams</span></div>
          <button class="credit" style="color:#8fa1cc" data-act="exoriosModal">Built by Exorios</button>
        </div>
      </div>
      <div class="login-right">
        <div class="between">
          <h2 style="font-size:18px">${t('choose')}</h2>
          <button class="btn sm ghost" data-act="lang">${getLang() === 'en' ? 'اردو' : 'English'}</button>
        </div>
        <button class="gbtn" data-act="googleSim"><span class="g"></span>${t('signIn')} <span class="chip sim">${t('sim')}</span></button>
        <div class="hr"></div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${demoPeople.map(p => {
            const pr = person(p.id);
            return `<button class="persona" data-act="login" data-id="${p.id}">
              <div class="av">${pr.emoji}</div>
              <div><b>${p.label}</b><span>${p.sub}</span></div>
              <div style="margin-inline-start:auto" class="muted">→</div>
            </button>`;
          }).join('')}
        </div>
        <div class="tiny muted">${t('simulatedNote')}. No real accounts, passwords or network calls.</div>
      </div>
    </div>
  </div>`;
}