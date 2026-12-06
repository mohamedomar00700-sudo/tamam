// Tamam, plan: "خطتي" (the inbox for quick notes + the day planner) and the board summary with workload for leads.
Object.assign(IC, {
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z',
  plan: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM7 14h4M7 17h7',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8',
});
ST.inbox = ['في الوارد', 'Inbox'];
const PX_H = 56; // pixels per hour in the planner

// ---------- the inbox ----------
const myInbox = () => db.tasks().filter((t) => t.status === 'inbox' && t.by === S.me).sort((a, b) => b.created - a.created);
function inboxBlock() {
  const list = myInbox();
  return '<section class="sec ib"><div class="sec-h"><h2>' + ic('inbox') + L('صندوق الوارد', 'Inbox') + '</h2><span class="c">' + list.length + '</span><span class="end"><small style="color:var(--ink3)">' + L('ارمي أي فكرة هنا بسرعة، ورتبها لما تفضى', 'Drop any thought here fast, sort it when you are free') + '</small></span></div>' +
    '<form class="ib-cap card" data-form="inbox"><span>' + ic('plus') + '</span><input id="ib-in" class="qa-in" maxlength="200" autocomplete="off" placeholder="' + esc(L('مثال: أسأل IT عن الخط التاني… وادوس Enter', 'e.g. Ask IT about the second line… then Enter')) + '"></form>' +
    (list.length ? '<div class="ib-list">' + list.map((t) => '<div class="ib-i"><div class="grow"><b>' + esc(t.title) + '</b><small>' + stamp(t.created) + '</small></div>' +
      '<button class="btn sm pri" data-a="triage" data-id="' + t.id + '">' + ic('check') + L('رتّبها', 'Sort it') + '</button><button class="btn sm ghost" data-a="ibClear" data-id="' + t.id + '" title="' + L('امسحها', 'Throw away') + '">' + ic('x') + '</button></div>').join('') + '</div>'
      : '<div class="empty" style="padding:14px">' + L('الوارد فاضي. دماغك رايقة', 'Inbox zero. Clear head') + '</div>') + '</section>';
}
EXTRA_MODALS.triage = (m) => {
  const t = db.task(m.id); if (!t) return '';
  const cfg = core.cfg(), quick = [[L('بعد ساعة', 'In 1 hour'), now() + HOUR], [L('آخر الشيفت 6م', 'End of shift 6pm'), wallToMs(S.day + 'T18:00')], [L('بكرة 12ظ', 'Tomorrow noon'), wallToMs(env.day(now() + DAY) + 'T12:00')]];
  return '<form class="modal" data-form="triage" data-id="' + t.id + '"><h3>' + ic('inbox').replace('<svg', '<svg class="h-ic"') + L('رتّب الفكرة دي', 'Sort this note') + '</h3>' +
    '<div class="fgrp"><label class="lb" for="t-title">' + L('المطلوب إيه', 'What needs doing') + '</label><input class="field" id="t-title" maxlength="200" value="' + esc(t.title) + '"></div>' +
    '<div class="fgrp"><label class="lb">' + L('مين هيعملها', 'Who does it') + '</label>' + peoplePicker('t-to', false, [S.me]) + '</div>' +
    '<div class="fgrp"><label class="lb" for="t-due">' + L('الميعاد', 'Due') + '</label><div class="chips" style="margin-bottom:7px">' + quick.map((q) => '<button type="button" class="chip" data-a="setDue" data-v="' + msToWall(q[1]) + '">' + q[0] + '</button>').join('') + '</div><input class="field" id="t-due" type="datetime-local"></div>' +
    '<div class="frow"><div class="fgrp"><label class="lb">' + L('الأولوية', 'Priority') + '</label>' + chipset('t-pri', Object.keys(PR).map((k) => [k, lbl(PR, k)]), 'normal') + '</div>' +
    '<div class="fgrp"><label class="lb">' + L('هتاخد وقت قد إيه', 'How long it should take') + '</label>' + chipset('t-est', [[15, L('15د', '15m')], [30, L('30د', '30m')], [60, L('ساعة', '1h')], [120, L('ساعتين', '2h')]].map((x) => [String(x[0]), x[1]]), '') + '</div></div>' +
    '<div class="fgrp"><label class="lb">' + L('النوع', 'Type') + '</label>' + chipset('t-cat', cfg.cats.map((c) => [c, c]), '') + '</div>' + repFields({}) +
    '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit">' + L('حوّلها لتاسك', 'Make it a task') + '</button></div></form>';
};

