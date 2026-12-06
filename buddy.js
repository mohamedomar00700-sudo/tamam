// Tamam, buddy: "نعناع" the tea glass that fills up with your day, the team pyramid, and "thank you, colleague".
Object.assign(IC, { heart: 'M12 21s-7.5-4.6-9.5-9.2C1 8.3 3.2 4.5 7 4.5c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.8 0 6 3.8 4.5 7.3C19.5 16.4 12 21 12 21z' });
Object.assign(ERR, { kudos_week: ['اديت 3 شكر الأسبوع ده، الأسبوع الجاي تقدر تاني', 'You gave 3 thanks this week, more next week'], kudos_today: ['شكرته النهارده بالفعل', 'You already thanked them today'] });
WHY.kudos = ['زمايله شكروه', 'Thanked by colleagues'];
BELL.kudos = ['شكرك:', 'thanked you:'];

// ---------- my day, as the buddy sees it ----------
function dayState() {
  const n = now(), mine = db.tasks().filter((t) => t.to === S.me);
  const doneToday = mine.filter((t) => (t.status === 'done' || t.status === 'review') && t.doneAt && env.day(t.doneAt) === S.day);
  const open = mine.filter((t) => TM.isOpen(t) && t.status !== 'review');
  const late = open.filter((t) => TM.overdue(t, n)), dueToday = open.filter((t) => t.due && !TM.overdue(t, n) && env.day(t.due) === S.day);
  const r = myRoutine(), rDone = r.list.filter((x) => r.doc.items[x.id]).length;
  const total = doneToday.length + late.length + dueToday.length + r.list.length, got = doneToday.length + rDone;
  const run = mine.find((t) => t.runSince);
  return { doneToday, open, late, dueToday, run, rTotal: r.list.length, rDone, total, got, level: total ? Math.min(1, got / total) : 0 };
}
const buddyOn = () => core.cfg().buddy !== false && !ls.get('tm_buddy_off_' + S.me, false);
function buddyMood(st) {
  if (S.buddyParty && S.buddyParty.until > Date.now()) return 'party';
  if (st.late.length) return 'worried';
  if (st.run) return 'focus';
  if (st.total && st.got >= st.total) return 'party';
  if (!st.total && !st.open.length) return 'sleepy';
  return 'happy';
}
function buddyLine(st, mood) {
  if (mood === 'party' && S.buddyParty && S.buddyParty.until > Date.now()) return S.buddyParty.msg;
  const pick = (a) => a[(new Date(now()).getUTCHours() + st.got) % a.length];
  if (mood === 'worried') return L('فيه ' + st.late.length + ' حاجة متأخرة. نبدأ بيهم ونخلص منهم؟', st.late.length + ' late. Shall we clear them first?');
  if (mood === 'focus') return L('ركّز، أنا جنبك. شغال على: ', 'Focus, I am right here. Working on: ') + st.run.title;
  if (mood === 'party') return L('الكوباية اتملت! يوم جامد، تسلم إيدك', 'The glass is full! Great day, well done');
  if (mood === 'sleepy') return L('مفيش حاجة عليك دلوقتي. خد نفسك واشرب حاجة', 'Nothing on you right now. Take a breather');
  return pick(L(['صباح الفل! كل ما تخلّص حاجة الكوباية بتتملي', 'خطوة خطوة وهنقفل اليوم', 'باقي ' + (st.total - st.got) + ' وتتملي الكوباية', 'يلا بينا، ورايا وراك'],
    ['Good morning! Every finished thing fills the glass', 'Step by step, we will close the day', (st.total - st.got) + ' more and the glass is full', 'Let us go, I am with you']));
}
function buddyNext(st) {
  const t = st.late[0] || (st.run ? null : sortTasks(st.dueToday.slice())[0] || sortTasks(st.open.filter((x) => x.ackAt).slice())[0]);
  return t ? '<button class="btn sm pri" data-a="open" data-id="' + t.id + '">' + ic('play') + '<span class="ell">' + L('ابدأ بـ: ', 'Start with: ') + esc(t.title) + '</span></button>' : '';
}
// The glass: an original character. Tea rises with the day; extras come with streaks and wins.
function buddySvg(level, mood, extra) {
  const top = 30, bot = 128, h = bot - top, y = bot - Math.round(h * Math.max(0.06, level)), e = extra || {};
  const eyes = mood === 'sleepy' ? '<path d="M44 74q6 5 12 0M68 74q6 5 12 0" class="bd-ln"/>'
    : mood === 'focus' ? '<path d="M43 72h13M68 72h13" class="bd-ln"/><path d="M42 66l14 3M82 66l-14 3" class="bd-ln thin"/>'
    : mood === 'party' ? '<path d="M44 76q6-9 12 0M68 76q6-9 12 0" class="bd-ln"/>'
    : '<circle cx="50" cy="73" r="4.6" class="bd-eye"/><circle cx="74" cy="73" r="4.6" class="bd-eye"/><circle cx="51.6" cy="71.4" r="1.5" fill="#fff"/><circle cx="75.6" cy="71.4" r="1.5" fill="#fff"/>' + (mood === 'worried' ? '<path d="M43 63l12-3M81 63l-12-3" class="bd-ln thin"/>' : '');
  const mouth = mood === 'party' ? '<path d="M52 86q10 14 20 0z" class="bd-mouth"/>' : mood === 'worried' ? '<path d="M53 92q4-4 8 0t8 0" class="bd-ln"/>' : mood === 'sleepy' ? '<ellipse cx="62" cy="90" rx="3.5" ry="2.6" class="bd-mouth"/>' : mood === 'focus' ? '<path d="M55 89h14" class="bd-ln"/>' : '<path d="M53 86q9 9 18 0" class="bd-ln"/>';
  return '<svg class="bd-svg m-' + mood + '" viewBox="0 0 124 150" role="img" aria-label="' + L('نعناع', 'Mint') + '">' +
    '<defs><clipPath id="bd-cl"><path d="M24 30h76l-9 98a6 6 0 0 1-6 5H39a6 6 0 0 1-6-5z"/></clipPath></defs>' +
    (mood === 'focus' ? '<g class="bd-steam"><path d="M48 22q-5-6 0-12t0-12"/><path d="M62 22q-5-6 0-12t0-12"/><path d="M76 22q-5-6 0-12t0-12"/></g>' : '') +
    (mood === 'sleepy' ? '<g class="bd-z"><text x="96" y="22">z</text><text x="106" y="10">z</text></g>' : '') +
    '<ellipse cx="62" cy="141" rx="36" ry="5" class="bd-shadow"/>' +
    (e.tray ? '<rect x="14" y="134" width="96" height="7" rx="3.5" class="bd-tray"/>' : '') +
    '<path d="M24 30h76l-9 98a6 6 0 0 1-6 5H39a6 6 0 0 1-6-5z" class="bd-glass"/>' +
    '<g clip-path="url(#bd-cl)"><rect x="0" y="' + y + '" width="124" height="' + (bot - y + 8) + '" class="bd-tea"/><path d="M0 ' + y + 'q15 -5 31 0t31 0t31 0t31 0v5H0z" class="bd-wave"/></g>' +
    '<path d="M24 30h76l-9 98a6 6 0 0 1-6 5H39a6 6 0 0 1-6-5z" class="bd-rim"/><path d="M33 40l6 80" class="bd-shine"/>' +
    (mood === 'party' || mood === 'happy' ? '<circle cx="42" cy="84" r="4.5" class="bd-cheek"/><circle cx="82" cy="84" r="4.5" class="bd-cheek"/>' : '') +
    eyes + mouth + (mood === 'worried' ? '<path d="M92 52q4 7 0 9q-4-2 0-9z" class="bd-drop"/>' : '') +
    (e.mint ? '<g class="bd-mint"><path d="M86 30q2-16 14-22" class="bd-ln stem"/><path d="M98 9q14-4 15 8q-12 4-15-8z" class="bd-leaf"/><path d="M92 18q-12-8-4-18q10 6 4 18z" class="bd-leaf"/></g>' : '') +
    (e.lemon ? '<g class="bd-lemon"><circle cx="30" cy="31" r="11"/><path d="M30 20v22M19 31h22M22 23l16 16M38 23L22 39"/></g>' : '') +
    (e.star ? '<path d="M62 1l3.6 7.3 8 1.2-5.8 5.6 1.4 8-7.2-3.8-7.2 3.8 1.4-8-5.8-5.6 8-1.2z" class="bd-star"/>' : '') +
    (mood === 'party' ? '<g class="bd-spark"><path d="M8 50l4 4M8 54l4-4M112 60l4 4M112 64l4-4M14 96l3 3M14 99l3-3"/></g>' : '') + '</svg>';
}
function buddyCard() {
  if (!buddyOn()) return '';
  const st = dayState(), mood = buddyMood(st), x = leagueOn() ? myLeague() : null, streak = x ? x.mine.streak : 0;
  const extra = { mint: streak >= 3, lemon: streak >= 5, tray: streak >= 10, star: !!(x && x.lg.champs && Object.values(x.lg.champs).some((c) => c.name === S.me)) };
  const next = mood === 'focus' ? '' : buddyNext(st);
  const pct = Math.round(st.level * 100);
  const goal = x && x.lg.team ? x.lg.team : null;
  return '<section class="buddy card"><div class="bd-wrap" data-a="buddyPoke" title="' + L('دوس على نعناع', 'Poke Mint') + '">' + buddySvg(st.level, mood, extra) + '</div>' +
    '<div class="bd-body"><div class="bd-name"><b>' + L('نعناع', 'Mint') + '</b><small>' + L('رفيقك في الشغل', 'your work buddy') + '</small>' +
    '<button class="btn sm ghost bd-x" data-a="buddyOff" title="' + L('اخفي نعناع', 'Hide Mint') + '">' + ic('x') + '</button></div>' +
    '<p class="bd-say">' + esc(buddyLine(st, mood)) + '</p>' +
    '<div class="bd-meter"><div class="bd-bar"><i style="width:' + pct + '%"></i></div><span class="mono">' + st.got + '/' + st.total + '</span><small>' + L('الكوباية النهارده: تاسكات خلصت + روتين', 'Today’s glass: tasks done + routine') + '</small></div>' +
    '<div class="bd-acts">' + next + '<button class="btn sm" data-a="kudosNew">' + ic('heart') + L('شكرًا يا زميلي', 'Thank a colleague') + '</button>' + '</div>' +
    (extra.mint || extra.lemon || extra.tray || extra.star ? '<small class="bd-got">' + L('نعناع كسب: ', 'Mint earned: ') + [extra.mint && L('ورقة نعناع (3 أيام ورا بعض)', 'a mint leaf (3-day streak)'), extra.lemon && L('شريحة لمون (5 أيام)', 'a lemon slice (5 days)'), extra.tray && L('صينية (10 أيام)', 'a tray (10 days)'), extra.star && L('نجمة بطل الأسبوع اللي فات', 'last week’s champion star')].filter(Boolean).join('، ') + '</small>'
      : '<small class="bd-got">' + L('كمّل روتينك 3 أيام ورا بعض ونعناع ياخد ورقة نعناع', 'Finish your routine 3 days in a row and Mint gets a mint leaf') + '</small>') + '</div>' +
    (goal ? pyramidMini(goal) : '') + '</section>';
}

