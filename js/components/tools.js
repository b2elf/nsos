import { getDB, save } from '../core/store.js';
import { uid, toast, modal, confetti, todayISO } from '../core/ui.js';
import { getLang, t } from '../core/i18n.js';
import { logAudit } from '../core/audit.js';

const TOOL_DATA = {
  tool_urdu: { type: 'quiz', q: [
    { q: 'Which letter starts "پانی" (water)?', opts: ['پ', 'ب', 'ت'], a: 0 },
    { q: 'Which letter starts "کتاب" (book)?', opts: ['گ', 'ک', 'ل'], a: 1 },
    { q: 'Which letter starts "درخت" (tree)?', opts: ['د', 'ر', 'ز'], a: 0 },
  ]},
  tool_arabic: { type: 'quiz', q: [
    { q: 'How do "ب" and "ا" join?', opts: ['با', 'اب', 'بب'], a: 0 },
    { q: 'How do "م" and "ح" join?', opts: ['حم', 'مح', 'مم'], a: 1 },
    { q: 'How do "س" and "ل" join?', opts: ['لس', 'سل', 'سس'], a: 1 },
  ]},
  tool_math: { type: 'num', q: [
    { q: '7 + 8 = ?', a: 15 },
    { q: '9 × 4 = ?', a: 36 },
    { q: '20 − 6 = ?', a: 14 },
  ]},
  tool_eng: { type: 'quiz', q: [
    { q: '"The clever crow found water in a pot." What did the crow find?', opts: ['Food', 'Water', 'A nest'], a: 1 },
    { q: 'Which word means "smart"?', opts: ['Clever', 'Loud', 'Slow'], a: 0 },
  ]},
  tool_art: { type: 'art' }
};

let state = { id: null, idx: 0, score: 0 };

export function openTool(toolId, actor) {
  const tool = getDB().learning.tools.find(x => x.id === toolId);
  if (!tool) return;
  state = { id: toolId, idx: 0, score: 0 };
  renderTool(actor);
}

function renderTool(actor) {
  const tool = getDB().learning.tools.find(x => x.id === state.id);
  const data = TOOL_DATA[state.id];
  let body = '';
  if (data.type === 'art') {
    body = `<div class="small muted">Pick colours and fill the grid. <span class="chip sim">${t('sim')}</span></div>
      <div id="artGrid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:12px">${Array.from({ length: 25 }).map(() => `<div class="art-cell" style="height:44px;border-radius:10px;background:#eef1ff;cursor:pointer"></div>`).join('')}</div>
      <div class="row" style="margin-top:12px">${['#4f6bff', '#00c2a8', '#ff9f43', '#ff5fa2', '#22c55e', '#8b5cf6'].map(c => `<button class="art-pal" data-pal="${c}" style="width:32px;height:32px;border-radius:9px;background:${c};border:2px solid #fff;box-shadow:0 0 0 1px #ddd"></button>`).join('')}</div>
      <button class="btn green" style="margin-top:14px" data-act="finishTool">💾 Save to portfolio</button>`;
  } else {
    const q = data.q[state.idx];
    if (!q) body = `<div class="empty">🎉 ${t('completed')}!</div><button class="btn primary" data-act="finishTool">${t('save')}</button>`;
    else if (data.type === 'num') body = `<div class="small muted">Question ${state.idx + 1} of ${data.q.length}</div>
        <h3 style="font-size:22px;margin:10px 0">${q.q}</h3>
        <input id="numAns" class="btn block" inputmode="numeric" placeholder="Your answer">
        <button class="btn primary" style="margin-top:10px" data-act="answerNum">${t('submit')}</button>`;
    else body = `<div class="small muted">Question ${state.idx + 1} of ${data.q.length}</div>
        <h3 style="font-size:19px;margin:10px 0">${q.q}</h3>
        <div class="grid g3">${q.opts.map((o, i) => `<button class="btn" data-act="answerQuiz" data-i="${i}">${o}</button>`).join('')}</div>`;
  }
  modal(`${tool.emoji} ${getLang() === 'ur' ? tool.nameUr : tool.name} <span class="chip sim">${t('sim')}</span>`, body);
}

export function answerQuiz(i, actor) {
  const data = TOOL_DATA[state.id];
  const q = data.q[state.idx];
  if (Number(i) === q.a) { state.score++; toast('Correct! ✅', 'ok'); }
  else toast('Not quite — try the next one', 'warn');
  state.idx++;
  renderTool(actor);
}

export function answerNum(actor) {
  const data = TOOL_DATA[state.id];
  const q = data.q[state.idx];
  const v = Number(document.getElementById('numAns').value);
  if (v === q.a) { state.score++; toast('Correct! ✅', 'ok'); }
  else toast('Not quite', 'warn');
  state.idx++;
  renderTool(actor);
}

export function finishTool(actor) {
  const data = TOOL_DATA[state.id];
  const max = data.type === 'art' ? 1 : (data.q ? data.q.length : 1);
  const db = getDB();
  db.learning.toolProgress.unshift({ id: uid('tp'), studentId: actor.id, toolId: state.id, activity: 'Demo session', score: state.score || 1, max, at: todayISO() });
  logAudit(actor, 'tool.complete', state.id);
  save(); document.getElementById('modal-root').innerHTML = ''; confetti();
  toast('Saved to your learning record', 'ok');
}