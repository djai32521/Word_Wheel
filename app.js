/* 워드 휠 — Google AI Studio(Gemini API)가 레벨을 만들어 주는 원형 글자판 십자말 단어 게임
 * 서버 없이 브라우저에서 Gemini REST API를 직접 호출합니다(키가 없으면 내장 레벨 12개로 플레이). */
(() => {
const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const DEFAULT_MODEL = "gemini-4-neon";
const Q = new URLSearchParams(location.search);
const DEMO = Q.has("demo");
const LS = (k, v) => (v === undefined ? localStorage.getItem("wordwheel." + k) : localStorage.setItem("wordwheel." + k, v));
const J = (k, d) => { try { return JSON.parse(LS(k)) ?? d; } catch { return d; } };
const state = {
  lang: Q.get("lang") || LS("lang") || "ko",
  key: LS("key") || "",
  model: LS("model") || DEFAULT_MODEL,
  sound: LS("sound") !== "off",
  coins: +(LS("coins") ?? 60),
};
const t = (k, v = {}) => String(I18N[state.lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2600); }
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const W = window.WW;
const minLen = () => (state.lang === "ko" ? 2 : 3);
const norm = (w) => (state.lang === "en" ? String(w).toUpperCase().replace(/[^A-Z]/g, "") : String(w).replace(/[^가-힣]/g, ""));

/* ---------- Gemini ---------- */
async function gemini(text, schema, temperature = 0.9) {
  if (!state.key) throw new Error(t("needKey"));
  const body = { contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": state.key }, body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const out = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(out) : out;
}
const LEVEL_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING", description: "레벨 제목(짧게)" },
    letters: { type: "ARRAY", minItems: 5, maxItems: 7, items: { type: "STRING", description: "글자판의 글자 하나(한국어는 음절 하나, 영어는 알파벳 하나)" } },
    words: { type: "ARRAY", minItems: 6, maxItems: 10, items: { type: "OBJECT", properties: { word: { type: "STRING" }, clue: { type: "STRING", description: "십자말 단서(정답 단어를 쓰지 말 것)" } }, required: ["word", "clue"] } },
    bonus: { type: "ARRAY", items: { type: "STRING", description: "글자판으로 만들 수 있는 다른 실제 단어" } },
  },
  required: ["title", "letters", "words", "bonus"],
};
const JUDGE_SCHEMA = { type: "OBJECT", properties: { valid: { type: "BOOLEAN" }, meaning: { type: "STRING", description: "짧은 뜻(10단어 이내)" } }, required: ["valid", "meaning"] };
const COACH_SCHEMA = {
  type: "OBJECT",
  properties: {
    story: { type: "STRING", description: "레벨 단어들을 엮은 짧은 이야기·칭찬 1~2문장" },
    words: { type: "ARRAY", maxItems: 3, items: { type: "OBJECT", properties: { word: { type: "STRING" }, note: { type: "STRING", description: "뜻·어원·재미있는 사실 한 문장" } }, required: ["word", "note"] } },
    tip: { type: "STRING", description: "다음 레벨 팁 한 문장" },
  },
  required: ["story", "words", "tip"],
};

/* ---------- 사운드(WebAudio 합성) ---------- */
let AC = null;
function beep(notes, type = "triangle", vol = 0.14) {
  if (!state.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    let t0 = AC.currentTime;
    for (const [f, d] of notes) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.02); t0 += d * 0.75;
    }
  } catch { /* 오디오 미지원 */ }
}
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047];
const sfx = {
  pick: (n) => beep([[SCALE[Math.min(7, n)], 0.07]], "sine", 0.1),
  ok: () => beep([[659, 0.09], [784, 0.09], [1047, 0.16]]), bonus: () => beep([[880, 0.08], [1175, 0.14]], "sine"),
  bad: () => beep([[200, 0.15]], "sawtooth", 0.05), win: () => beep([[523, 0.12], [659, 0.12], [784, 0.12], [1046, 0.12], [1318, 0.3]], "triangle", 0.16),
  shuffle: () => beep([[400, 0.05], [500, 0.05], [600, 0.05]], "square", 0.04),
};

