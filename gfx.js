/* Tamam graphics layer: Tech Source brand, 3D-looking Mint glass, 3D pyramid, trophy, page emblems,
   stat icons and the sign-in screen. Loaded last; only replaces how things are drawn. */
let GFX_N = 0;
const gid = (p) => p + '-' + (++GFX_N);
const TS_LOGO_W = 'assets/ts-logo-white.png', TS_MARK_W = 'assets/ts-mark-navy.png';

// ---------- Mint, a glass of tea with light, refraction and a real liquid surface ----------
buddySvg = function (level, mood, extra) {
  const e = extra || {}, k = gid('bd');
  const cx = 80, yT = 40, yB = 160, hwT = 44, hwB = 32, ryT = 9, ryB = 7;
  const hw = (y) => hwT - (y - yT) / (yB - yT) * (hwT - hwB);
  const lv = Math.max(0.07, Math.min(1, level)), yL = yB - lv * (yB - 54), rx = hw(yL) - 3.5, ry = Math.max(2.5, rx * 0.2);
  const sil = (i) => 'M' + (cx - hwT + i) + ' ' + yT + 'L' + (cx - hwB + i) + ' ' + yB + 'A' + (hwB - i) + ' ' + (ryB - i * 0.4) + ' 0 0 0 ' + (cx + hwB - i) + ' ' + yB + 'L' + (cx + hwT - i) + ' ' + yT + 'A' + (hwT - i) + ' ' + (ryT - i * 0.3) + ' 0 0 0 ' + (cx - hwT + i) + ' ' + yT + 'Z';
  const eyeY = 106, ink = '#0d1d3a';
  const eye = (x) => '<ellipse cx="' + x + '" cy="' + eyeY + '" rx="6" ry="7" fill="' + ink + '" stroke="#fff" stroke-width="1.6"/><circle cx="' + (x + 2) + '" cy="' + (eyeY - 2.6) + '" r="2.3" fill="#fff"/><circle cx="' + (x - 2) + '" cy="' + (eyeY + 2.6) + '" r="1" fill="#fff" opacity=".7"/>';
  const line = (d, w) => '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + ((w || 3.6) + 2.4) + '" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><path d="' + d + '" fill="none" stroke="' + ink + '" stroke-width="' + (w || 3.6) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const eyes = mood === 'sleepy' ? line('M60 106q6 5 12 0M88 106q6 5 12 0')
    : mood === 'focus' ? line('M59 105h13M88 105h13') + line('M58 97l14 3M102 97l-14 3', 2.6)
    : mood === 'party' ? line('M59 108q7-10 14 0M87 108q7-10 14 0')
    : eye(66) + eye(94) + (mood === 'worried' ? line('M58 97l13-5M102 97l-13-5', 2.6) : '');
  const mouth = mood === 'party' ? '<path d="M70 118q10 15 20 0z" fill="' + ink + '" stroke="#fff" stroke-width="1.6"/><path d="M74 124q6 5 12 0" fill="#ff7a8a"/>'
    : mood === 'worried' ? line('M70 124q5-5 10 0t10 0', 3) : mood === 'sleepy' ? '<ellipse cx="80" cy="121" rx="4" ry="3" fill="' + ink + '" stroke="#fff" stroke-width="1.4"/>'
    : mood === 'focus' ? line('M73 121h14', 3.2) : line('M70 117q10 11 20 0', 3.4);
  const leafD = (x, y, r, s) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + (s || 1) + ')" opacity=".9"><path d="M0 0C6-10 22-12 30-4C22 6 6 8 0 0Z" fill="url(#' + k + 'lfd)"/><path d="M2 -0.5C10-3 18-4 27-4" stroke="#8fd17a" stroke-width="1" fill="none" opacity=".7"/></g>';
  const leaf = (x, y, r, s) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + (s || 1) + ')"><path d="M0 0C6-10 22-12 30-4C22 6 6 8 0 0Z" fill="url(#' + k + 'lf)"/><path d="M2 -0.5C10-3 18-4 27-4" stroke="#bff5cf" stroke-width="1.2" fill="none" opacity=".8"/></g>';
  return '<svg class="bd-svg m-' + mood + '" viewBox="0 0 160 196" role="img" aria-label="' + L('نعناع', 'Mint') + '"><defs>' +
    '<linearGradient id="' + k + 'gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".18" stop-color="#dbeeff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset=".82" stop-color="#cfe6ff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".55"/></linearGradient>' +
    '<linearGradient id="' + k + 'tea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4f8c4" stop-opacity=".92"/><stop offset=".45" stop-color="#a6dc72" stop-opacity=".9"/><stop offset="1" stop-color="#4f9a34" stop-opacity=".95"/></linearGradient>' +
    '<linearGradient id="' + k + 'side" x1="0" x2="1"><stop offset="0" stop-color="#1f5a1a" stop-opacity=".4"/><stop offset=".28" stop-color="#1f5a1a" stop-opacity="0"/><stop offset=".7" stop-color="#1f5a1a" stop-opacity="0"/><stop offset="1" stop-color="#1f5a1a" stop-opacity=".45"/></linearGradient>' +
    '<radialGradient id="' + k + 'sf" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="#f4ffe6"/><stop offset=".6" stop-color="#c9ef9e"/><stop offset="1" stop-color="#86c95a"/></radialGradient>' +
    '<radialGradient id="' + k + 'sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#001c54" stop-opacity=".38"/><stop offset="1" stop-color="#001c54" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="' + k + 'ca" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7ddc5a" stop-opacity=".5"/><stop offset="1" stop-color="#7ddc5a" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="' + k + 'hl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="' + k + 'lfd" x1="0" x2="1"><stop offset="0" stop-color="#0f5a26"/><stop offset="1" stop-color="#2f8f3e"/></linearGradient>' +
    '<linearGradient id="' + k + 'lf" x1="0" x2="1"><stop offset="0" stop-color="#16a34a"/><stop offset=".6" stop-color="#4ade80"/><stop offset="1" stop-color="#bbf7d0"/></linearGradient>' +
    '<radialGradient id="' + k + 'lm" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbd1"/><stop offset=".7" stop-color="#ffe45c"/><stop offset="1" stop-color="#e2b100"/></radialGradient>' +
    '<linearGradient id="' + k + 'st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffc21a"/><stop offset="1" stop-color="#e08600"/></linearGradient>' +
    '<linearGradient id="' + k + 'tr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f9ff"/><stop offset=".5" stop-color="#b9c8de"/><stop offset="1" stop-color="#7f93b2"/></linearGradient>' +
    '<filter id="' + k + 'bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
    '<clipPath id="' + k + 'in"><path d="' + sil(3.2) + '"/></clipPath></defs>' +
    (mood === 'focus' ? '<g class="bd-steam" filter="url(#' + k + 'bl)"><path d="M66 30q-6-8 0-16t0-16"/><path d="M80 30q-6-8 0-16t0-16"/><path d="M94 30q-6-8 0-16t0-16"/></g>' : '') +
    (mood === 'sleepy' ? '<g class="bd-z"><text x="118" y="30">z</text><text x="130" y="16">z</text></g>' : '') +
    (e.tray ? '<ellipse cx="80" cy="176" rx="64" ry="13" fill="#5b6f8f"/><ellipse cx="80" cy="172" rx="64" ry="13" fill="url(#' + k + 'tr)"/><ellipse cx="80" cy="171" rx="52" ry="9" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/>' : '') +
    '<ellipse cx="80" cy="' + (e.tray ? 170 : 172) + '" rx="46" ry="9" fill="url(#' + k + 'sh)"/>' +
    (lv > 0.1 ? '<ellipse cx="96" cy="' + (e.tray ? 170 : 172) + '" rx="34" ry="7" fill="url(#' + k + 'ca)"/>' : '') +
    '<path d="' + sil(0) + '" fill="url(#' + k + 'gl)"/>' +
    '<g clip-path="url(#' + k + 'in)"><path d="M0 ' + yL + 'H160V' + (yB - 9) + 'Q80 ' + (yB - 2) + ' 0 ' + (yB - 9) + 'Z" fill="url(#' + k + 'tea)"/><path d="M0 ' + yL + 'H160V' + (yB - 9) + 'Q80 ' + (yB - 2) + ' 0 ' + (yB - 9) + 'Z" fill="url(#' + k + 'side)"/>' +
      leafD(cx - 26, Math.min(yB - 10, yL + 24), -18, .72) + leafD(cx + 4, Math.min(yB - 6, yL + 42), 24, .62) + leafD(cx - 8, Math.min(yB - 14, yL + 14), 160, .5) +
      '<circle cx="62" cy="' + Math.min(yB - 6, yL + 30) + '" r="1.6" fill="#fff" opacity=".5" class="bd-bub"/><circle cx="98" cy="' + Math.min(yB - 4, yL + 50) + '" r="1.2" fill="#fff" opacity=".45" class="bd-bub b2"/></g>' +
    '<g class="bd-surf"><ellipse cx="' + cx + '" cy="' + yL + '" rx="' + rx + '" ry="' + ry + '" fill="url(#' + k + 'sf)"/><ellipse cx="' + (cx - rx * 0.25) + '" cy="' + (yL - ry * 0.2) + '" rx="' + rx * 0.4 + '" ry="' + ry * 0.35 + '" fill="#fff" opacity=".45"/></g>' +
    '<path d="M' + (cx - hwB + 2) + ' ' + (yB - 8) + 'Q' + cx + ' ' + (yB - 1) + ' ' + (cx + hwB - 2) + ' ' + (yB - 8) + 'L' + (cx + hwB - 1) + ' ' + yB + 'A' + (hwB - 1) + ' 6 0 0 1 ' + (cx - hwB + 1) + ' ' + yB + 'Z" fill="#dff0ff" opacity=".35"/><path d="M' + (cx - hwB + 6) + ' ' + (yB + 2) + 'Q' + cx + ' ' + (yB + 7) + ' ' + (cx + hwB - 6) + ' ' + (yB + 2) + '" stroke="#fff" stroke-opacity=".8" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M' + (cx - hwT + 3) + ' ' + yT + 'A' + (hwT - 3) + ' ' + (ryT - 2) + ' 0 0 1 ' + (cx + hwT - 3) + ' ' + yT + 'L' + (cx + hwT - 5) + ' ' + (yT + 18) + 'Q' + cx + ' ' + (yT + 8) + ' ' + (cx - hwT + 5) + ' ' + (yT + 18) + 'Z" fill="#9fc6ef" opacity=".14"/>' +
    '<path d="' + sil(0) + '" fill="none" stroke="#0b3f74" stroke-opacity=".28" stroke-width="1.4"/>' +
    '<ellipse cx="' + cx + '" cy="' + yT + '" rx="' + hwT + '" ry="' + ryT + '" fill="none" stroke="#fff" stroke-width="2.4" stroke-opacity=".95"/>' +
    '<path d="M' + (cx - hwT + 3) + ' ' + yT + 'A' + (hwT - 3) + ' ' + (ryT - 2) + ' 0 0 1 ' + (cx + hwT - 3) + ' ' + yT + '" fill="none" stroke="#0b3f74" stroke-opacity=".25" stroke-width="1.2"/>' +
    '<path d="M44 52L54 150L60 150L52 52Z" fill="url(#' + k + 'hl)" opacity=".75"/><path d="M110 56L104 140L107 140L114 56Z" fill="url(#' + k + 'hl)" opacity=".45"/>' +
    '<circle cx="50" cy="48" r="2.4" fill="#fff"/>' +
    (mood === 'party' || mood === 'happy' ? '<ellipse cx="56" cy="118" rx="6" ry="3.6" fill="#ff6b8a" opacity=".55"/><ellipse cx="104" cy="118" rx="6" ry="3.6" fill="#ff6b8a" opacity=".55"/>' : '') +
    eyes + mouth +
    (mood === 'worried' ? '<path d="M116 78q5 8 0 11q-5-3 0-11z" fill="#7cc4ff" stroke="#fff" stroke-width="1"/>' : '') +
    (e.mint ? '<g class="bd-mint"><path d="M104 44q3-20 18-30" fill="none" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>' + leaf(118, 18, -40, 1.05) + leaf(110, 30, 200, .9) + leaf(120, 12, 15, .75) + '</g>' : '') +
    (e.lemon ? '<g transform="translate(40 40)"><circle r="15" fill="#d9a400"/><circle r="13.5" fill="url(#' + k + 'lm)"/><g stroke="#fff6c4" stroke-width="1.6" opacity=".9"><path d="M0-12V12M-12 0H12M-8.5-8.5L8.5 8.5M8.5-8.5L-8.5 8.5"/></g><circle r="2.4" fill="#fff6c4"/></g>' : '') +
    (e.star ? '<g transform="translate(80 8)"><path d="M0-12l3.9 7.9 8.7 1.3-6.3 6.1 1.5 8.7L0 7.9l-7.8 4.1 1.5-8.7-6.3-6.1 8.7-1.3z" fill="url(#' + k + 'st)" stroke="#b86e00" stroke-width="1"/><path d="M0-12l3.9 7.9 8.7 1.3-6.3 6.1 1.5 8.7L0 7.9z" fill="#b86e00" opacity=".22"/></g>' : '') +
    (mood === 'party' ? '<g class="bd-conf"><rect x="10" y="60" width="7" height="4" rx="1" fill="#ff6b1a" transform="rotate(30 13 62)"/><rect x="142" y="70" width="7" height="4" rx="1" fill="#2484c6" transform="rotate(-25 145 72)"/><rect x="20" y="118" width="6" height="4" rx="1" fill="#16d4a0" transform="rotate(60 23 120)"/><rect x="136" y="128" width="6" height="4" rx="1" fill="#ffc21a" transform="rotate(-50 139 130)"/><circle cx="30" cy="86" r="3" fill="#ffc21a"/><circle cx="132" cy="100" r="3" fill="#ff6b1a"/></g>' : '') +
    '</svg>';
};

