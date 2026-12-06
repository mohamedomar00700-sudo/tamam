// Tamam, pro: drag and drop on the board, the table view, repeating tasks, @mentions and the bell.
Object.assign(IC, {
  repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0',
  table: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14',
  at: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1',
});
const DAYS_FULL = [['الأحد', 'Sunday'], ['الاتنين', 'Monday'], ['التلات', 'Tuesday'], ['الأربع', 'Wednesday'], ['الخميس', 'Thursday'], ['الجمعة', 'Friday'], ['السبت', 'Saturday']];
const dayName = (d) => L(DAYS_FULL[d][0], DAYS_FULL[d][1]);
const NTH = { 1: ['أول', 'first'], 2: ['تاني', 'second'], 3: ['تالت', 'third'], 4: ['رابع', 'fourth'], '-1': ['آخر', 'last'] };

// ---------- repeating tasks ----------
function repText(r) {
  if (!r) return '';
  if (r.f === 'wd') return L('كل يوم شغل', 'Every working day');
  if (r.f === 'week') return (r.n === 2 ? L('كل أسبوعين: ', 'Every 2 weeks: ') : r.n > 2 ? L('كل ' + r.n + ' أسابيع: ', 'Every ' + r.n + ' weeks: ') : L('كل ', 'Every ')) + r.days.map(dayName).join(L(' و', ', '));
  if (r.f === 'nd') return r.n === 1 ? L('كل يوم', 'Every day') : r.n === 2 ? L('يوم آه ويوم لأ', 'Every other day') : L('كل ' + r.n + ' أيام', 'Every ' + r.n + ' days');
  if (r.f === 'month') return r.md === -1 ? L('آخر يوم في كل شهر', 'Last day of every month') : L('كل شهر يوم ', 'Every month on day ') + r.md;
  if (r.f === 'mnth') return L(NTH[r.k][0] + ' ' + dayName(r.wd) + ' في كل شهر', 'The ' + NTH[r.k][1] + ' ' + dayName(r.wd) + ' of every month');
  return '';
}
const repPill = (t) => (t.rep ? '<span class="pill rep" title="' + esc(repText(t.rep)) + '">' + ic('repeat') + '</span>' : '');
function repFields(v) {
  const r = v.rep || null, k = r ? r.f : '', wd = v.due ? TM.weekday(env.day(v.due)) : TM.weekday(S.day), md = v.due ? Number(env.day(v.due).slice(8)) : Number(S.day.slice(8));
  const opt = (val, label, on) => '<option value="' + val + '" ' + (on ? 'selected' : '') + '>' + label + '</option>';
  return '<div class="fgrp rep-box" data-k="' + k + '"><label class="lb" for="t-rep">' + ic('repeat') + L('بتتكرر؟', 'Does it repeat?') + '</label>' +
    '<select class="field" id="t-rep" data-change="repKind">' + opt('', L('لأ، مرة واحدة', 'No, just once'), !k) + opt('wd', L('كل يوم شغل', 'Every working day'), k === 'wd') + opt('nd', L('كل كام يوم (تحدد الرقم)', 'Every few days (set the number)'), k === 'nd') + opt('week', L('كل أسبوع في أيام معينة', 'Weekly on certain days'), k === 'week') +
    opt('month', L('كل شهر في يوم معين', 'Monthly on a date'), k === 'month') + opt('mnth', L('كل شهر (مثلاً أول أحد)', 'Monthly (e.g. the first Sunday)'), k === 'mnth') + '</select>' +
    '<div class="rep-week">' + chipset('t-repdays', WD.map((d, i) => [String(i), L(d[0], d[1])]), (r && r.days ? r.days : [wd]).map(String), true) +
    '<select class="field" id="t-repn" style="width:auto">' + [1, 2, 3, 4, 6, 8].map((n) => opt(String(n), n === 1 ? L('كل أسبوع', 'Every week') : n === 2 ? L('كل أسبوعين', 'Every 2 weeks') : L('كل ' + n + ' أسابيع', 'Every ' + n + ' weeks'), (r && r.f === 'week' ? r.n || 1 : 1) === n)).join('') + '</select></div>' +
    '<div class="rep-nd"><span>' + L('كل', 'Every') + '</span><input class="field mini" id="t-repnd" type="number" min="1" max="365" value="' + (r && r.f === 'nd' ? r.n : 2) + '" style="width:80px"><span>' + L('يوم', 'days') + '</span></div>' +
    '<div class="rep-month"><select class="field" id="t-repmd" style="width:auto">' + Array.from({ length: 31 }, (_, i) => opt(i + 1, L('يوم ', 'Day ') + (i + 1), (r && r.md ? r.md : md) === i + 1)).join('') + opt(-1, L('آخر يوم في الشهر', 'Last day of the month'), r && r.md === -1) + '</select></div>' +
    '<div class="rep-mnth"><select class="field" id="t-repk" style="width:auto">' + [1, 2, 3, 4, -1].map((n) => opt(n, L(NTH[n][0], NTH[n][1]), (r && r.k ? r.k : 1) === n)).join('') + '</select>' +
    '<select class="field" id="t-repwd" style="width:auto">' + DAYS_FULL.map((d, i) => opt(i, dayName(i), (r && r.wd != null ? r.wd : wd) === i)).join('') + '</select><span>' + L('في الشهر', 'of the month') + '</span></div>' +
    '<small class="rep-note">' + L('أول ما تخلص أو تتخطى المرة دي، النسخة الجاية بتتعمل لوحدها بميعادها ولنفس الشخص. الإلغاء بيوقف التكرار.', 'When this one is done or skipped, the next one is made by itself, same person, at its time. Cancelling stops the repeat.') + '</small></div>';
}
function repFromForm() {
  const k = val('t-rep');
  if (k === 'wd') return { f: 'wd' };
  if (k === 'week') { const days = picked('t-repdays').map(Number); return days.length ? { f: 'week', days, n: Number(val('t-repn')) || 1 } : null; }
  if (k === 'nd') { const n = Math.round(Number(val('t-repnd'))); return n >= 1 && n <= 365 ? { f: 'nd', n } : null; }
  if (k === 'month') return { f: 'month', md: Number(val('t-repmd')) };
  if (k === 'mnth') return { f: 'mnth', k: Number(val('t-repk')), wd: Number(val('t-repwd')) };
  return null;
}
function repDrawer(t, mine, by, Ld) {
  if (!t.rep && !t.prev) return '';
  const open = TM.isOpen(t);
  return '<div class="rep-bar">' + ic('repeat') + '<div class="grow"><b>' + (t.rep ? esc(repText(t.rep)) : L('كانت متكررة والتكرار وقف', 'Was repeating, the repeat was stopped')) + '</b>' +
    (t.repNext ? '<small>' + L('الجاية: ', 'Next: ') + '<button class="linkish" data-a="open" data-id="' + t.repNext + '">' + t.repNext + '</button></small>' : t.rep && open ? '<small>' + L('الجاية بتتعمل لما دي تخلص', 'The next one is made when this one is done') + '</small>' : '') +
    (t.prev ? '<small>' + L('اللي قبلها: ', 'Previous: ') + '<button class="linkish" data-a="open" data-id="' + t.prev + '">' + t.prev + '</button></small>' : '') + '</div>' +
    (open && t.rep && (mine || by || Ld) ? '<button class="btn sm" data-a="tact" data-act="skip" data-id="' + t.id + '">' + L('اتخطى المرة دي', 'Skip this one') + '</button>' : '') +
    (open && t.rep && (by || Ld) ? '<button class="btn sm ghost" data-a="repStop" data-id="' + t.id + '">' + L('وقّف التكرار', 'Stop repeating') + '</button>' : '') + '</div>';
}