/* ---------- 레벨 ---------- */
const custom = () => J("custom_" + state.lang, []);
const levels = () => [...(state.lang === "ko" ? W.KO : W.EN), ...custom()];
let progress = J("progress", {});
const saveProg = () => LS("progress", JSON.stringify(progress));
const G = { lv: null, idx: 0, placed: [], cells: new Map(), order: [], sel: [], found: new Set(), bonusFound: new Set(), revealed: new Set(), hints: 0, t0: 0, elapsed: 0, won: false, pointer: null, gesture: 0 };
const ck = (x, y) => x + "," + y;

function load(i) {
  const list = levels(); G.idx = ((i % list.length) + list.length) % list.length;
  const lv = list[G.idx]; G.lv = lv;
  const lay = W.layout(lv.words.map((w) => w[0]));
  const clue = Object.fromEntries(lv.words);
  G.placed = lay.placed.sort((a, b) => a.y - b.y || a.x - b.x).map((p, k) => ({ ...p, no: k + 1, clue: clue[p.word] }));
  G.W = lay.W; G.H = lay.H;
  G.bonus = new Set([...(lv.bonus || []), ...(lay.skipped || [])].map(norm).filter((w) => W.fits(w, lv.letters)));
  G.cells = new Map();
  G.placed.forEach((p) => p.a.forEach((ch, k) => { const x = p.x + (p.dir === "h" ? k : 0), y = p.y + (p.dir === "v" ? k : 0); const c = G.cells.get(ck(x, y)) || { ch, x, y, words: [] }; c.words.push(p.word); G.cells.set(ck(x, y), c); }));
  const pr = progress[lv.id] || {};
  G.found = new Set(pr.found || []); G.bonusFound = new Set(pr.bonus || []); G.revealed = new Set(pr.rev || []); G.hints = pr.hints || 0;
  G.elapsed = pr.elapsed || 0; G.t0 = 0; G.won = false; G.sel = [];
  G.order = lv.letters.map((_, k) => k);
  LS("lv_" + state.lang, G.idx);
  renderGrid(); renderClues(); renderWheel(); renderTop(); setPreview("");
}
function persist() {
  progress[G.lv.id] = { found: [...G.found], bonus: [...G.bonusFound], rev: [...G.revealed], hints: G.hints, elapsed: Math.round(curTime()), done: G.won || progress[G.lv.id]?.done };
  saveProg(); LS("coins", state.coins);
}
const curTime = () => (G.t0 ? G.elapsed + (performance.now() - G.t0) / 1000 : G.elapsed);
function startClock() { if (!G.t0 && !G.won) G.t0 = performance.now(); }