// ---------- the team pyramid: every block is a share of the on-time goal ----------
const PYR_ROWS = 6, PYR_N = 21;
function pyramidSvg(team, big) {
  const filled = team.onTime == null ? 0 : Math.round(Math.min(1, team.onTime / Math.max(1, team.goal)) * PYR_N), reached = filled >= PYR_N;
  const W = 168, bw = 24, bh = 15, base = 132; let k = 0, h = '';
  for (let r = 0; r < PYR_ROWS; r++) {
    const n = PYR_ROWS - r, x0 = (W - n * bw) / 2;
    for (let i = 0; i < n; i++) { const on = k < filled; h += '<rect x="' + (x0 + i * bw + 1) + '" y="' + (base - (r + 1) * bh + 1) + '" width="' + (bw - 2) + '" height="' + (bh - 2) + '" rx="2" class="py-b' + (on ? ' on' : '') + '" style="--d:' + k * 40 + 'ms"/>'; k++; }
  }
  const sun = '<circle cx="' + (reached ? 140 : 150) + '" cy="' + (reached ? 22 : 30) + '" r="' + (reached ? 13 : 9) + '" class="py-sun' + (reached ? ' on' : '') + '"/>';
  const flag = reached ? '<path d="M84 42V18" class="py-pole"/><path d="M84 18h16l-4 5 4 5H84z" class="py-flag"/>' : '';
  return '<svg class="py-svg' + (big ? ' big' : '') + '" viewBox="0 0 168 140" role="img" aria-label="' + L('هرم الفريق ', 'Team pyramid ') + filled + '/' + PYR_N + '">' + sun + '<path d="M0 133h168" class="py-ground"/>' + h + flag + '</svg>';
}
function pyramidMini(team) {
  return '<button class="py-mini" data-a="go" data-v="league" title="' + L('هرم الفريق', 'Team pyramid') + '">' + pyramidSvg(team) + '<small>' + L('هرم الفريق ', 'Team pyramid ') + '<span class="ltr"><b class="mono">' + (team.onTime == null ? '—' : team.onTime + '%') + '</b> / ' + team.goal + '%</span></small></button>';
}
function pyramidSection(team) {
  const filled = team.onTime == null ? 0 : Math.round(Math.min(1, team.onTime / Math.max(1, team.goal)) * PYR_N);
  return '<div class="card sec goal py-card">' + pyramidSvg(team, true) + '<div><div class="sec-h"><h2>' + L('هرم الفريق', 'The team pyramid') + '</h2><span class="end mono">' + (team.onTime == null ? '—' : team.onTime + '%') + ' / ' + team.goal + '%</span></div>' +
    '<p style="margin:0 0 6px;color:var(--ink2)">' + (filled >= PYR_N ? L('الهرم اتبنى! الفريق وصل للهدف الأسبوع ده.', 'The pyramid is built! The team reached the goal this week.')
      : L('كل تاسك بتخلص في ميعادها بتحط حجر. باقي ' + (PYR_N - filled) + ' حجر ونوصل للهدف.', 'Every task finished on time lays a block. ' + (PYR_N - filled) + ' blocks to the goal.')) + '</p>' +
    '<small style="color:var(--ink3)">' + L('نسبة التاسكات اللي خلصت في ميعادها الأسبوع ده. ', 'Share of tasks finished on time this week. ') + team.done + L(' تاسك خلصت · ', ' done · ') + team.pts + L(' نقطة للفريق', ' team points') + '</small></div></div>';
}