// ---------- @mentions ----------
function mentionHtml(text, at) {
  let h = esc(text);
  (at || []).forEach((n) => { const m = person(n); [m && m.ar, n].filter(Boolean).forEach((k) => { h = h.split('@' + esc(k)).join('<b class="ment">@' + esc(k) + '</b>'); }); });
  return h;
}
function mentionPop(inp) {
  const form = inp.closest('form'); let pop = $('#mpop');
  const before = inp.value.slice(0, inp.selectionStart), m = before.match(/(^|\s)@([^\s@]*)$/);
  if (!m) { if (pop) pop.remove(); S.mpop = null; return; }
  const q = nk(m[2]), list = db.team().filter((x) => x.active && x.name !== S.me && (!q || nk(x.name).indexOf(q) >= 0 || nk(x.ar).indexOf(q) >= 0)).slice(0, 6);
  if (!list.length) { if (pop) pop.remove(); S.mpop = null; return; }
  S.mpop = { list: list.map((x) => x.name), sel: Math.min((S.mpop && S.mpop.sel) || 0, list.length - 1), start: before.length - m[2].length - 1 };
  if (!pop) { pop = document.createElement('div'); pop.id = 'mpop'; pop.className = 'mpop'; form.appendChild(pop); }
  pop.innerHTML = list.map((x, i) => '<button type="button" class="' + (i === S.mpop.sel ? 'on' : '') + '" data-a="mPick" data-v="' + esc(x.name) + '">' + av(x.name) + '<span>' + esc(pname(x.name)) + '</span><small>' + esc(x.group || '') + '</small></button>').join('');
}
function mentionPick(name) {
  const inp = $('#d-comment'); if (!inp || !S.mpop) return;
  const m = person(name), label = lang === 'ar' && m && m.ar ? m.ar : name, st = S.mpop.start, end = inp.selectionStart;
  inp.value = inp.value.slice(0, st) + '@' + label + ' ' + inp.value.slice(end);
  const pos = st + label.length + 2; inp.focus(); inp.setSelectionRange(pos, pos);
  S.mpop = null; const pop = $('#mpop'); if (pop) pop.remove();
}