/* ---------- 그리기 ---------- */
function cellSize() {
  const wrap = $("#gridWrap"), w = wrap.clientWidth - 20, h = wrap.clientHeight - 20;
  return Math.max(26, Math.min(74, Math.floor(Math.min((w - (G.W - 1) * 5) / G.W, (h - (G.H - 1) * 5) / G.H))));
}
function renderGrid() {
  const g = $("#grid"), s = cellSize();
  g.style.gridTemplateColumns = `repeat(${G.W}, ${s}px)`; g.style.gridTemplateRows = `repeat(${G.H}, ${s}px)`;
  g.innerHTML = "";
  const starts = new Map(G.placed.map((p) => [ck(p.x, p.y), p.no]));
  for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) {
    const c = G.cells.get(ck(x, y)), el = document.createElement("div");
    el.className = "cell" + (c ? " on" : "");
    el.style.fontSize = Math.round(s * 0.52) + "px";
    if (c) {
      el.dataset.k = ck(x, y);
      const show = c.words.some((w) => G.found.has(w)) || G.revealed.has(ck(x, y));
      if (show) el.classList.add("show");
      if (G.revealed.has(ck(x, y)) && !c.words.some((w) => G.found.has(w))) el.classList.add("hintch");
      el.innerHTML = `${starts.has(ck(x, y)) ? `<span class="no">${starts.get(ck(x, y))}</span>` : ""}<span class="ch">${esc(c.ch)}</span>`;
    }
    g.appendChild(el);
  }
}
function renderClues() {
  $("#clueList").innerHTML = G.placed.map((p) => {
    const done = G.found.has(p.word);
    return `<li value="${p.no}" class="${done ? "done" : ""}">${done ? `<b>${esc(p.word)}</b> · ` : ""}${esc(p.clue || "")}<span class="len">(${"○".repeat(p.a.length)}) ${p.dir === "h" ? "→" : "↓"}</span></li>`;
  }).join("");
  $("#bonusInfo").textContent = G.bonusFound.size ? t("bonusInfo", { n: G.bonusFound.size }) : "";
}
function renderTop() {
  $("#lvNo").textContent = G.lv.ai ? t("aiLevel", { theme: G.lv.theme || "" }) : t("level", { n: G.idx + 1 }).toUpperCase();
  $("#lvTitle").textContent = G.lv.title;
  $("#foundCnt").textContent = `${G.placed.filter((p) => G.found.has(p.word)).length}/${G.placed.length}`;
  $("#coins").textContent = state.coins;
}
let R = 120;
function renderWheel() {
  const box = $("#wheelBox"), wh = $("#wheel"), size = box.clientWidth, n = G.order.length;
  R = size * (n > 6 ? 0.36 : 0.34);
  wh.innerHTML = "";
  G.order.forEach((li, k) => {
    const a = -Math.PI / 2 + (k / n) * Math.PI * 2, el = document.createElement("div");
    el.className = "let" + (G.sel.includes(li) ? " sel" : ""); el.dataset.i = li;
    el.style.left = size / 2 + Math.cos(a) * R + "px"; el.style.top = size / 2 + Math.sin(a) * R + "px";
    el.innerHTML = `${esc(G.lv.letters[li])}<span class="k">${k + 1}</span>`;
    wh.appendChild(el);
  });
  drawWire();
}
function letterCenter(li) { const el = $(`#wheel .let[data-i="${li}"]`); return el ? { x: parseFloat(el.style.left), y: parseFloat(el.style.top) } : { x: 0, y: 0 }; }
function drawWire() {
  const pts = G.sel.map(letterCenter);
  if (G.pointer && G.dragging && pts.length) pts.push(G.pointer);
  $("#wire").innerHTML = pts.length > 1 ? `<polyline points="${pts.map((p) => p.x + "," + p.y).join(" ")}" fill="none" stroke="#ffb347" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>` : "";
  document.querySelectorAll("#wheel .let").forEach((el) => el.classList.toggle("sel", G.sel.includes(+el.dataset.i)));
  setPreview(G.sel.map((i) => G.lv.letters[i]).join(""));
}
function setPreview(text, cls = "") { const p = $("#preview"); p.textContent = text || "\u00a0"; p.className = "preview" + (text ? "" : " empty") + (cls ? " " + cls : ""); }

