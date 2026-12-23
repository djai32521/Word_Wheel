// 내장 레벨(한국어 6 · 영어 6) + 십자말 배치 알고리즘
// 한국어는 음절(가·나·다) 단위, 영어는 알파벳 단위로 원형 글자판을 만듭니다.
(function () {
  const KO = [
    { id: "ko1", title: "숲속 산책", letters: ["소", "나", "무", "기", "리"],
      words: [["소나무", "사계절 내내 잎이 푸른 바늘잎 나무"], ["나무", "줄기와 가지가 단단한 식물"], ["무기", "싸움에 쓰는 도구"], ["소리", "귀로 듣는 것"], ["나리", "주황색 꽃이 피는 백합과 식물"], ["무리", "여럿이 모인 떼"]],
      bonus: ["기소"] },
    { id: "ko2", title: "간식 시간", letters: ["사", "과", "자", "전", "기"],
      words: [["사과", "빨갛고 아삭한 가을 과일"], ["과자", "바삭한 간식, 봉지째 먹기도"], ["전기", "콘센트에서 나오는 에너지"], ["기자", "뉴스를 취재하는 사람"], ["사전", "단어의 뜻을 찾는 책"], ["자기", "스스로를 가리키는 말"], ["기사", "신문에 실리는 글"]],
      bonus: ["전자", "사기", "전사", "자전"] },
    { id: "ko3", title: "바닷가 산책", letters: ["바", "다", "거", "북", "이", "리"],
      words: [["바다거북", "알을 낳으러 모래사장에 오는 바다 동물"], ["거북이", "등딱지를 지고 느릿느릿 걷는 동물"], ["바다", "지구 표면의 70%를 덮은 짠물"], ["다리", "강을 건너게 해 주는 구조물"], ["거리", "사람과 차가 다니는 길"], ["이리", "늑대와 비슷한 들짐승"]],
      bonus: ["거북", "이다"] },
    { id: "ko4", title: "비 온 뒤", letters: ["무", "지", "개", "구", "름", "리", "비"],
      words: [["무지개", "비 온 뒤 하늘에 뜨는 일곱 빛깔 다리"], ["개구리", "비 오는 날 개굴개굴 우는 동물"], ["비구름", "비를 머금은 먹구름"], ["구름", "하늘에 떠 있는 하얀 솜"], ["무리", "여럿이 모인 떼"], ["구리", "붉은빛 금속, 10원 동전의 재료"], ["지구", "우리가 사는 푸른 행성"]],
      bonus: ["무지"] },
    { id: "ko5", title: "겨울 간식", letters: ["고", "양", "이", "구", "마"],
      words: [["고구마", "겨울에 구워 먹는 달콤한 뿌리채소"], ["고양이", "야옹 하고 우는 반려동물"], ["이마", "눈썹 위 얼굴 부분"], ["구이", "불에 구운 요리"], ["마구", "말에 쓰는 도구, 또는 '함부로'"]],
      bonus: [] },
    { id: "ko6", title: "사막 탐험", letters: ["우", "주", "선", "인", "장", "사"],
      words: [["우주선", "별 사이를 나는 탈것"], ["선인장", "사막에 사는 가시 식물"], ["우주", "별과 은하가 있는 공간"], ["주인", "물건이나 집의 임자"], ["장인", "한 가지 기술에 뛰어난 사람"], ["선장", "배를 이끄는 사람"], ["사장", "회사를 이끄는 사람"], ["인사", "만나면 반갑게 하는 말과 행동"]],
      bonus: ["인주", "주선", "인장", "사인", "장사", "사주", "주사"] },
  ];
  const EN = [
    { id: "en1", title: "Space Trip", letters: ["P", "L", "A", "N", "E", "T"],
      words: [["PLANET", "Earth is one"], ["PLANE", "It flies with wings"], ["PLANT", "Water it and it grows"], ["PLATE", "You eat dinner from it"], ["LANE", "A narrow road"], ["NEAT", "Tidy and clean"], ["PALE", "Light in colour"]],
      bonus: ["PLAN", "PELT", "LEAP", "PEAL", "PANT", "ANT", "PEN", "TAN", "NET", "PET", "LATE", "TALE", "TEAL", "LEAN", "PEAT", "TAPE", "NAPE", "APT", "TAP", "PAT", "LAP", "PAN", "NAP", "ATE", "TEA", "EAT", "LET", "ALE"] },
    { id: "en2", title: "Night Sky", letters: ["S", "T", "A", "R", "E"],
      words: [["STARE", "Look for a long time"], ["STAR", "It twinkles at night"], ["RATE", "Speed or price"], ["TEAR", "A drop from your eye"], ["EAST", "Where the sun rises"], ["REST", "Take a break"], ["SEAT", "Somewhere to sit"]],
      bonus: ["ART", "EAR", "EAT", "TEA", "SAT", "SET", "SEA", "ARE", "RAT", "TAR", "ATE", "ERA", "RATS", "ARTS", "TEARS", "RATES", "ASTER", "TSAR"] },
    { id: "en3", title: "Garden Path", letters: ["G", "A", "R", "D", "E", "N"],
      words: [["GARDEN", "Flowers grow here"], ["DANGER", "Watch out!"], ["RANGE", "A line of mountains"], ["GRADE", "A mark at school"], ["DEAR", "Start of a letter"], ["NEAR", "Not far"]],
      bonus: ["RAGE", "AGED", "DARE", "READ", "EARN", "DEAN", "GEAR", "RANG", "DRAG", "GRAD", "AND", "RED", "RAG", "END", "DEN", "AGE", "ERA", "RAN", "EAR", "GANDER", "RANGED", "GNAR", "GRAND", "RAGED", "ANGER"] },
    { id: "en4", title: "Rainy Day", letters: ["C", "L", "O", "U", "D", "S"],
      words: [["CLOUDS", "White puffs in the sky"], ["CLOUD", "Rain falls from it"], ["COULD", "Past of 'can'"], ["COLD", "Not warm"], ["LOUD", "Not quiet"], ["SOLD", "Gone to a buyer"]],
      bonus: ["COD", "OLD", "SOD", "DUO", "CUD", "SOUL", "COLDS", "SCOLD", "CLODS", "DUOS", "CODS", "CLOD"] },
    { id: "en5", title: "Snow Day", letters: ["W", "I", "N", "T", "E", "R"],
      words: [["WINTER", "The snowy season"], ["WRITE", "Use a pen"], ["TWINE", "Strong string"], ["WINE", "Grape drink"], ["TIRE", "Wheel's rubber ring"], ["RENT", "Pay to live somewhere"]],
      bonus: ["TWIN", "WIRE", "WENT", "TERN", "WREN", "WRIT", "RITE", "TIER", "INTER", "WIT", "TEN", "NET", "WET", "TIN", "WIN", "NEW", "INERT", "NITER"] },
    { id: "en6", title: "Frosty Fort", letters: ["F", "R", "O", "S", "T"],
      words: [["FROST", "Ice on the window"], ["FORT", "A strong castle"], ["SORT", "Put in order"], ["SOFT", "Like a pillow"], ["ROT", "Go bad"]],
      bonus: ["FOR", "OFT", "ROTS", "FORTS", "TORS", "SOT"] },
  ];
  // 데모 모드: Gemini 생성 예시
  const DEMO_AI = {
    ko: { title: "크리스마스 마을", theme: "크리스마스", letters: ["산", "타", "선", "물", "고", "개", "눈"],
      words: [["산타", "빨간 옷을 입고 선물을 주는 할아버지"], ["선물", "포장지에 싸인 깜짝 기쁨"], ["고개", "산을 넘는 언덕길, 썰매가 넘는 곳"], ["물개", "바다에 사는 수염 난 동물"], ["개선", "더 좋게 고침"], ["타개", "어려움을 헤쳐 나감"], ["눈물", "감동하면 흐르는 것"]],
      bonus: ["산물", "타선"] },
    en: { title: "Ocean Voyage", theme: "ocean", letters: ["S", "H", "O", "R", "E", "L"],
      words: [["SHORE", "Where sand meets the sea"], ["HORSE", "A sea ___ curls its tail"], ["HOLE", "A crab hides in it"], ["ROLE", "Your part on the ship"], ["SOLE", "A flat fish"], ["HERO", "The captain who saves the day"]],
      bonus: ["HOSE", "ROSE", "LORE", "HERS", "ORES", "SHOE", "HOES", "ROLES", "HOLES", "LOSE", "SLOE", "SHE", "HER", "ORE", "ROE", "HOE", "HORSE", "SHORE"] },
  };

  const chars = (w) => Array.from(w);
  // 글자판으로 만들 수 있는 단어인가(중복 글자 수 포함)
  function fits(word, letters) {
    const pool = {}; letters.forEach((l) => (pool[l] = (pool[l] || 0) + 1));
    for (const ch of chars(word)) { if (!pool[ch]) return false; pool[ch]--; }
    return true;
  }
  // 십자말 배치: 긴 단어부터, 교차가 많고 판이 작은 자리를 고름
  // 여러 순서로 시도해 가장 많이 배치되고 작은 판을 고름(시드 고정 → 항상 같은 결과)
  function layout(words, tries = 160) {
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let best = null;
    for (let t = 0; t < tries; t++) {
      const order = words.slice().sort((x, y) => chars(y).length - chars(x).length);
      if (t) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); if (rnd() < 0.6) [order[i], order[j]] = [order[j], order[i]]; }
      const r = layoutOnce(order, t ? rnd : null);
      const sc = r.placed.length * 1000 + r.placed.reduce((n, p) => n + p.a.length, 0) * 60 - r.W * r.H - Math.abs(r.W - r.H * 1.4) * 3;
      if (!best || sc > best.sc) best = { ...r, sc };
    }
    return best;
  }
  function layoutOnce(words, rnd) {
    const list = words.map((w) => ({ w, a: chars(w) }));
    const cell = new Map(); const placed = [];
    const key = (x, y) => x + "," + y;
    const put = (it, x, y, dir) => {
      it.a.forEach((ch, k) => { const cx = x + (dir === "h" ? k : 0), cy = y + (dir === "v" ? k : 0); const c = cell.get(key(cx, cy)) || { ch, dirs: [] }; c.dirs.push(dir); cell.set(key(cx, cy), c); });
      placed.push({ word: it.w, a: it.a, x, y, dir });
    };
    const can = (a, x, y, dir) => {
      const dx = dir === "h" ? 1 : 0, dy = dir === "v" ? 1 : 0;
      if (cell.has(key(x - dx, y - dy)) || cell.has(key(x + dx * a.length, y + dy * a.length))) return -1;
      let cross = 0;
      for (let k = 0; k < a.length; k++) {
        const cx = x + dx * k, cy = y + dy * k, c = cell.get(key(cx, cy));
        if (c) { if (c.ch !== a[k] || c.dirs.includes(dir)) return -1; cross++; }
        else if (cell.has(key(cx + dy, cy + dx)) || cell.has(key(cx - dy, cy - dx))) return -1;
      }
      return cross;
    };
    const bbox = () => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const k of cell.keys()) { const [x, y] = k.split(",").map(Number); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; };
    if (!list.length) return { placed: [], W: 0, H: 0 };
    put(list[0], 0, 0, "h");
    let rest = list.slice(1);
    for (let pass = 0; pass < 3 && rest.length; pass++) {
      const left = [];
      for (const it of rest) {
        let best = null; const cands = [];
        for (const p of placed) for (let i = 0; i < it.a.length; i++) for (let j = 0; j < p.a.length; j++) {
          if (it.a[i] !== p.a[j]) continue;
          const dir = p.dir === "h" ? "v" : "h";
          const x = dir === "v" ? p.x + j : p.x - i, y = dir === "v" ? p.y - i : p.y + j;
          const cr = can(it.a, x, y, dir); if (cr < 1) continue;
          const b = bbox(); const area = (Math.max(b.x1, x + (dir === "h" ? it.a.length - 1 : 0)) - Math.min(b.x0, x) + 1) * (Math.max(b.y1, y + (dir === "v" ? it.a.length - 1 : 0)) - Math.min(b.y0, y) + 1);
          const sc = cr * 100 - area;
          cands.push({ x, y, dir, sc });
          if (!best || sc > best.sc) best = { x, y, dir, sc };
        }
        if (rnd && cands.length && rnd() < 0.5) best = cands[Math.floor(rnd() * cands.length)];
        if (best) put(it, best.x, best.y, best.dir); else left.push(it);
      }
      rest = left;
    }
    const b = bbox();
    placed.forEach((p) => { p.x -= b.x0; p.y -= b.y0; });
    return { placed, W: b.x1 - b.x0 + 1, H: b.y1 - b.y0 + 1, skipped: rest.map((r) => r.w) };
  }
  const api = { KO, EN, DEMO_AI, fits, layout, chars };
  if (typeof window !== "undefined") window.WW = api; else module.exports = api;
})();