// ---------- thank you, colleague ----------
const KUDOS_WHY = [['ساعدني في مكالمة صعبة', 'Helped me with a hard call'], ['غطّى مكاني', 'Covered for me'], ['شرحلي حاجة', 'Explained something to me'], ['شغل نضيف وسريع', 'Clean, fast work'], ['رفع الروح المعنوية', 'Lifted the mood']];
EXTRA_MODALS.kudos = (m) => {
  const wk = TM.weekOf(S.day, core.cfg().weekStart), used = db.kudos().filter((k) => k.by === S.me && env.day(k.at) >= wk.from && env.day(k.at) < wk.to).length, left = Math.max(0, TM.KUDOS_WEEK - used);
  const t = m.taskId ? db.task(m.taskId) : null;
  return '<form class="modal" data-form="kudos" data-task="' + esc(m.taskId || '') + '"><h3>' + ic('heart').replace('<svg', '<svg class="kd-h"') + L('شكرًا يا زميلي', 'Thank a colleague') + '</h3>' +
    '<p style="margin:-6px 0 12px;color:var(--ink2);font-size:13.5px">' + L('الشكر بيظهر للفريق كله في الدوري، واللي بتشكره بياخد ' + TM.PTS.kudos + ' نقط. باقيلك ' + left + ' من ' + TM.KUDOS_WEEK + ' الأسبوع ده.', 'Thanks show to the whole team in the league, and they get ' + TM.PTS.kudos + ' points. You have ' + left + ' of ' + TM.KUDOS_WEEK + ' left this week.') + '</p>' +
    (t ? '<p class="pill" style="margin:0 0 12px">' + t.id + ' · ' + esc(t.title) + '</p>' : '') +
    '<div class="fgrp"><label class="lb">' + L('تشكر مين', 'Who to thank') + '</label>' + peoplePicker('k-to', false, m.to ? [m.to] : [], true) + '</div>' +
    '<div class="fgrp"><label class="lb" for="k-note">' + L('على إيه', 'For what') + '</label><div class="chips" style="margin-bottom:7px">' + KUDOS_WHY.map((w) => '<button type="button" class="chip" data-a="kudosWhy" data-v="' + esc(L(w[0], w[1])) + '">' + esc(L(w[0], w[1])) + '</button>').join('') + '</div>' +
    '<input class="field" id="k-note" maxlength="200" placeholder="' + L('اكتب بكلامك', 'In your own words') + '"></div>' +
    '<div class="modal-foot"><button class="btn ghost" type="button" data-a="closeModal">' + L('إلغاء', 'Cancel') + '</button><button class="btn pri" type="submit"' + (left ? '' : ' disabled') + '>' + ic('heart') + L('ابعت الشكر', 'Send thanks') + '</button></div></form>';
};
function kudosWall() {
  const list = db.kudos().sort((a, b) => b.at - a.at).slice(0, 12);
  return '<section class="sec"><div class="sec-h"><h2>' + ic('heart').replace('<svg', '<svg class="kd-h"') + L('شكرًا يا زميلي', 'Thank you, colleague') + '</h2><span class="c">' + list.length + '</span><span class="end"><button class="btn sm pri" data-a="kudosNew">' + ic('heart') + L('اشكر حد', 'Thank someone') + '</button></span></div>' +
    (list.length ? '<div class="kd-wall">' + list.map((k) => '<div class="kd-card' + (k.to === S.me ? ' me' : '') + '"><div class="kd-top">' + av(k.by) + '<span class="kd-arrow">' + ic('heart') + '</span>' + av(k.to) + stamp(k.at) + '</div><p><b>' + esc(short(k.by)) + '</b> ' + L('شكر', 'thanked') + ' <b>' + esc(short(k.to)) + '</b></p><q>' + esc(k.note) + '</q>' + (k.taskId ? '<button class="linkish" data-a="open" data-id="' + k.taskId + '">' + k.taskId + '</button>' : '') + '</div>').join('') + '</div>'
      : emptyBox(L('لسه محدش شكر حد الأسبوع ده. ابدأ إنت!', 'No thanks yet this week. Be the first!'))) + '</section>';
}