/* ---------- 입력: 스와이프 / 탭 / 키보드 ---------- */
const box = $("#wheelBox");
function letterAt(e) {
  const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = null, bd = 1e9;
  document.querySelectorAll("#wheel .let").forEach((el) => { const d = Math.hypot(parseFloat(el.style.left) - x, parseFloat(el.style.top) - y); if (d < bd) { bd = d; best = +el.dataset.i; } });
  return { li: bd < (box.clientWidth > 300 ? 40 : 33) ? best : null, x, y };
}
function addLetter(li) {
  if (li == null) return;
  if (G.sel.length > 1 && G.sel[G.sel.length - 2] === li) { G.sel.pop(); drawWire(); return; }
  if (G.sel.includes(li)) return;
  G.sel.push(li); sfx.pick(G.sel.length - 1); startClock(); drawWire();
}
box.addEventListener("pointerdown", (e) => {
  if (G.won || e.target.closest(".hub")) return;
  const { li, x, y } = letterAt(e); if (li == null) return;
  e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ }
  G.dragging = true; G.gesture = G.sel.length; G.pointer = { x, y };
  addLetter(li);
});
box.addEventListener("pointermove", (e) => {
  if (!G.dragging) return;
  const { li, x, y } = letterAt(e); G.pointer = { x, y };
  if (li != null) addLetter(li); else drawWire();
});
const up = () => {
  if (!G.dragging) return;
  G.dragging = false; G.pointer = null;
  if (G.sel.length - G.gesture >= 2 || (G.gesture === 0 && G.sel.length >= 2)) submit(); else drawWire();
};
box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
window.addEventListener("keydown", (e) => {
  if ($("#keyDlg").open || e.target.matches?.("input,select") || !$("#winScr").hidden) return;
  if (e.key === "Enter") { e.preventDefault(); submit(); return; }
  if (e.key === "Backspace") { e.preventDefault(); G.sel.pop(); drawWire(); return; }
  if (e.key === " ") { e.preventDefault(); shuffle(); return; }
  if (/^[1-9]$/.test(e.key)) { const li = G.order[+e.key - 1]; if (li != null && !G.sel.includes(li)) { G.sel.push(li); sfx.pick(G.sel.length - 1); startClock(); drawWire(); } return; }
  if (state.lang === "en" && /^[a-z]$/i.test(e.key)) {
    const L = e.key.toUpperCase(), li = G.order.find((i) => G.lv.letters[i] === L && !G.sel.includes(i));
    if (li != null) { G.sel.push(li); sfx.pick(G.sel.length - 1); startClock(); drawWire(); }
  }
});
function shuffle() {
  for (let i = G.order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [G.order[i], G.order[j]] = [G.order[j], G.order[i]]; }
  sfx.shuffle(); renderWheel();
}