// ---------- the bell: what happened that concerns me ----------
const BELL = {
  mention: ['ذكرك في تعليق على', 'mentioned you on'], comment: ['علّق على', 'commented on'], assign: ['اداك تاسك:', 'gave you a task:'], handoff: ['حوّلك تاسك:', 'handed you a task:'],
  done: ['خلّص', 'finished'], approve: ['اعتمد', 'approved'], return: ['رجّعلك', 'sent back'], wait: ['مستني حد في', 'is waiting on someone for'],
  due: ['غيّر ميعاد', 'changed the due time of'], ack: ['أكد استلام', 'confirmed getting'], told: ['بلّغك:', 'told you:'], nack: ['أكد إنه استلم تبليغك:', 'confirmed your notice:'],
};
function feed() {
  const me_ = S.me, from = now() - 14 * DAY, out = [];
  db.tasks().forEach((t) => (t.log || []).forEach((e) => {
    if (e.at < from || e.by === me_ || e.by === 'system') return;
    const d = e.d || {}; let k = '';
    if (e.a === 'comment' && (d.at || []).indexOf(me_) >= 0) k = 'mention';
    else if (e.a === 'comment' && (t.to === me_ || t.by === me_)) k = 'comment';
    else if (e.a === 'create' && d.to === me_) k = 'assign';
    else if (e.a === 'handoff' && d.to === me_) k = 'handoff';
    else if (e.a === 'done' && t.by === me_) k = 'done';
    else if (e.a === 'approve' && t.to === me_) k = 'approve';
    else if (e.a === 'return' && t.to === me_) k = 'return';
    else if (e.a === 'wait' && t.by === me_) k = 'wait';
    else if (e.a === 'edit' && d.due && t.to === me_) k = 'due';
    else if (e.a === 'ack' && t.by === me_) k = 'ack';
    if (k) out.push({ at: e.at, by: e.by, k, id: t.id, title: t.title, text: d.text || d.note || '', ment: d.at });
  }));
  db.notices().forEach((n) => {
    if (n.at >= from && n.by !== me_ && n.to.indexOf(me_) >= 0) out.push({ at: n.at, by: n.by, k: 'told', nid: n.id, title: n.subject });
    if (n.by === me_) Object.keys(n.acks || {}).forEach((p) => { const a = n.acks[p]; if (a.at >= from) out.push({ at: a.at, by: p, k: 'nack', nid: n.id, title: n.subject, text: a.note }); });
  });
  return out.sort((a, b) => b.at - a.at).slice(0, 80);
}
const bellKey = () => 'tm_bell_' + S.me;
function bellSeen() { let v = ls.get(bellKey(), 0); if (!v) { v = now() - DAY; ls.set(bellKey(), v); } return v; }
function bellBtn() {
  const seen = bellSeen(), items = feed(), n = items.filter((x) => x.at > seen).length, ment = items.some((x) => x.at > seen && x.k === 'mention');
  return '<button class="btn icon-btn bell' + (n ? ' has' : '') + '" data-a="bell" aria-label="' + L('الإشعارات', 'Notifications') + (n ? ' (' + n + ')' : '') + '">' + ic('bell') + (n ? '<span class="bn' + (ment ? ' at' : '') + '">' + (n > 9 ? '9+' : n) + '</span>' : '') + '</button>';
}
EXTRA_MODALS.bell = (m) => {
  const items = feed();
  return '<div class="modal bell-panel"><div class="sec-h"><h3 style="margin:0">' + ic('bell') + L('الإشعارات', 'Notifications') + '</h3><span class="end"><button class="btn sm ghost" data-a="closeModal">' + ic('x') + '</button></span></div>' +
    (items.length ? '<div class="bell-list">' + items.map((x) => '<button class="bell-i ' + (x.at > m.since ? 'new' : '') + ' k-' + x.k + '" data-a="bellGo" data-id="' + (x.id || '') + '" data-nid="' + (x.nid || '') + '">' + av(x.by) +
      '<span class="grow"><span><b>' + esc(short(x.by)) + '</b> ' + L(BELL[x.k][0], BELL[x.k][1]) + ' <b>' + esc(x.title) + '</b></span>' + (x.text ? '<span class="bell-q">' + mentionHtml(x.text.slice(0, 160), x.ment) + '</span>' : '') + '</span>' + stamp(x.at) + '</button>').join('') + '</div>'
      : emptyBox(L('مفيش جديد في آخر أسبوعين', 'Nothing new in the last two weeks'))) + '</div>';
};
function bellCheck() { // after each sync: a new mention of me gets a toast and a desktop alert
  const last = S.bellPing || (S.bellPing = now() - 1);
  const fresh = feed().filter((x) => x.k === 'mention' && x.at > last);
  S.bellPing = now();
  if (!fresh.length) return;
  const x = fresh[0], text = short(x.by) + ': ' + x.text.slice(0, 120);
  toast(L('حد ذكرك: ', 'You were mentioned: ') + text);
  try { if (window.Notification && Notification.permission === 'granted') new Notification(L('تمام: حد ذكرك', 'Tamam: you were mentioned'), { body: x.title + '\n' + text }); } catch (e) {}
}

