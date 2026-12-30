// The slash commands from the app, a sample note, and the card scripts as the app runs them.
export const commands = [["canvas", "Draw or animate anything"], ["chart", "Plot numbers"], ["diagram", "Boxes and arrows for how it works"], ["mindmap", "Branch an idea out"], ["table", "Rows and columns"], ["checklist", "Things to tick off"], ["form", "Fields to fill in"], ["board", "Turn the note into a board"], ["timeline", "Events in order"], ["dashboard", "The numbers at a glance"], ["slides", "A short deck to flip through"], ["quiz", "Test me on it"], ["flashcards", "Cards to learn it by heart"], ["calculator", "Work it out with my own numbers"], ["timer", "A countdown or a pomodoro"], ["game", "Something small to play"], ["tracker", "Keep track day by day"], ["todo", "Pull out what's left to do"], ["plan", "Steps from here to done"], ["agenda", "An agenda for a meeting"], ["decide", "Weigh the options and pick one"], ["proscons", "For and against"], ["budget", "What it costs, added up"], ["trip", "A day-by-day itinerary"], ["week", "What I did this week and what's next"], ["draft", "Write a first version"], ["reply", "Answer a message"], ["continue", "Carry on writing"], ["rewrite", "Say it more clearly"], ["fix", "Correct spelling and grammar"], ["shorten", "Cut it down"], ["expand", "Add the missing detail"], ["tone", "Change how it sounds"], ["translate", "Into another language"], ["tidy", "Put a messy note in order"], ["title", "Give the note a name"], ["summary", "The short version"], ["explain", "Make it easy to understand"], ["ideas", "Ten ideas to start from"], ["questions", "What's still missing"], ["critique", "Find the weak spots"], ["research", "Look it up, with sources"], ["factcheck", "Check what it claims"], ["related", "Find my other notes about this"]];

export const note = "# Saaremaa by car\n\nFerry from Virtsu at **10:40**, so leave Tallinn by *half past eight*.\n\n## Before we go\n\n- [x] Book the cabin\n- [ ] Buy the ferry ticket\n- [ ] Fill the tank\n\n## On the way\n\n1. Kaali crater\n2. Kuressaare castle\n3. Panga cliff at sunset\n\n> Bring cash for the smoked fish stand.\n";