// ---------- hooks into the pages ----------
const _pageToday = pageToday;
pageToday = function () { const h = _pageToday(), q = quickBar(); return q + buddyCard() + h.slice(q.length); };
const _pageLeague = pageLeague;
pageLeague = function () {
  let h = _pageLeague(); const lg = S.league;
  if (lg && lg.team) h = h.replace(/<div class="card sec goal">[\s\S]*?<\/small><\/div>/, pyramidSection(lg.team));
  return lg ? h + kudosWall() : h;
};
PAGES.today = pageToday; PAGES.league = pageLeague;
const _onDone = onDone;
onDone = function (t) {
  const before = dayState().doneToday.length;
  _onDone(t);
  if (t.to !== S.me) return;
  const first = before === 0;
  S.buddyParty = { until: Date.now() + 5000, msg: first ? L('أول تاسك النهارده! بداية حلوة', 'First task of the day! Nice start') : L('برافو! الكوباية بتتملي', 'Bravo! The glass is filling up') };
  render({ soft: true }); setTimeout(() => { if (S.view === 'today') render({ soft: true }); }, 5100);
};
const _bellFeed = feed;
feed = function () {
  const out = _bellFeed(), from = now() - 14 * DAY;
  db.kudos().forEach((k) => { if (k.to === S.me && k.at >= from) out.push({ at: k.at, by: k.by, k: 'kudos', id: k.taskId || '', title: '', text: k.note }); });
  return out.sort((a, b) => b.at - a.at).slice(0, 80);
};
const _bellCheck = bellCheck;
bellCheck = function () {
  const last = S.kudosPing || (S.kudosPing = now() - 1);
  const fresh = db.kudos().filter((k) => k.to === S.me && k.at > last); S.kudosPing = now();
  if (fresh.length) { toast(short(fresh[0].by) + L(' شكرك: ', ' thanked you: ') + fresh[0].note); S.buddyParty = { until: Date.now() + 6000, msg: L(short(fresh[0].by) + ' شكرك! تستاهل', short(fresh[0].by) + ' thanked you! Well deserved') }; }
  _bellCheck();
};
const BUDDY_DO = {
  buddyPoke() {
    const lines = L(['أيوه؟ أنا هنا', 'دغدغة! ركّز في شغلك بقى', 'كل حاجة بتخلصها بتملّيني', 'لو محتاج تبلّغ حد، سجلها في "بلّغت"'], ['Yes? I am here', 'That tickles! Back to work', 'Every finished thing fills me up', 'Told someone something? Log it in "I told"']);
    S.buddyParty = { until: Date.now() + 2500, msg: lines[(S.poke = ((S.poke || 0) + 1)) % lines.length] };
    render({ soft: true }); setTimeout(() => { if (S.view === 'today') render({ soft: true }); }, 2600);
  },
  buddyOff() { ls.set('tm_buddy_off_' + S.me, true); toast(L('نعناع استخبى. ترجّعه من الإعدادات', 'Mint is hidden. Bring it back in Setup')); render(); },
  buddyBack() { ls.del('tm_buddy_off_' + S.me); render(); },
  kudosNew(el) { openModal({ type: 'kudos', to: el.dataset.to || '', taskId: el.dataset.task || '' }); },
  kudosWhy(el) { $('#k-note').value = el.dataset.v; },
};
Object.assign(DO, BUDDY_DO);
Object.assign(FORMS, {
  async kudos(f) {
    const to = picked('k-to')[0], note = val('k-note');
    if (!to) return toast(errMsg('bad_person'), true);
    if (!note) return toast(errMsg('need_note'), true);
    const res = await act('kudos', { to, note, taskId: f.dataset.task || undefined });
    if (res.ok) { closeModal(); S.leagueAt = 0; celebrate(L('وصل الشكر لـ ', 'Thanks sent to ') + short(to)); }
  },
});
if (S.ready && me()) render({ fresh: true });