// ---------- the table ----------
const TCOL = [
  ['id', 'ID', 'ID', (t) => Number(String(t.id).replace(/\D/g, ''))],
  ['title', 'التاسك', 'Task', (t) => nk(t.title)],
  ['to', 'المسؤول', 'Owner', (t) => nk(pname(t.to))],
  ['by', 'من', 'From', (t) => nk(pname(t.by))],
  ['cat', 'النوع', 'Type', (t) => nk(t.cat)],
  ['pri', 'الأولوية', 'Priority', (t) => PW[t.pri]],
  ['due', 'الميعاد', 'Due', (t) => t.due || 9e15],
  ['status', 'الحالة', 'Status', (t) => ['todo', 'doing', 'waiting', 'review', 'done', 'cancelled'].indexOf(t.status)],
  ['work', 'الوقت', 'Time', (t) => workMs(t)],
];
const TGRP = [['', 'من غير تجميع', 'No grouping'], ['to', 'بالمسؤول', 'By owner'], ['status', 'بالحالة', 'By status'], ['cat', 'بالنوع', 'By type'], ['pri', 'بالأولوية', 'By priority'], ['day', 'باليوم', 'By due day']];
function tableView(all) {
  const f = S.f, n = now(), tst = f.tst || 'open', sk = f.sort || 'due', dir = f.dir || 1, col = TCOL.find((c) => c[0] === sk) || TCOL[6];
  let rows = all.filter((t) => (tst === 'open' ? TM.isOpen(t) : tst === 'closed' ? !TM.isOpen(t) : true));
  rows.sort((a, b) => { const x = col[3](a), y = col[3](b); return (x < y ? -1 : x > y ? 1 : a.created - b.created) * dir; });
  const can = (t) => TM.isOpen(t) && (t.by === S.me || lead());
  const cell = (t) => {
    const late = TM.overdue(t, n), w = workMs(t);
    return '<tr class="' + (TM.isOpen(t) ? '' : 'closed') + '"><td class="tid">' + t.id + '</td>' +
      '<td class="t-title"><button class="linkish" data-a="open" data-id="' + t.id + '">' + esc(t.title) + '</button>' + repPill(t) + ((t.subs || []).length ? ' <small class="mono">☑' + t.subs.filter((s) => s.done).length + '/' + t.subs.length + '</small>' : '') + '</td>' +
      '<td><div class="nm">' + av(t.to).replace('class="av ', 'class="av xs ') + esc(short(t.to)) + '</div></td><td>' + (t.by === t.to ? '<span style="color:var(--ink3)">—</span>' : esc(short(t.by))) + '</td>' +
      '<td>' + (t.cat ? '<span class="pill">' + esc(t.cat) + '</span>' : '') + '</td>' +
      '<td>' + (can(t) ? '<select class="field mini p-' + t.pri + '" data-change="tblPri" data-id="' + t.id + '">' + Object.keys(PR).map((k) => '<option value="' + k + '" ' + (t.pri === k ? 'selected' : '') + '>' + lbl(PR, k) + '</option>').join('') + '</select>' : '<span class="pill ' + (t.pri === 'urgent' ? 'bad' : t.pri === 'high' ? 'warn' : '') + '">' + lbl(PR, t.pri) + '</span>') + '</td>' +
      '<td class="' + (late ? 'late' : '') + '">' + (can(t) ? '<input class="field mini mono" type="datetime-local" data-change="tblDue" data-id="' + t.id + '" value="' + (t.due ? msToWall(t.due) : '') + '">' : '<span class="mono">' + (t.due ? esc(fmtDue(t.due)) : '—') + '</span>') + '</td>' +
      '<td><span class="pill ' + (t.runSince ? 'doing live' : t.status) + '">' + lbl(ST, t.status) + '</span>' + (late ? ' <span class="pill bad">' + L('متأخر', 'Late') + '</span>' : '') + '</td>' +
      '<td class="mono">' + (w ? fmtDur(w) : '0') + (t.est ? ' / ' + fmtDur(t.est * MIN) : '') + '</td></tr>';
  };
  const head = '<thead><tr>' + TCOL.map((c) => '<th><button class="th-sort' + (c[0] === sk ? ' on' : '') + '" data-a="tblSort" data-k="' + c[0] + '">' + L(c[1], c[2]) + (c[0] === sk ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</button></th>').join('') + '</tr></thead>';
  const gkey = (t) => (f.tgrp === 'to' ? t.to : f.tgrp === 'status' ? t.status : f.tgrp === 'cat' ? t.cat || '—' : f.tgrp === 'pri' ? t.pri : f.tgrp === 'day' ? (t.due ? env.day(t.due) : '') : '');
  const glabel = (k) => (f.tgrp === 'to' ? pname(k) : f.tgrp === 'status' ? lbl(ST, k) : f.tgrp === 'pri' ? lbl(PR, k) : f.tgrp === 'day' ? (k ? fmtDate(wallToMs(k + 'T12:00'), true) : L('من غير ميعاد', 'No due time')) : k);
  let body = '';
  if (f.tgrp) {
    const groups = []; rows.forEach((t) => { const k = gkey(t); let g = groups.find((x) => x.k === k); if (!g) groups.push(g = { k, rows: [] }); g.rows.push(t); });
    body = groups.map((g) => '<tbody><tr class="grp"><td colspan="' + TCOL.length + '"><b>' + esc(glabel(g.k)) + '</b><span class="c">' + g.rows.length + '</span></td></tr>' + g.rows.map(cell).join('') + '</tbody>').join('');
  } else body = '<tbody>' + rows.map(cell).join('') + '</tbody>';
  return '<div class="bar-row"><div class="seg">' + [['open', L('المفتوح', 'Open')], ['closed', L('المقفول', 'Closed')], ['all', L('الكل', 'All')]].map((s) => '<button class="' + (tst === s[0] ? 'on' : '') + '" data-a="setf" data-k="tst" data-v="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>' +
    '<select class="field" style="width:auto" data-change="tblGroup">' + TGRP.map((g) => '<option value="' + g[0] + '" ' + ((f.tgrp || '') === g[0] ? 'selected' : '') + '>' + L(g[1], g[2]) + '</option>').join('') + '</select>' +
    '<small style="color:var(--ink3)">' + rows.length + L(' تاسك · دوس على العنوان عشان تفتحها، وعدّل الأولوية والميعاد من الجدول على طول', ' tasks · click a title to open it, change priority and due time right here') + '</small></div>' +
    (rows.length ? '<div class="card tbl-card"><div class="tbl-wrap"><table class="tbl tasks-tbl">' + head + body + '</table></div></div>' : emptyBox(L('مفيش تاسكات هنا', 'No tasks here')));
}

// ---------- drag and drop on the board (mouse, and long press on a phone) ----------
const DND = { p: null, on: false, swallow: false };
function dndEnd() {
  const p = DND.p; if (p && p.timer) clearTimeout(p.timer);
  if (p && p.ghost) p.ghost.remove(); if (p && p.card) p.card.classList.remove('dragging');
  document.querySelectorAll('.board .col.drop-ok, .board .col.drop-no').forEach((c) => c.classList.remove('drop-ok', 'drop-no'));
  document.body.classList.remove('is-dragging'); clearInterval(DND.scroll);
  DND.p = null; DND.on = false;
}
function dndAllowed(t, st) {
  const mine = t.to === S.me, by = t.by === S.me, Ld = lead();
  if (st === t.status) return true;
  if (st === 'review') return false;
  if (st === 'done') return t.status === 'review' ? by || Ld : TM.isOpen(t) && (mine || Ld);
  if (st === 'doing') return mine;
  if (st === 'waiting') return TM.isOpen(t) && t.status !== 'review' && (mine || Ld);
  if (st === 'todo') return TM.isOpen(t) && t.status !== 'review' ? mine || Ld : by || Ld || mine;
  return false;
}
function dndBegin() {
  const p = DND.p, r = p.card.getBoundingClientRect(), g = p.card.cloneNode(true);
  g.className += ' drag-ghost'; g.style.width = r.width + 'px'; g.removeAttribute('data-a'); g.querySelectorAll('[data-a]').forEach((x) => x.removeAttribute('data-a'));
  document.body.appendChild(g); p.ghost = g; p.ox = p.x - r.left; p.oy = p.y - r.top;
  p.card.classList.add('dragging'); document.body.classList.add('is-dragging'); DND.on = true;
  const t = db.task(p.id);
  document.querySelectorAll('.board .col[data-st]').forEach((c) => { if (c.dataset.st !== t.status) c.classList.add(dndAllowed(t, c.dataset.st) ? 'drop-ok' : 'drop-no'); });
  dndMove(p.x, p.y);
}
function dndMove(x, y) {
  const p = DND.p; p.cx = x; p.cy = y;
  p.ghost.style.transform = 'translate(' + (x - p.ox) + 'px,' + (y - p.oy) + 'px) rotate(' + (lang === 'ar' ? 2 : -2) + 'deg)';
  const under = document.elementFromPoint(x, y), col = under && under.closest('.board .col[data-st]');
  document.querySelectorAll('.board .col.over').forEach((c) => { if (c !== col) c.classList.remove('over'); });
  if (col) col.classList.add('over');
  p.col = col ? col.dataset.st : '';
  const board = $('.board'); if (!board) return;
  const br = board.getBoundingClientRect(), edge = 50; clearInterval(DND.scroll);
  const dx = x < br.left + edge ? -12 : x > br.right - edge ? 12 : 0;
  if (dx) DND.scroll = setInterval(() => { board.scrollLeft += dx; }, 16);
}
async function dndDrop(t, st) {
  if (!st || st === t.status) return;
  if (!dndAllowed(t, st)) {
    return toast(st === 'review' ? L('"مستني اعتماد" بتوصلها التاسك لوحدها لما تخلص وهي محتاجة اعتماد', '"In review" is reached by itself when a task that needs approval is done')
      : st === 'doing' ? L('بس صاحب التاسك يقدر يبدأ شغلها', 'Only the owner can start working on it') : errMsg('not_allowed'), true);
  }
  const id = t.id, A = (a, b) => act('taskAct', Object.assign({ id, act: a }, b || {}));
  if (st === 'done') { if (t.status === 'review') return A('approve'); const r = await A('done'); if (r && r.ok) onDone(t); return; }
  if (st === 'waiting') return DO.tact({ dataset: { id, act: 'wait' } });
  if (st === 'todo') return A(TM.isOpen(t) && t.status !== 'review' ? 'todo' : 'reopen');
  if (st === 'doing') { if (!TM.isOpen(t) || t.status === 'review') { const r = await A('reopen'); if (!r || !r.ok) return; } return A('start'); }
}
document.addEventListener('pointerdown', (ev) => {
  const card = ev.target.closest('.board .tcard[data-id]');
  if (!card || ev.button > 0 || ev.target.closest('button, input, select, textarea, a')) return;
  dndEnd();
  DND.p = { card, id: card.dataset.id, x: ev.clientX, y: ev.clientY, touch: ev.pointerType !== 'mouse' };
  if (DND.p.touch) DND.p.timer = setTimeout(() => { if (!DND.p) return; DND.p.armed = true; dndBegin(); try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} }, 320);
});
document.addEventListener('pointermove', (ev) => {
  const p = DND.p; if (!p) return;
  if (!DND.on) {
    const d = Math.hypot(ev.clientX - p.x, ev.clientY - p.y);
    if (p.touch) { if (d > 10) dndEnd(); return; } // it was a scroll, not a long press
    if (d < 6) return;
    dndBegin();
  }
  dndMove(ev.clientX, ev.clientY);
});
document.addEventListener('pointerup', () => {
  const p = DND.p; if (!p) return;
  if (DND.on) { DND.swallow = true; setTimeout(() => { DND.swallow = false; }, 400); const t = db.task(p.id), st = p.col; dndEnd(); if (t) dndDrop(t, st); return; }
  dndEnd();
});
document.addEventListener('pointercancel', () => { if (DND.p && !DND.on) dndEnd(); });
document.addEventListener('touchmove', (ev) => { if (DND.on) ev.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (ev) => { if (DND.p) ev.preventDefault(); });
document.addEventListener('click', (ev) => { if (DND.swallow) { ev.stopPropagation(); ev.preventDefault(); DND.swallow = false; } }, true);
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && DND.on) { dndEnd(); return; }
  if (ev.target.id === 'd-comment' && S.mpop) {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); S.mpop.sel = (S.mpop.sel + (ev.key === 'ArrowDown' ? 1 : -1) + S.mpop.list.length) % S.mpop.list.length; mentionPop(ev.target); }
    else if (ev.key === 'Enter' || ev.key === 'Tab') { ev.preventDefault(); ev.stopPropagation(); mentionPick(S.mpop.list[S.mpop.sel]); }
    else if (ev.key === 'Escape') { ev.stopPropagation(); S.mpop = null; const pop = $('#mpop'); if (pop) pop.remove(); }
  }
}, true);
document.addEventListener('input', (ev) => { if (ev.target.id === 'd-comment') mentionPop(ev.target); });