// ---------- the team pyramid in 3D stone blocks ----------
pyramidSvg = function (team, big) {
  const filled = team.onTime == null ? 0 : Math.round(Math.min(1, team.onTime / Math.max(1, team.goal)) * PYR_N), reached = filled >= PYR_N, k = gid('py');
  const W = 220, bw = 28, bh = 17, dx = 9, dy = -7, base = 156; let n0 = 0, h = '';
  for (let r = 0; r < PYR_ROWS; r++) {
    const n = PYR_ROWS - r, x0 = (W - n * bw) / 2 - dx / 2, y = base - (r + 1) * bh;
    for (let i = 0; i < n; i++) {
      const on = n0 < filled, x = x0 + i * bw, c = on ? 'on' : 'off';
      h += '<g class="py-b ' + c + '" style="--d:' + (n0 * 0.04).toFixed(2) + 's">' +
        '<path d="M' + x + ' ' + y + 'l' + dx + ' ' + dy + 'h' + bw + 'l' + (-dx) + ' ' + (-dy) + 'z" class="py-top"/>' +
        '<path d="M' + (x + bw) + ' ' + y + 'l' + dx + ' ' + dy + 'v' + bh + 'l' + (-dx) + ' ' + (-dy) + 'z" class="py-side"/>' +
        '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" class="py-front" fill="' + (on ? 'url(#' + k + 'f)' : '') + '"/>' +
        (on ? '<path d="M' + (x + 3) + ' ' + (y + 3) + 'h' + (bw - 10) + '" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>' : '') + '</g>';
      n0++;
    }
  }
  const top = base - PYR_ROWS * bh, fx = W / 2;
  const flag = reached ? '<g class="py-flagg"><path d="M' + fx + ' ' + (top - 4) + 'V' + (top - 40) + '" stroke="#e7eef8" stroke-width="2.4" stroke-linecap="round"/><path d="M' + fx + ' ' + (top - 40) + 'q10-4 20 0t20 0v14q-10-4-20 0t-20 0z" style="fill:url(#' + k + 'fl)" class="py-flag"/></g>' : '';
  return '<svg class="py-svg' + (big ? ' big' : '') + '" viewBox="0 0 ' + W + ' 180" role="img" aria-label="' + L('هرم الفريق ', 'Team pyramid ') + filled + '/' + PYR_N + '"><defs>' +
    '<linearGradient id="' + k + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd58a"/><stop offset="1" stop-color="#d9913a"/></linearGradient>' +
    '<radialGradient id="' + k + 'sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4c2"/><stop offset=".35" stop-color="#ffc64a"/><stop offset=".6" stop-color="#ff9a2a" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a2a" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="' + k + 'sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d9a2"/><stop offset="1" stop-color="#e0b26a"/></linearGradient>' +
    '<linearGradient id="' + k + 'fl" x1="0" x2="1"><stop offset="0" stop-color="#ff6b1a"/><stop offset="1" stop-color="#ffa24d"/></linearGradient></defs>' +
    '<circle cx="' + (reached ? 178 : 190) + '" cy="' + (reached ? 34 : 44) + '" r="' + (reached ? 30 : 22) + '" style="fill:url(#' + k + 'sun)" class="py-sun' + (reached ? ' on' : '') + '"/>' +
    '<path d="M0 162q40-14 90-6t130-4v28H0z" fill="url(#' + k + 'sand)" class="py-dune"/>' +
    '<ellipse cx="' + (W / 2 - 14) + '" cy="' + (base + 4) + '" rx="96" ry="7" fill="#7a4a12" opacity=".22"/>' + h + flag + '</svg>';
};