export const pace = (() => {
// Half marathon: drag the finish time, read the pace.
const KM = 21.0975, MIN = 85, MAX = 160;
const hm = m => Math.floor(m / 60) + ":" + String(Math.round(m) % 60).padStart(2, "0");
const ms = m => { const t = Math.round(m * 60); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
function render(s, z) {
  const W = z.width, H = z.height, small = W < 640, L = 24, R = W - 24;
  const ink = z.dark ? "#f5f5f7" : "#1d1d1f", dim = z.dark ? "#98989f" : "#6e6e76", rule = z.dark ? "#3a3a40" : "#dcdce2", blue = z.dark ? "#7ea6ff" : "#3b6fe0";
  const x = m => L + ((R - L) * (m - MIN)) / (MAX - MIN), px = x(s.m), pace = s.m / KM;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, -apple-system, Helvetica, sans-serif">`;
  o += `<text x="${L}" y="${small ? 62 : 84}" font-size="${small ? 50 : 76}" font-weight="600" letter-spacing="-2.5" fill="${ink}">${ms(pace)}<tspan font-size="${small ? 15 : 19}" font-weight="400" letter-spacing="0" fill="${dim}" dx="8">min per km</tspan></text>`;
  [5, 10, 15, 20].forEach((k, i) => {
    const cx = small ? L + ((R - L) / 4) * i : R - 340 + i * 88, cy = small ? 100 : 56;
    o += `<text x="${cx}" y="${cy}" font-size="13" fill="${dim}">${k} km</text><text x="${cx}" y="${cy + 24}" font-size="17" font-weight="600" fill="${ink}">${pace * k < 60 ? ms(pace * k) : hm(pace * k)}</text>`;
  });
  const y = H - 74;
  for (let m = MIN; m <= MAX; m++) {
    const big = m % 15 === 0, d = Math.abs(x(m) - px), lift = Math.max(0, 1 - d / 60);
    o += `<line x1="${x(m)}" x2="${x(m)}" y1="${y - (big ? 14 : 8) - lift * 16}" y2="${y}" stroke="${m <= s.m ? blue : rule}" stroke-width="2" stroke-linecap="round"/>`;
    if (big) o += `<text x="${x(m)}" y="${y + 24}" font-size="12" text-anchor="middle" fill="${dim}">${hm(m)}</text>`;
  }
  const tx = Math.min(R - 26, Math.max(L + 26, px));
  o += `<circle cx="${px}" cy="${y - 1}" r="${s.drag ? 12 : 10}" fill="${blue}"/><circle cx="${px}" cy="${y - 1}" r="4" fill="#fff"/>`;
  o += `<text x="${tx}" y="${y - 42}" font-size="17" font-weight="600" text-anchor="middle" fill="${blue}">${hm(s.m)}</text>`;
  o += `<text x="${L}" y="${H - 12}" font-size="13" fill="${dim}">Drag to change your finish time</text>`;
  return o + "</svg>";
}
function onEvent(s, e) {
  if (e.type === "key") return /Arrow(Left|Right)/.test(e.key) ? { ...s, m: Math.min(MAX, Math.max(MIN, s.m + (e.key === "ArrowRight" ? 1 : -1))) } : undefined;
  if (e.type === "leave") return { ...s, drag: false };
  const m = Math.round(Math.min(MAX, Math.max(MIN, MIN + ((e.x - 24) / (e.width - 48)) * (MAX - MIN))));
  if (e.type === "down") return { m, drag: true };
  if (e.type === "up") return { ...s, drag: false };
  return s.drag ? { m, drag: true } : undefined;
}
return { render, onEvent };
})();

export const tea = (() => {
// A tea timer: the water darkens as it steeps. Click the cup to start or pause.
const TOTAL = 240000;
const mix = (a, b, k) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",") + ")";
function render(s, z) {
  const W = z.width, H = z.height, k = Math.min(1, s.t / TOTAL), done = k >= 1;
  const ink = z.dark ? "#f5f5f7" : "#1d1d1f", dim = z.dark ? "#98989f" : "#6e6e76", china = z.dark ? "#f3f2ee" : "#ffffff";
  const left = Math.ceil((TOTAL - s.t) / 1000), clock = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
  const R = W < 460 ? H * 0.235 : Math.min(H * 0.35, W * 0.24), cx = W < 460 ? W / 2 : W * 0.7, cy = W < 460 ? H * 0.66 : H / 2;
  const tea = mix([226, 232, 222], [142, 58, 14], Math.pow(k, 0.7)), deep = mix([198, 210, 200], [92, 30, 6], Math.pow(k, 0.7));
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, -apple-system, Helvetica, sans-serif">`;
  o += `<defs><radialGradient id="tea" cx="0.42" cy="0.36" r="0.75"><stop offset="0" stop-color="${tea}"/><stop offset="1" stop-color="${deep}"/></radialGradient></defs>`;
  o += `<ellipse cx="${cx}" cy="${cy}" rx="${R * 1.36}" ry="${R * 1.36}" fill="${china}" opacity="${z.dark ? 0.1 : 1}"/><circle cx="${cx}" cy="${cy}" r="${R * 1.36}" fill="none" stroke="${dim}" stroke-opacity="0.35"/>`;
  o += `<rect x="${cx + R * 0.82}" y="${cy - R * 0.15}" width="${R * 0.52}" height="${R * 0.3}" rx="${R * 0.15}" fill="${china}" stroke="${dim}" stroke-opacity="0.35" transform="rotate(38 ${cx} ${cy})"/>`;
  o += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${china}" stroke="${dim}" stroke-opacity="0.35"/><circle cx="${cx}" cy="${cy}" r="${R * 0.88}" fill="url(#tea)"/>`;
  const wob = s.run ? s.t : 0;
  for (let i = 0; i < 3; i++) {
    const p = ((wob / 3600 + i / 3) % 1), rr = R * (0.12 + 0.72 * p);
    if (s.run && !done) o += `<circle cx="${cx}" cy="${cy}" r="${rr.toFixed(1)}" fill="none" stroke="#fff" stroke-opacity="${(0.28 * (1 - p)).toFixed(2)}" stroke-width="1.5"/>`;
  }
  const a = 0.35 + Math.sin(wob / 1400) * 0.05, bx = cx + Math.cos(-a) * R * 0.2, by = cy + Math.sin(-a) * R * 0.2;
  if (!done) o += `<path d="M${bx} ${by}L${cx + R * 1.12} ${cy - R * 0.62}" stroke="#fff" stroke-opacity="0.85" stroke-width="1.6"/><rect x="${bx - R * 0.17}" y="${by - R * 0.2}" width="${R * 0.34}" height="${R * 0.4}" rx="4" fill="${mix([245, 240, 228], [122, 62, 28], Math.pow(k, 0.5))}" transform="rotate(${-24 + Math.sin(wob / 1100) * 4} ${bx} ${by})"/><rect x="${cx + R * 1.06}" y="${cy - R * 0.76}" width="${R * 0.24}" height="${R * 0.24}" rx="2" fill="#3b6fe0"/>`;
  const tx = W < 460 ? 22 : W * 0.08, ty = W < 460 ? 58 : H / 2 + 14;
  o += `<text x="${tx}" y="${ty}" font-size="${W < 460 ? 44 : 68}" font-weight="600" letter-spacing="-2" fill="${ink}">${done ? "Ready" : clock}</text>`;
  o += `<text x="${tx + 2}" y="${ty + (W < 460 ? 22 : 30)}" font-size="14" fill="${dim}">${done ? "Click the cup to go again" : s.run ? "Click the cup to pause" : "Click the cup to start"}</text>`;
  return o + "</svg>";
}
function onFrame(s, f) { return s.run && s.t < TOTAL ? { ...s, t: Math.min(TOTAL, s.t + f.dt) } : undefined; }
function onEvent(s, e) {
  if (e.type === "up" || (e.type === "key" && (e.key === "Enter" || e.key === " "))) return s.t >= TOTAL ? { t: 0, run: true } : { ...s, run: !s.run };
}
return { render, onFrame, onEvent };
})();

export const game = (() => {
// Breakout. The paddle follows the pointer; it plays by itself until you join in.
const FW = 640, FH = 340, COLS = 10, ROWS = 4, BW = 58, BH = 18, GAP = 4.4, TOP = 46;
const PAINT = ["#ff5d5d", "#ffb020", "#36c98f", "#5b8cff"];
const start = you => ({ x: 320, y: 230, vx: 0.13, vy: -0.21, p: 320, on: "1".repeat(COLS * ROWS), n: 0, you, wait: 500, over: 0 });
function render(s, z) {
  const ink = z.dark ? "#f5f5f7" : "#1d1d1f", dim = z.dark ? "#98989f" : "#6e6e76";
  const big = z.width < 460;
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${z.width}" height="${z.height}" viewBox="0 0 ${FW} ${FH}" font-family="Inter, -apple-system, Helvetica, sans-serif">`;
  for (let i = 0; i < COLS * ROWS; i++) if (s.on[i] === "1") {
    const c = i % COLS, r = Math.floor(i / COLS);
    o += `<rect x="${(10 + c * (BW + GAP)).toFixed(1)}" y="${TOP + r * (BH + GAP)}" width="${BW}" height="${BH}" rx="5" fill="${PAINT[r]}"/>`;
  }
  o += `<text x="12" y="30" font-size="${big ? 24 : 15}" font-weight="600" fill="${ink}">${s.n}</text>`;
  o += `<text x="628" y="30" font-size="${big ? 23 : 14}" text-anchor="end" fill="${dim}">${s.over ? (s.n === COLS * ROWS ? "Cleared. Click to play again" : "Missed. Click to play again") : s.you ? "" : "Touch it to play"}</text>`;
  o += `<rect x="${(s.p - 48).toFixed(1)}" y="312" width="96" height="11" rx="5.5" fill="${ink}"/><circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="7.5" fill="${ink}"/>`;
  return o + "</svg>";
}
function onFrame(s, f) {
  if (s.over) return undefined;
  const dt = Math.min(34, f.dt);
  if (s.wait > 0) return { ...s, wait: s.wait - dt };
  let { x, y, vx, vy, p, on, n } = s, over = 0;
  x += vx * dt; y += vy * dt;
  if (!s.you) p += Math.max(-0.5 * dt, Math.min(0.5 * dt, x + Math.sin(n * 1.7) * 30 - p));
  if (x < 8 || x > FW - 8) { vx = x < 8 ? Math.abs(vx) : -Math.abs(vx); x = Math.min(FW - 8, Math.max(8, x)); }
  if (y < 8) { vy = Math.abs(vy); y = 8; }
  if (vy > 0 && y > 304 && y < 322 && Math.abs(x - p) < 56) {
    const v = Math.min(0.42, Math.hypot(vx, vy) * 1.015), a = Math.max(-1, Math.min(1, (x - p) / 52)) * 1.05;
    vx = v * Math.sin(a); vy = -v * Math.cos(a); y = 304;
  }
  const c = Math.floor((x - 10) / (BW + GAP)), r = Math.floor((y - TOP) / (BH + GAP)), i = r * COLS + c;
  if (r >= 0 && r < ROWS && c >= 0 && c < COLS && on[i] === "1") { on = on.slice(0, i) + "0" + on.slice(i + 1); n++; vy = -vy; if (n === COLS * ROWS) over = 1; }
  if (y > FH + 10) over = 1;
  if (over && !s.you) return start(false);
  return { ...s, x, y, vx, vy, p, on, n, over };
}
function onEvent(s, e) {
  if (e.type === "key") {
    if (s.over) return start(true);
    const k = e.key === "ArrowLeft" ? -44 : e.key === "ArrowRight" ? 44 : 0;
    return k ? { ...s, you: true, p: Math.min(FW - 48, Math.max(48, s.p + k)) } : undefined;
  }
  if (e.type === "up" && s.over) return start(true);
  if (e.type === "leave") return s.over ? undefined : { ...s, you: false };
  return { ...s, you: true, p: Math.min(FW - 48, Math.max(48, (e.x / e.width) * FW)) };
}
return { render, onFrame, onEvent };
})();