/* ---------- 판정 ---------- */
const judged = J("judged", {});
function flashWord(p) {
  p.a.forEach((_, k) => {
    const x = p.x + (p.dir === "h" ? k : 0), y = p.y + (p.dir === "v" ? k : 0);
    const el = $(`.cell[data-k="${ck(x, y)}"]`); if (!el) return;
    setTimeout(() => { el.classList.add("show", "flash"); el.classList.remove("hintch"); setTimeout(() => el.classList.remove("flash"), 700); }, k * 90);
  });
}
async function submit() {
  const word = G.sel.map((i) => G.lv.letters[i]).join("");
  G.sel = []; drawWire();
  if (!word) return;
  if (W.chars(word).length < minLen()) { setPreview(word, "bad"); toast(t("tooShort")); sfx.bad(); return; }
  const p = G.placed.find((q) => q.word === word);
  if (p && !G.found.has(word)) {
    G.found.add(word); state.coins += 10; setPreview(word, "ok"); sfx.ok(); toast(t("gotWord")); flashWord(p);
    renderClues(); renderTop(); persist(); checkWin(); return;
  }
  if (p || G.bonusFound.has(word)) { setPreview(word, "dup"); toast(t("already")); return; }
  if (G.bonus.has(word) || judged[state.lang + ":" + word]?.valid) { gotBonus(word); return; }
  if (judged[state.lang + ":" + word] || DEMO || !state.key) { setPreview(word, "bad"); toast(t("notWord")); sfx.bad(); return; }
  setPreview(word, ""); toast(t("judging"));
  try {
    const r = await gemini(`당신은 단어 게임 심판입니다. "${word}"가 ${t("lang")}의 실제 단어(표준 사전에 있는 명사·동사·형용사 등, 고유명사·약어 제외)인지 판정하세요. meaning은 ${t("lang")}로 짧게.`, JUDGE_SCHEMA, 0.1);
    judged[state.lang + ":" + word] = { valid: !!r.valid, meaning: r.meaning }; LS("judged", JSON.stringify(judged));
    if (r.valid) { gotBonus(word, r.meaning); } else { setPreview(word, "bad"); toast(t("judgedNo", { w: word })); sfx.bad(); }
  } catch (e) { toast(t("fail") + ": " + e.message); setPreview(""); }
}
function gotBonus(word, meaning) {
  G.bonusFound.add(word); state.coins += 5; setPreview(word, "bonus"); sfx.bonus();
  toast(meaning ? t("judgedOk", { w: word, m: meaning }) : t("gotBonus"));
  renderClues(); renderTop(); persist();
}
function hint() {
  if (G.won) return;
  if (state.coins < 20) { toast(t("noCoins")); sfx.bad(); return; }
  const cand = [];
  G.placed.filter((p) => !G.found.has(p.word)).forEach((p) => p.a.forEach((_, k) => { const x = p.x + (p.dir === "h" ? k : 0), y = p.y + (p.dir === "v" ? k : 0), c = G.cells.get(ck(x, y)); if (!G.revealed.has(ck(x, y)) && !c.words.some((w) => G.found.has(w))) cand.push(ck(x, y)); }));
  if (!cand.length) return;
  const k = cand[Math.floor(Math.random() * cand.length)];
  G.revealed.add(k); state.coins -= 20; G.hints++; startClock();
  const el = $(`.cell[data-k="${k}"]`); if (el) { el.classList.add("show", "hintch", "flash"); setTimeout(() => el.classList.remove("flash"), 700); }
  // 힌트로 모든 칸이 열린 단어는 찾은 것으로 처리
  G.placed.forEach((p) => { if (!G.found.has(p.word) && p.a.every((_, q) => { const x = p.x + (p.dir === "h" ? q : 0), y = p.y + (p.dir === "v" ? q : 0); return G.revealed.has(ck(x, y)) || G.cells.get(ck(x, y)).words.some((w) => G.found.has(w)); })) G.found.add(p.word); });
  sfx.bonus(); toast(t("hintUsed")); renderClues(); renderTop(); persist(); checkWin();
}
function checkWin() {
  if (G.won || !G.placed.every((p) => G.found.has(p.word))) return;
  G.won = true; G.elapsed = curTime(); G.t0 = 0; persist();
  setTimeout(() => { sfx.win(); showWin(); }, 900);
}
const stars = () => (G.hints === 0 ? 3 : G.hints <= 2 ? 2 : 1);
function showWin() {
  $("#winTitle").textContent = G.lv.title;
  $("#stars").textContent = "★".repeat(stars()) + "☆".repeat(3 - stars());
  $("#winKpis").innerHTML = `<div>${t("kWords")} <b>${G.placed.length}</b></div><div>${t("kBonus")} <b>${G.bonusFound.size}</b></div><div>${t("kHints")} <b>${G.hints}</b></div><div>${t("kTime")} <b>${fmt(G.elapsed)}</b></div>`;
  $("#coachOut").className = "muted"; $("#coachOut").textContent = t("coachEmpty");
  $("#winScr").hidden = false;
}
async function coach() {
  const out = $("#coachOut"), btn = $("#coachBtn"), words = G.placed.map((p) => p.word);
  let r;
  if (DEMO || !state.key) {
    if (!DEMO) { toast(t("needKey")); return; }
    const longest = words.slice().sort((a, b) => W.chars(b).length - W.chars(a).length)[0];
    r = { text: t("demoCoach", { title: G.lv.title, n: words.length, longest }) };
  } else {
    btn.disabled = true; out.textContent = t("coachThinking");
    try {
      r = await gemini(`당신은 다정한 단어 게임 코치입니다. 플레이어가 레벨 "${G.lv.title}"을 클리어했습니다.
단어: ${words.join(", ")} / 찾은 숨은 단어: ${[...G.bonusFound].join(", ") || "없음"} / 힌트 ${G.hints}회 / ${Math.round(G.elapsed)}초
- story: 단어들을 엮은 짧은 칭찬·이야기, words: 흥미로운 단어 최대 3개의 뜻·어원·재미있는 사실, tip: 다음 레벨 팁
- 모든 텍스트는 ${t("lang")}로`, COACH_SCHEMA, 0.9);
    } catch (e) { out.textContent = t("fail") + ": " + e.message; btn.disabled = false; return; }
    btn.disabled = false;
  }
  out.className = "";
  out.innerHTML = r.text ? esc(r.text) : `<div>${esc(r.story)}</div>${(r.words || []).map((w) => `<div style="margin-top:6px"><span class="w">${esc(w.word)}</span> — ${esc(w.note)}</div>`).join("")}<div class="muted" style="margin-top:8px">💡 ${esc(r.tip)}</div>`;
}