// ---------- 3D trophy for the league hero ----------
function trophySvg() {
  const k = gid('tr');
  return '<svg class="tr-svg" viewBox="0 0 140 160" aria-hidden="true"><defs>' +
    '<linearGradient id="' + k + 'g" x1="0" x2="1"><stop offset="0" stop-color="#b86e00"/><stop offset=".3" stop-color="#ffd35c"/><stop offset=".5" stop-color="#fff3b8"/><stop offset=".7" stop-color="#ffc21a"/><stop offset="1" stop-color="#a65e00"/></linearGradient>' +
    '<linearGradient id="' + k + 'b" x1="0" x2="1"><stop offset="0" stop-color="#001c54"/><stop offset=".5" stop-color="#1268b3"/><stop offset="1" stop-color="#001c54"/></linearGradient>' +
    '<radialGradient id="' + k + 'gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd35c" stop-opacity=".7"/><stop offset="1" stop-color="#ffd35c" stop-opacity="0"/></radialGradient></defs>' +
    '<circle cx="70" cy="62" r="62" fill="url(#' + k + 'gl)"/>' +
    '<path d="M38 26c-22 0-26 34 6 40M102 26c22 0 26 34-6 40" fill="none" stroke="url(#' + k + 'g)" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M34 18h72v14c0 30-16 50-36 50S34 62 34 32z" fill="url(#' + k + 'g)"/>' +
    '<ellipse cx="70" cy="18" rx="36" ry="6" fill="#ffe9a0"/><ellipse cx="70" cy="18" rx="30" ry="4" fill="#c98400"/>' +
    '<path d="M48 30c0 20 6 34 14 42" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round" fill="none"/>' +
    '<path d="M62 82h16l4 22H58z" fill="url(#' + k + 'g)"/><rect x="46" y="104" width="48" height="10" rx="3" fill="url(#' + k + 'g)"/>' +
    '<path d="M36 114h68l6 30H30z" fill="url(#' + k + 'b)"/><path d="M30 144h80v6H30z" fill="#001033"/>' +
    '<path d="M70 38l4.4 8.9 9.8 1.4-7.1 6.9 1.7 9.8L70 60.4l-8.8 4.6 1.7-9.8-7.1-6.9 9.8-1.4z" fill="#fff" opacity=".9"/></svg>';
}
const _pageLeagueG = pageLeague;
pageLeague = function () { return _pageLeagueG().replace('<div class="lg-hero">', '<div class="lg-hero"><div class="lg-trophy">' + trophySvg() + '</div>'); };