// ---------- buttons and changes ----------
const PRO_DO = {
  bell() { openModal({ type: 'bell', since: bellSeen() }); ls.set(bellKey(), now()); const b = $('#top .bell'); if (b) b.outerHTML = bellBtn(); },
  bellGo(el) { closeModal(); if (el.dataset.id) DO.open(el); else if (el.dataset.nid) DO.goNotice({ dataset: { id: el.dataset.nid } }); },
  mPick(el) { mentionPick(el.dataset.v); },
  tblSort(el) { const k = el.dataset.k; if (S.f.sort === k) S.f.dir = -(S.f.dir || 1); else { S.f.sort = k; S.f.dir = 1; } ls.set('tm_tsort', [S.f.sort, S.f.dir]); render(); },
  repStop(el) { act('taskEdit', { id: el.dataset.id, patch: { rep: null } }); },
};
Object.assign(LC_CHANGE, {
  repKind(el) { const box = el.closest('.rep-box'); if (box) box.dataset.k = el.value; },
  tblGroup(el) { S.f.tgrp = el.value; ls.set('tm_tgrp', el.value); render(); },
  tblPri(el) { act('taskEdit', { id: el.dataset.id, patch: { pri: el.value } }); },
  tblDue(el) { act('taskEdit', { id: el.dataset.id, patch: { due: el.value ? wallToMs(el.value) : 0 } }); },
});
(function () { const s = ls.get('tm_tsort', null); if (s) { S.f.sort = s[0]; S.f.dir = s[1]; } S.f.tgrp = ls.get('tm_tgrp', ''); S.f.tst = 'open'; })();