/* ---------- AI 레벨 생성 ---------- */
async function generate() {
  const theme = $("#themeIn").value.trim() || (state.lang === "ko" ? "겨울 방학" : "winter holiday");
  const btn = $("#genBtn"), msg = $("#genMsg");
  btn.disabled = true; btn.innerHTML = `<span class="spin"></span>`; msg.textContent = t("generating");
  let lv = null;
  try {
    if (DEMO) {
      await new Promise((r) => setTimeout(r, 1200));
      const d = W.DEMO_AI[state.lang];
      lv = { ...d, id: "ai-" + Date.now().toString(36), ai: true, theme: $("#themeIn").value.trim() || d.theme };
    } else {
      if (!state.key) { toast(t("needKey")); $("#keyBtn").click(); throw new Error(t("needKey")); }
      for (let attempt = 0; attempt < 3 && !lv; attempt++) {
        const ko = state.lang === "ko";
        const r = await gemini(`당신은 십자말 단어 게임 레벨 디자이너입니다. 테마: "${theme}"
- letters: ${ko ? "한글 음절 5~7개(예: 사, 과, 자). 받침 있는 음절도 가능" : "영어 대문자 알파벳 5~7개"}. 같은 글자를 두 번 쓰려면 두 번 넣으세요.
- words: letters만으로 만들 수 있는 실제 ${ko ? "한국어 명사(2~4음절)" : "영어 단어(3~7글자)"} 6~10개. 각 글자는 letters에 있는 개수만큼만 사용. 테마와 관련된 긴 단어를 1~2개 포함. 고유명사·약어 금지.
- 각 단어마다 clue: ${t("lang")} 십자말 단서 한 줄(정답 단어를 직접 쓰지 말 것)
- bonus: letters로 만들 수 있는 다른 실제 단어 최대 15개
- title: ${t("lang")} 레벨 제목`, LEVEL_SCHEMA, 0.8 + attempt * 0.1);
        const letters = (r.letters || []).map((l) => norm(l)).filter((l) => W.chars(l).length === 1).slice(0, 7);
        const seen = new Set();
        const words = (r.words || []).map((w) => [norm(w.word), String(w.clue || "")]).filter(([w]) => W.chars(w).length >= minLen() && W.fits(w, letters) && !seen.has(w) && seen.add(w));
        if (letters.length < 4 || words.length < 4) { msg.textContent = t("genBad"); continue; }
        msg.textContent = t("placing");
        const lay = W.layout(words.map((w) => w[0]));
        if (lay.placed.length < 4) { msg.textContent = t("genBad"); continue; }
        lv = { id: "ai-" + Date.now().toString(36), ai: true, theme, title: String(r.title || theme).slice(0, 30), letters, words, bonus: (r.bonus || []).map(norm) };
      }
      if (!lv) throw new Error(t("genBad"));
    }
  } catch (e) { btn.disabled = false; btn.textContent = t("gen"); msg.textContent = t("genHelp"); if (e.message !== t("needKey")) toast(t("fail") + ": " + e.message); return; }
  const list = custom(); list.push(lv); LS("custom_" + state.lang, JSON.stringify(list));
  btn.disabled = false; btn.textContent = t("gen");
  load(levels().length - 1);
  msg.textContent = t("genOk", { title: lv.title, n: G.placed.length, b: G.bonus.size });
  sfx.bonus();
}