// ---------- stat tiles get icons ----------
function statIcons(h, list) { let i = 0; return h.replace(/<div class="stat( [^"]*)?">/g, (m) => m + '<i class="st-ic">' + ic(list[i++ % list.length]).replace('<svg', '<svg width="24" height="24"') + '</i>'); }
const _pageTodayG = pageToday;
pageToday = function () { return statIcons(_pageTodayG(), ['hand', 'clock', 'cal', 'wait']); };
const _pageBoardG = pageBoard;
pageBoard = function () { return statIcons(_pageBoardG(), ['clock', 'hand', 'check', 'bolt', 'board']); };
PAGES.today = pageToday; PAGES.league = pageLeague; PAGES.overview = pageBoard;

// ---------- shell: Tech Source logo, page emblem ----------
const PAGE_IC = { today: 'today', plan: 'cal', tasks: 'tasks', told: 'told', routine: 'routine', league: 'trophy', cycle: 'cycle', overview: 'board', setup: 'setup' };
const _renderG = render;
render = function (opt) {
  _renderG(opt);
  const rail = document.querySelector('.rail');
  if (rail && !rail.querySelector('.ts-logo')) {
    const b = rail.querySelector('.brand');
    if (b) b.insertAdjacentHTML('beforebegin', '<div class="ts-logo"><img src="' + TS_LOGO_W + '" alt="Tech Source" width="150" style="max-width:150px;height:auto"></div>');
  }
  const top = document.getElementById('top');
  if (top && !top.querySelector('.pg-emb')) top.insertAdjacentHTML('afterbegin', '<span class="pg-emb e-' + S.view + '">' + ic(PAGE_IC[S.view] || 'check').replace('<svg', '<svg width="26" height="26"') + '</span><img class="ts-mark" src="' + TS_MARK_W + '" alt="" height="30" style="max-height:30px;width:auto">');
};

// ---------- sign in: brand hero next to the form ----------
const _loginHtmlG = loginHtml;
loginHtml = function () {
  return _loginHtmlG().replace('<div class="login">', '<div class="login"><div class="login-hero"><img class="ts-logo-big" src="' + TS_LOGO_W + '" alt="Tech Source" width="220" style="max-width:220px;height:auto"><div class="lh-bd">' + buddySvg(0.7, 'happy', { mint: true }) + '</div><h2>' + L('يوم الأكونت تحت السيطرة', 'The account day, under control') + '</h2><p>' + L('كل تاسك متسجلة، كل وقت محسوب، وكل حد عارف دوره.', 'Every task logged, every minute counted, everyone knows their part.') + '</p></div>');
};
if (S.ready && me()) render({ fresh: true }); else render({});