// ---------- the day planner ----------
function planDay() { return S.planDay === 'tomorrow' ? env.day(now() + DAY) : S.day; }
function planHours() { const c = core.cfg(), a = Number(String(c.workFrom || '09:00').slice(0, 2)), b = Number(String(c.workTo || '22:00').slice(0, 2)); return [Math.max(0, Math.min(a, 22)), Math.max(a + 4, Math.min(24, b))]; }
function plannerBlock() {
  const day = planDay(), hrs = planHours(), start = wallToMs(day + 'T' + String(hrs[0]).padStart(2, '0') + ':00'), n = now();
  const mine = db.tasks().filter((t) => t.to === S.me && TM.isOpen(t) && t.status !== 'review');
  const planned = mine.filter((t) => t.plan && t.plan.day === day).sort((a, b) => a.plan.at - b.plan.at);
  const free = sortTasks(mine.filter((t) => !(t.plan && t.plan.day === day)));
  const lanes = [], laneOf = {};
  planned.forEach((t) => { const s = t.plan.at, e = s + (t.est || 30) * MIN; let i = lanes.findIndex((end) => end <= s); if (i < 0) { i = lanes.length; lanes.push(e); } else lanes[i] = e; laneOf[t.id] = i; });
  const nl = Math.max(1, lanes.length), mins = planned.reduce((s, t) => s + (t.est || 30), 0);
  let grid = '';
  for (let h = hrs[0]; h < hrs[1]; h++) grid += '<div class="pl-h" style="top:' + (h - hrs[0]) * PX_H + 'px"><span class="mono">' + esc(fmtClock(wallToMs(day + 'T' + String(h).padStart(2, '0') + ':00'))) + '</span></div>';
  planned.forEach((t) => {
    const top = Math.max(0, (t.plan.at - start) / HOUR * PX_H), ht = Math.max(24, (t.est || 30) / 60 * PX_H - 3), late = TM.overdue(t, n);
    grid += '<div class="pl-block p-' + t.pri + (ht < 40 ? ' short' : '') + (late ? ' late' : '') + (t.runSince ? ' run' : '') + '" data-a="open" data-id="' + t.id + '" style="top:' + top + 'px;height:' + ht + 'px;inset-inline-start:calc(' + (laneOf[t.id] / nl) * 100 + '% + 58px);width:calc(' + 100 / nl + '% - ' + 62 / nl + 'px)">' +
      '<b>' + esc(t.title) + '</b><small class="mono">' + esc(fmtClock(t.plan.at)) + ' · ' + fmtDur((t.est || 30) * MIN) + (t.due ? ' · ' + L('مطلوبة ', 'due ') + esc(fmtClock(t.due)) : '') + '</small><button class="pl-x" data-a="planClear" data-id="' + t.id + '" title="' + L('شيلها من الخطة', 'Remove from plan') + '">' + ic('x') + '</button></div>';
  });
  if (day === S.day && n > start && n < start + (hrs[1] - hrs[0]) * HOUR) grid += '<div class="pl-now" style="top:' + (n - start) / HOUR * PX_H + 'px"></div>';
  const side = free.length ? free.map((t) => '<div class="pl-item p-' + t.pri + (TM.overdue(t, n) ? ' late' : '') + '" data-a="open" data-id="' + t.id + '"><div class="grow"><b>' + esc(t.title) + '</b><small>' + (t.due ? esc(fmtDue(t.due)) + ' · ' : '') + fmtDur((t.est || 30) * MIN) + (t.plan ? ' · ' + L('متخططة ', 'planned ') + esc(fmtStamp(t.plan.at)) : '') + '</small></div>' +
    '<input class="field mini mono" type="time" step="900" data-change="planAt" data-id="' + t.id + '" title="' + L('حطها الساعة', 'Plan at') + '"></div>').join('') : '<div class="empty" style="padding:12px">' + L('كل تاسكاتك متخططة', 'All your tasks are planned') + '</div>';
  return '<section class="sec"><div class="sec-h"><h2>' + ic('plan') + L('مخطط اليوم', 'Day planner') + '</h2><span class="c">' + fmtDur(mins * MIN) + L(' متخطط', ' planned') + '</span><span class="end"><span class="seg">' +
    [['today', L('النهارده', 'Today')], ['tomorrow', L('بكرة', 'Tomorrow')]].map((x) => '<button class="' + ((S.planDay || 'today') === x[0] ? 'on' : '') + '" data-a="planDaySet" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</span></span></div>' +
    '<div class="pl-wrap"><div class="pl-side card" data-drop="side"><h6>' + L('لسه مش متخططة', 'Not planned yet') + ' <span class="c">' + free.length + '</span></h6><p class="pl-tip">' + L('اسحب التاسك على الساعة اللي هتشتغل فيها (على الموبايل دوس مطوّل)، أو اختار الساعة من جنبها.', 'Drag a task onto the hour you will work on it (press and hold on a phone), or pick the time next to it.') + '</p>' + side + '</div>' +
    '<div class="pl-grid card" data-drop="grid" data-start="' + start + '" style="height:' + (hrs[1] - hrs[0]) * PX_H + 'px">' + grid + '<div class="pl-ghost" hidden></div></div></div></section>';
}
function pagePlan() { return inboxBlock() + plannerBlock(); }

// drag in the planner (mouse, or long press on a phone)
const PD = { p: null, on: false };
function pdEnd() { const p = PD.p; if (p && p.timer) clearTimeout(p.timer); if (p && p.ghost) p.ghost.remove(); if (p && p.el) p.el.classList.remove('dragging'); const g = $('.pl-ghost'); if (g) g.hidden = true; document.body.classList.remove('is-dragging'); PD.p = null; PD.on = false; }
function pdBegin() {
  const p = PD.p, r = p.el.getBoundingClientRect(), g = p.el.cloneNode(true);
  g.className = 'pl-drag'; g.removeAttribute('style'); g.style.width = Math.min(260, r.width) + 'px'; g.querySelectorAll('input,button').forEach((x) => x.remove());
  document.body.appendChild(g); p.ghost = g; p.el.classList.add('dragging'); document.body.classList.add('is-dragging'); PD.on = true; pdMove(p.x, p.y);
}
function pdSlot(x, y) {
  const grid = $('.pl-grid'); if (!grid) return null;
  const r = grid.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top - 10 || y > r.bottom + 10) return null;
  const start = Number(grid.dataset.start), q = 15 * MIN, at = start + Math.round(((Math.max(0, y - r.top) / PX_H) * HOUR) / q) * q;
  return { at, top: ((at - start) / HOUR) * PX_H };
}
function pdMove(x, y) {
  const p = PD.p; p.ghost.style.transform = 'translate(' + (x + 10) + 'px,' + (y - 14) + 'px)';
  const s = pdSlot(x, y), g = $('.pl-ghost'), t = db.task(p.id);
  if (g) { if (s) { g.hidden = false; g.style.top = s.top + 'px'; g.style.height = Math.max(24, ((t && t.est) || 30) / 60 * PX_H - 3) + 'px'; g.textContent = fmtClock(s.at); } else g.hidden = true; }
  p.slot = s; const side = $('.pl-side'); p.side = !s && side && (() => { const r = side.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; })();
  const sc = document.scrollingElement; if (y < 70) sc.scrollTop -= 14; else if (y > innerHeight - 90) sc.scrollTop += 14;
}
document.addEventListener('pointerdown', (ev) => {
  const el = ev.target.closest('.pl-item[data-id], .pl-block[data-id]');
  if (!el || ev.button > 0 || ev.target.closest('button, input, select')) return;
  pdEnd(); PD.p = { el, id: el.dataset.id, x: ev.clientX, y: ev.clientY, touch: ev.pointerType !== 'mouse' };
  if (PD.p.touch) PD.p.timer = setTimeout(() => { if (PD.p) { pdBegin(); try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} } }, 320);
});
document.addEventListener('pointermove', (ev) => {
  const p = PD.p; if (!p) return;
  if (!PD.on) { const d = Math.hypot(ev.clientX - p.x, ev.clientY - p.y); if (p.touch) { if (d > 10) pdEnd(); return; } if (d < 6) return; pdBegin(); }
  pdMove(ev.clientX, ev.clientY);
});
document.addEventListener('pointerup', () => {
  const p = PD.p; if (!p) return;
  if (!PD.on) return pdEnd();
  DND.swallow = true; setTimeout(() => { DND.swallow = false; }, 400);
  const id = p.id, slot = p.slot, side = p.side; pdEnd();
  if (slot) act('taskAct', { id, act: 'plan', at: slot.at }); else if (side) act('taskAct', { id, act: 'plan', at: 0 });
});
document.addEventListener('pointercancel', () => { if (PD.p && !PD.on) pdEnd(); });
document.addEventListener('touchmove', (ev) => { if (PD.on) ev.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (ev) => { if (PD.p) ev.preventDefault(); });

// ---------- the board summary for leads: what is moving, what is stuck, who is overloaded ----------
function workload() {
  const n = now(), c = core.cfg(), we = c.weekend || [5, 6], horizon = n + 7 * DAY;
  let wdays = 0; for (let k = 0; k < 7; k++) if (we.indexOf(TM.weekday(env.day(n + k * DAY))) < 0) wdays++;
  const cap = Math.max(1, wdays) * 6 * 60; // six focused hours a working day
  return db.team().filter((m) => m.active).map((m) => {
    const open = db.tasks().filter((t) => t.to === m.name && TM.isOpen(t) && t.status !== 'review' && (!t.due || t.due <= horizon));
    const mins = open.reduce((s, t) => s + Math.max(0, (t.est || 30) - Math.round(workMs(t) / MIN)), 0);
    return { name: m.name, group: m.group, n: open.length, mins, cap, pc: Math.round((mins / cap) * 100) };
  }).filter((r) => r.n).sort((a, b) => b.pc - a.pc);
}
function summaryCard() {
  if (!lead()) return '';
  const n = now(), open = db.tasks().filter(TM.isOpen), late = open.filter((t) => TM.overdue(t, n)), waiting = open.filter((t) => t.status === 'waiting'), review = open.filter((t) => t.status === 'review');
  const unack = open.filter((t) => !t.ackAt), moving = open.length - late.length - waiting.filter((t) => !TM.overdue(t, n)).length - review.length;
  const doneToday = db.tasks().filter((t) => t.status === 'done' && t.doneAt && env.day(t.doneAt) === S.day), dueToday = open.filter((t) => t.due && env.day(t.due) === S.day);
  const seg = (v, cls) => (v > 0 ? '<i class="' + cls + '" style="flex:' + v + '"></i>' : '');
  const lines = [];
  lines.push(L('النهارده خلص <b>' + doneToday.length + '</b> تاسك، وفيه <b>' + Math.max(0, moving) + '</b> ماشية من غير مشاكل.', '<b>' + doneToday.length + '</b> done today, <b>' + Math.max(0, moving) + '</b> moving with no issue.'));
  if (late.length) { const by = {}; late.forEach((t) => { by[t.to] = (by[t.to] || 0) + 1; }); const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0]; lines.push(L('<b class="bad">' + late.length + '</b> متأخرة، أكتر واحد عليه متأخر: <b>' + esc(short(top)) + '</b> (' + by[top] + ').', '<b class="bad">' + late.length + '</b> late; most with <b>' + esc(short(top)) + '</b> (' + by[top] + ').')); }
  if (waiting.length) { const w = waiting.sort((a, b) => a.waitSince - b.waitSince)[0]; lines.push(L('<b>' + waiting.length + '</b> مستنية حد. أطولهم «' + esc(w.title) + '» مستنية ' + esc(w.waitOn || '') + ' من ' + fmtDur(n - w.waitSince) + '.', '<b>' + waiting.length + '</b> waiting. Longest: “' + esc(w.title) + '” on ' + esc(w.waitOn || '') + ' for ' + fmtDur(n - w.waitSince) + '.')); }
  if (unack.length) lines.push(L('<b>' + unack.length + '</b> محدش أكد استلامها لسه.', '<b>' + unack.length + '</b> not confirmed yet.'));
  if (review.length) lines.push(L('<b>' + review.length + '</b> مستنية اعتماد.', '<b>' + review.length + '</b> waiting for approval.'));
  if (dueToday.length) lines.push(L('<b>' + dueToday.length + '</b> لسه مطلوبة النهارده.', '<b>' + dueToday.length + '</b> still due today.'));
  const wl = workload(), over = wl.filter((r) => r.pc > 100), light = wl.slice().reverse().filter((r) => r.pc < 40);
  if (over.length && light.length) lines.push(L('ممكن تخفف عن <b>' + esc(short(over[0].name)) + '</b> وتحوّل حاجة لـ <b>' + esc(short(light[0].name)) + '</b>.', 'You could move something from <b>' + esc(short(over[0].name)) + '</b> to <b>' + esc(short(light[0].name)) + '</b>.'));
  const wlH = wl.length ? wl.slice(0, 10).map((r) => '<div class="wl-r"><div class="nm">' + av(r.name).replace('class="av ', 'class="av xs ') + esc(short(r.name)) + '</div><div class="wl-bar"><i class="' + (r.pc > 100 ? 'bad' : r.pc > 80 ? 'warn' : '') + '" style="width:' + Math.min(100, r.pc) + '%"></i></div><span class="mono">' + fmtDur(r.mins * MIN) + '</span><small class="mono">' + r.pc + '%</small></div>').join('') : '<div class="empty">' + L('مفيش شغل مفتوح', 'No open work') + '</div>';
  return '<div class="two sec sum"><div class="card"><div class="sec-h"><h2>' + ic('spark') + L('ملخص اللوحة دلوقتي', 'The board right now') + '</h2><span class="c">' + open.length + L(' مفتوحة', ' open') + '</span></div>' +
    '<div class="sum-bar">' + seg(Math.max(0, moving), 'ok') + seg(waiting.filter((t) => !TM.overdue(t, n)).length, 'wait') + seg(review.length, 'warn') + seg(late.length, 'bad') + '</div>' +
    '<div class="legend" style="margin:6px 0 10px"><span><i style="background:var(--ok)"></i>' + L('ماشية', 'Moving') + '</span><span><i style="background:var(--wait)"></i>' + L('مستنية حد', 'Waiting') + '</span><span><i style="background:var(--warn)"></i>' + L('مستنية اعتماد', 'In review') + '</span><span><i style="background:var(--bad)"></i>' + L('متأخرة', 'Late') + '</span></div>' +
    '<ul class="sum-l">' + lines.map((x) => '<li>' + x + '</li>').join('') + '</ul></div>' +
    '<div class="card"><div class="sec-h"><h2>' + L('ضغط الشغل الأسبوع ده', 'Workload this week') + '</h2><span class="c">' + L('من 6 ساعات شغل في اليوم', 'of 6 focused hours a day') + '</span></div>' + wlH +
    '<small style="color:var(--ink3);display:block;margin-top:8px">' + L('الوقت المتوقع الباقي للتاسكات المفتوحة المطلوبة خلال 7 أيام (اللي ملهاش وقت متوقع محسوبة 30 دقيقة).', 'Expected time left on open tasks due in the next 7 days (tasks without an estimate count as 30 minutes).') + '</small></div></div>';
}
const _pageBoardBase = pageBoard;
pageBoard = function () { const h = _pageBoardBase(); if (!lead()) return h; const i = h.indexOf('<div class="stats">'); return i < 0 ? summaryCard() + h : h.slice(0, i) + summaryCard() + h.slice(i); };

