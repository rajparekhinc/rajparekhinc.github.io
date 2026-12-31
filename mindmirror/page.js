import * as made from "./cards.js";
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// ---- The recording. One file holds the app twice: light on top, dark underneath. ----
const video = $("demo"), narrow = matchMedia("(max-width: 700px)");
function pick() {
  const v = narrow.matches ? "narrow" : "wide";
  video.poster = `demo-${v}.jpg?2`;
  video.src = `demo-${v}.mp4?2`;
  if (calm.matches) video.addEventListener("loadeddata", () => (video.currentTime = 9), { once: true });
  else video.play().catch(() => {});
}
narrow.addEventListener("change", pick);
pick();

// ---- The water under the window: the dark half of the same frame, upside down. ----
const drops = Array.from({ length: 12 }, () => [0, 0, -99]);
let nextDrop = 0;
const now = () => performance.now() / 1000;
const drop = (x, y) => { drops[nextDrop++ % drops.length] = [x, y, now()]; };

function water() {
  const cv = $("water"), gl = cv.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return;
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;
uniform vec2 size, win; uniform float t, live, radius; uniform sampler2D tex; uniform vec3 drops[12]; uniform vec4 lights;
float field(vec2 p){
  float h=0., deep=p.y/size.y;
  h+=live*(sin(p.y*.085-t*1.5+sin(p.x*.011+t*.4)*1.6)*.55+sin(p.y*.21+p.x*.017-t*2.3)*.22)*smoothstep(0.,.35,deep);
  for(int i=0;i<12;i++){
    float a=t-drops[i].z; if(a<0.||a>3.2) continue;
    vec2 d=p-drops[i].xy; d.y*=2.1; float r=length(d), f=a*230.;
    h+=sin((r-f)*.075)*exp(-pow((r-f)/52.,2.))*exp(-a*1.5)*2.4;
  }
  return h;
}
float box(vec2 q){ vec2 d=abs(q-win*.5)-win*.5+radius; return length(max(d,0.))+min(max(d.x,d.y),0.)-radius; }
vec3 look(vec2 q){
  if(q.x<0.||q.x>win.x||q.y<0.||q.y>win.y) return vec3(0.);
  vec3 c=texture2D(tex,vec2(q.x/win.x,.5+.5*q.y/win.y)).rgb;
  for(int i=0;i<3;i++){ float e=length(q-vec2(lights.x+float(i)*lights.z,lights.y))-lights.w;
    c=mix(c,i==0?vec3(1.,.37,.34):i==1?vec3(1.,.74,.18):vec3(.16,.78,.25),1.-smoothstep(-.6,.6,e)); }
  float e=box(q); c=mix(c,vec3(.34),smoothstep(-1.6,-.6,e)*.8);
  return c*(1.-smoothstep(-.6,.6,e));
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y*SCALE-gl_FragCoord.y)/SCALE;
  float deep=p.y/size.y, h=field(p);
  vec2 g=vec2(field(p+vec2(1.5,0.))-h,field(p+vec2(0.,1.5))-h);
  vec2 q=vec2(p.x-(size.x-win.x)*.5,win.y-p.y)+vec2(g.x*26.,-g.y*30.)*(.35+deep*1.5);
  float b=deep*deep*5.;
  vec3 c=look(q)*.4+(look(q+vec2(b*.4,b))+look(q-vec2(b*.4,b)))*.2+(look(q+vec2(-b*.7,b*2.))+look(q+vec2(b*.7,-b*2.)))*.1;
  c*=mix(.92,0.,smoothstep(0.,.96,deep));
  c+=vec3(.55,.68,1.)*max(0.,g.y+g.x*.4)*.5*(1.-deep);
  gl_FragColor=vec4(c,1.);
}`;
  const dpr = Math.min(devicePixelRatio || 1, 1.75), prog = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS.replaceAll("SCALE", dpr.toFixed(4))]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return console.warn(gl.getShaderInfoLog(s));
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20]));
  const u = n => gl.getUniformLocation(prog, n), U = { size: u("size"), win: u("win"), t: u("t"), live: u("live"), radius: u("radius"), drops: u("drops"), lights: u("lights") };

  let W = 0, H = 0, seen = true, last = -1, lastTyped = -1;
  function fit() {
    const r = cv.getBoundingClientRect(), w = $("window").getBoundingClientRect(), lamp = $("window").querySelectorAll(".lights i");
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.size, W, H); gl.uniform2f(U.win, w.width, w.height); gl.uniform1f(U.radius, 12);
    const a = lamp[0].getBoundingClientRect(), b = lamp[1].getBoundingClientRect();
    gl.uniform4f(U.lights, a.left - w.left + a.width / 2, a.top - w.top + a.height / 2, b.left - a.left, a.width / 2);
  }
  new ResizeObserver(fit).observe(cv);
  fit();
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) requestAnimationFrame(frame); }).observe(cv);
  function frame() {
    if (!seen) return;
    if (video.readyState >= 2 && video.currentTime !== last) {
      last = video.currentTime;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      // Each key typed in the recording lands in the water under it.
      const key = Math.floor((last - 0.8) / 0.05);
      if (!calm.matches && key !== lastTyped && key >= 0 && key < 37 && key % 3 === 0) {
        const w = $("window").offsetWidth, side = (W - w) / 2, k = narrow.matches ? [0.062, 0.0153] : [0.18, 0.0083];
        drop(side + w * (k[0] + key * k[1]), 4);
      }
      lastTyped = key;
    }
    gl.uniform1f(U.t, now()); gl.uniform1f(U.live, calm.matches ? 0 : 1);
    gl.uniform3fv(U.drops, drops.flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!calm.matches || video.readyState < 2 || video.seeking) requestAnimationFrame(frame);
  }
  if (calm.matches) video.addEventListener("seeked", () => requestAnimationFrame(frame));
  let from = [0, 0];
  cv.addEventListener("pointermove", e => {
    if (calm.matches || Math.hypot(e.offsetX - from[0], e.offsetY - from[1]) < 46) return;
    from = [e.offsetX, e.offsetY]; drop(...from);
  });
  cv.addEventListener("pointerdown", e => calm.matches || drop(e.offsetX, e.offsetY));
}
water();
new IntersectionObserver(e => { if (!calm.matches) e[0].isIntersecting ? video.play().catch(() => {}) : video.pause(); }, { rootMargin: "300px" }).observe($("window"));

// ---- Type anywhere at the top and the headline is yours. ----
const line = $("line"), said = line.textContent;
let typed = "";
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || scrollY > innerHeight * 0.6) return;
  if (/^(INPUT|BUTTON|A)$/.test(document.activeElement?.tagName) || document.activeElement?.classList.contains("card")) return;
  if (e.key === "Backspace" && typed) typed = typed.slice(0, -1);
  else if (e.key === "Escape" && typed) typed = "";
  else if (e.key.length === 1 && (typed || e.key !== " ") && typed.length < 80) typed += e.key;
  else return;
  e.preventDefault();
  line.textContent = typed || said;
  if (!calm.matches) drop(innerWidth * (0.3 + Math.random() * 0.4), 4);
});

// ---- The cards: the same scripts the app runs, given the same calls. ----
const first = { pace: { m: 120, drag: false }, tea: { t: 0, run: false }, game: { x: 320, y: 230, vx: 0.13, vy: -0.21, p: 320, on: "1".repeat(40), n: 0, you: false, wait: 500, over: 0 } };
for (const el of document.querySelectorAll(".card")) {
  const name = el.dataset.card, script = made[name];
  let state = first[name], seen = false, running = false, before = 0;
  if (+el.dataset.h) el.style.height = el.dataset.h + "px";
  const size = () => ({ width: el.clientWidth, height: el.clientHeight, dark: true });
  const draw = () => { el.innerHTML = script.render(state, size()); };
  function tick(at) {
    const dt = Math.min(50, at - before); before = at;
    const next = seen && script.onFrame?.(state, { dt, t: at, ...size() });
    if (!next) return void (running = false);
    state = next; draw(); requestAnimationFrame(tick);
  }
  const wake = () => { if (script.onFrame && !running && seen && !(calm.matches && name === "game" && !state.you)) { running = true; before = performance.now(); requestAnimationFrame(tick); } };
  const tell = e => { const next = script.onEvent(state, { ...size(), ...e }); if (next !== undefined) { state = next; draw(); } wake(); };
  const at = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  el.addEventListener("pointerdown", e => { if (name === "pace") el.setPointerCapture(e.pointerId); tell({ type: "down", button: 0, ...at(e) }); });
  el.addEventListener("pointermove", e => tell({ type: "move", ...at(e) }));
  el.addEventListener("pointerup", e => tell({ type: "up", button: 0, ...at(e) }));
  for (const t of ["pointerleave", "pointercancel"]) el.addEventListener(t, () => tell({ type: "leave" }));
  el.addEventListener("keydown", e => { if (/^(Arrow(Left|Right)|Enter| )$/.test(e.key)) { e.preventDefault(); tell({ type: "key", key: e.key }); } });
  new ResizeObserver(draw).observe(el);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }).observe(el);
}

// ---- The slash commands: a line gets typed, the menu narrows, the answer lands under it. ----
const words = $("typed"), slash = $("slash"), menu = $("menu"), answer = $("made"), picks = $("picks");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const press = (text, go) => { const b = el("button", "", text); b.type = "button"; b.addEventListener("click", () => { mine = true; go(b); }); return b; };
const head = (title, sub) => { const h = [el("h3", "", title)]; if (sub) h.push(el("p", "", sub)); return h; };
let mine = false; // someone is using the card, so it stays

const examples = [
  { name: "chart", line: "Dinner 84, taxi 12, tickets 96", make() {
    const bars = el("div", "bars");
    [["Tickets", 96], ["Dinner", 84], ["Taxi", 12]].forEach(([n, v], i) => {
      const row = el("div"), bar = el("i");
      bar.style.setProperty("--v", v / .96); bar.style.setProperty("--d", i * .09 + "s");
      row.append(n, bar, el("span", "", "€" + v)); bars.append(row);
    });
    return [...head("What the night cost", "€192 in all"), bars];
  } },
  { name: "trip", line: "Kyoto for three days in April", make() {
    const plan = [
      [["07:00", "Fushimi Inari", "Go early, before the crowds"], ["11:30", "Nishiki Market", "Lunch, one stall at a time"], ["17:00", "Gion", "Walk it as the lanterns come on"]],
      [["08:00", "Arashiyama bamboo grove", "Quiet if you’re there by eight"], ["10:00", "Tenryū-ji", "The garden is next to the grove"], ["15:00", "Kinkaku-ji", "The gold one"]],
      [["09:00", "Ginkaku-ji", "Start of the Philosopher’s Path"], ["10:30", "Philosopher’s Path", "Cherry trees along the canal"], ["12:30", "Nanzen-ji", "Climb the gate for the view"]],
    ];
    const tabs = el("div", "days"), list = el("div", "time");
    const day = n => {
      [...tabs.children].forEach((b, i) => b.classList.toggle("on", i === n));
      list.replaceChildren(...plan[n].map(([at, place, why], i) => {
        const row = el("div"); row.style.setProperty("--d", i * .08 + "s");
        const text = el("p"); text.style.margin = 0; text.append(el("b", "", place), el("em", "", why));
        row.append(el("span", "", at), text); return row;
      }));
    };
    plan.forEach((_, n) => tabs.append(press("Day " + (n + 1), () => day(n))));
    day(0);
    return [...head("Three days in Kyoto"), tabs, list];
  } },
  { name: "quiz", line: "The moons of Jupiter", make() {
    const box = el("div", "choices"), reply = el("p", "reply");
    for (const moon of ["Io", "Europa", "Ganymede", "Callisto"]) box.append(press(moon, b => {
      const right = moon === "Ganymede";
      for (const o of box.children) o.className = "";
      b.className = right ? "right" : "wrong";
      reply.textContent = right ? "Yes. Ganymede is 5,268 km across, and Mercury is 4,879." : "Not that one. Have another go.";
    }));
    return [...head("Which moon is bigger than the planet Mercury?", "Question 1 of 5"), box, reply];
  } },
  { name: "checklist", line: "Camping on Saturday", make() {
    const list = el("div", "ticks");
    ["Tent and pegs", "Sleeping bag", "Mat", "Head torch", "Stove and gas", "Lighter", "Water, 4 litres", "Rain jacket"].forEach((x, i) => {
      const b = press(x, b => b.setAttribute("aria-pressed", b.classList.toggle("on"))); b.style.setProperty("--d", i * .04 + "s"); list.append(b);
    });
    return [...head("Camping, one night"), list];
  } },
];

let turn = 0, seen = false;
const wait = ms => new Promise(r => setTimeout(r, ms));
function narrowTo(q) {
  const hits = made.commands.filter(c => c[0].startsWith(q)).slice(0, 6);
  menu.replaceChildren(...hits.map(([name, title], i) => {
    const row = el("div", q.length > 1 && !i ? "on" : ""); row.append(el("b", "", "/" + name), title); return row;
  }));
}
async function play(n, quick) {
  const me = ++turn, x = examples[n], gone = () => me !== turn;
  mine = false;
  [...picks.children].forEach((b, i) => { b.classList.toggle("on", i === n); b.setAttribute("aria-pressed", i === n); });
  answer.classList.remove("open"); menu.classList.remove("open"); words.textContent = slash.textContent = "";
  if (!quick) {
    await wait(350);
    for (const ch of x.line + " ") { if (gone()) return; words.textContent += ch; await wait(26 + Math.random() * 34); }
    await wait(260); if (gone()) return;
    slash.textContent = "/"; narrowTo(""); menu.classList.add("open"); await wait(620);
    for (const ch of x.name) {
      if (gone()) return;
      slash.textContent += ch; narrowTo(slash.textContent.slice(1)); await wait(130);
    }
    await wait(520); if (gone()) return;
    menu.classList.remove("open"); await wait(180); if (gone()) return;
  }
  words.textContent = x.line + " "; slash.textContent = "/" + x.name;
  answer.replaceChildren(...x.make()); answer.classList.add("open");
  if (quick) return;
  await wait(6500);
  while (!gone() && (mine || !seen || answer.matches(":hover"))) await wait(1000);
  if (!gone()) play((n + 1) % examples.length);
}
examples.forEach((x, n) => { const b = el("button", "", "/" + x.name); b.type = "button"; b.addEventListener("click", () => play(n, calm.matches)); picks.append(b); });
if (calm.matches) play(0, true);
new IntersectionObserver(([e]) => {
  seen = e.isIntersecting;
  if (seen && !turn) play(0);
}, { threshold: .35 }).observe($("stage"));

// ---- The agents slide by. Hover holds them, and a drag moves them. ----
{
  const belt = $("belt"), row = belt.firstElementChild;
  if (!calm.matches) {
    for (const li of [...row.children]) { const twin = li.cloneNode(true); twin.setAttribute("aria-hidden", "true"); row.append(twin); }
    const long = 72000, slide = row.animate([{ transform: "none" }, { transform: "translateX(-50%)" }], { duration: long, iterations: Infinity });
    let from = null;
    const shift = dx => { slide.currentTime = (((slide.currentTime - dx / (row.offsetWidth / 2) * long) % long) + long) % long; };
    belt.addEventListener("pointerenter", e => e.pointerType === "mouse" && slide.pause());
    belt.addEventListener("pointerleave", () => from === null && slide.play());
    belt.addEventListener("pointerdown", e => { from = e.clientX; belt.setPointerCapture(e.pointerId); slide.pause(); });
    belt.addEventListener("pointermove", e => { if (from !== null) { shift(e.clientX - from); from = e.clientX; } });
    for (const t of ["pointerup", "pointercancel"]) belt.addEventListener(t, e => { from = null; if (e.pointerType !== "mouse" || !belt.matches(":hover")) slide.play(); });
    belt.addEventListener("wheel", e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); shift(-e.deltaX); } }, { passive: false });
  }
}

$("raw").textContent = made.note;

// ---- Counting visits. Nothing loads from Google and no cookie is set until someone says yes. ----
const GA = "G-6NWLTHKP8R";
if (GA) {
  const ask = $("count"), again = $("recount");
  const saved = () => { try { return localStorage.getItem("count"); } catch { return null; } };
  const save = v => { try { localStorage.setItem("count", v); } catch {} };
  const gtag = function () { (window.dataLayer = window.dataLayer || []).push(arguments); };
  let on = false;
  const start = () => {
    window["ga-disable-" + GA] = false;
    if (on) return;
    on = true;
    gtag("js", new Date());
    gtag("config", GA, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA;
    document.head.append(s);
  };
  const stop = () => {
    window["ga-disable-" + GA] = true;
    const parts = location.hostname.split(".");
    for (const c of document.cookie.split("; ")) {
      const name = c.split("=")[0];
      if (!/^_ga/.test(name)) continue;
      for (let i = 0; i < parts.length; i++) document.cookie = `${name}=; Max-Age=0; path=/; domain=${parts.slice(i).join(".")}`;
      document.cookie = `${name}=; Max-Age=0; path=/`;
    }
  };
  const choose = yes => { save(yes ? "yes" : "no"); ask.hidden = true; yes ? start() : stop(); };
  $("count-yes").onclick = () => choose(true);
  $("count-no").onclick = () => choose(false);
  again.hidden = false;
  again.onclick = () => { ask.hidden = false; $("count-yes").focus(); };
  if (saved() === "yes") start(); else if (saved() !== "no") ask.hidden = false;
  for (const a of document.querySelectorAll('a[href$=".dmg"]'))
    a.addEventListener("click", () => { if (saved() === "yes") gtag("event", "download_click", { file_name: "mindmirror.dmg" }); });
}