/* ---------- UI ---------- */
function applyLang() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  $("#soundBtn").textContent = state.sound ? "🔊" : "🔇";
  document.title = state.lang === "ko" ? "워드 휠 — Google AI Studio(Gemini)가 만드는 원형 글자판 십자말풀이 게임" : "Word Wheel — letter-wheel crossword game made with Google AI Studio (Gemini)";
}
const PRESETS = ["gemini-4-neon", "gemini-4-carbon", "gemini-helium"];
$("#keyBtn").onclick = () => {
  $("#keyIn").value = state.key; const preset = PRESETS.includes(state.model);
  $("#modelSel").value = preset ? state.model : "custom"; $("#modelIn").value = preset ? "" : state.model;
  $("#customWrap").hidden = preset; $("#keyDlg").showModal();
};
$("#modelSel").onchange = () => { $("#customWrap").hidden = $("#modelSel").value !== "custom"; };
$("#keySave").onclick = () => {
  state.key = $("#keyIn").value.trim(); const sel = $("#modelSel").value;
  state.model = sel === "custom" ? $("#modelIn").value.trim() || DEFAULT_MODEL : sel;
  LS("key", state.key); LS("model", state.model); toast(t("saved", { m: state.model }));
};
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; LS("lang", state.lang); applyLang(); load(+(LS("lv_" + state.lang) || 0)); };
$("#soundBtn").onclick = () => { state.sound = !state.sound; LS("sound", state.sound ? "on" : "off"); applyLang(); };
$("#shuffleBtn").onclick = shuffle;
$("#hintBtn").onclick = hint;
$("#clearBtn").onclick = () => { G.sel = []; drawWire(); };
$("#enterBtn").onclick = submit;
$("#prevBtn").onclick = () => load(G.idx - 1);
$("#nextLvBtn").onclick = () => load(G.idx + 1);
$("#nextBtn").onclick = () => { $("#winScr").hidden = true; load(G.idx + 1); };
$("#coachBtn").onclick = coach;
$("#genBtn").onclick = generate;
$("#themeIn").addEventListener("keydown", (e) => { if (e.key === "Enter") generate(); });
let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { renderGrid(); renderWheel(); }, 120); });

// 스크린샷·녹화용 훅
window.__ww = { G, state, load, submit, hint, shuffle, showWin, coach, generate,
  // 단어 → 현재 글자판에서 고를 글자 인덱스(중복 글자 처리)
  path(word) { const used = []; return W.chars(word).map((ch) => { const li = G.order.find((i) => G.lv.letters[i] === ch && !used.includes(i)); used.push(li); return li; }); },
  center(li) { const r = box.getBoundingClientRect(), c = letterCenter(li); return { x: r.left + c.x, y: r.top + c.y }; },
  words: () => G.placed.map((p) => p.word),
  preFind(n) { G.placed.slice(0, n).forEach((p) => G.found.add(p.word)); renderGrid(); renderClues(); renderTop(); },
  btn: (sel) => { const r = $(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } };

applyLang();
load(+(Q.get("lv") ?? LS("lv_" + state.lang) ?? 0) || 0);
if (DEMO) { $("#demoBadge").hidden = false; toast(t("demoLoaded")); }
})();