const PLAN_DO = {
  triage(el) { openModal({ type: 'triage', id: el.dataset.id }); },
  ibClear(el) { act('taskAct', { id: el.dataset.id, act: 'clear' }); },
  planClear(el) { act('taskAct', { id: el.dataset.id, act: 'plan', at: 0 }); },
  planDaySet(el) { S.planDay = el.dataset.v; render(); },
};
Object.assign(LC_CHANGE, {
  planAt(el) { if (!el.value) return; act('taskAct', { id: el.dataset.id, act: 'plan', at: wallToMs(planDay() + 'T' + el.value) }); },
});
const PLAN_FORMS = {
  async inbox() { const v = val('ib-in'); if (!v) return; $('#ib-in').value = ''; const r = await act('taskNew', { title: v, inbox: true }); if (r.ok) { toast(L('اتحطت في الوارد', 'Added to the inbox')); const i = $('#ib-in'); if (i) i.focus(); } },
  async triage(f) {
    const due = val('t-due') ? wallToMs(val('t-due')) : 0, to = picked('t-to')[0] || S.me, rep = repFromForm();
    const patch = { title: val('t-title'), due, pri: picked('t-pri')[0] || 'normal', est: Number(picked('t-est')[0]) || 0, cat: picked('t-cat')[0] || '' };
    if (rep) patch.rep = rep;
    if (!patch.title) return toast(errMsg('need_title'), true);
    const r = await act('taskAct', { id: f.dataset.id, act: 'triage', to, patch });
    if (r.ok) { closeModal(); toast(to === S.me ? L('بقت تاسك عندك', 'It is now your task') : L('اتبعتت لـ ', 'Sent to ') + short(to)); }
  },
};
