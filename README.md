# 🎡 워드 휠 (Word Wheel)

> **Google AI Studio · Gemini API**로 만든 무료 원형 글자판 십자말풀이 단어 게임
> 동그란 글자판의 글자를 손가락(마우스)으로 이어 그어 단어를 만들면 십자말 칸이 채워집니다. 테마만 적으면 Gemini가 글자판·단어·단서를 만들어 새 레벨을 만들고, 목록에 없는 단어는 Gemini 심판이 실제 단어인지 판정해 숨은 단어 보너스를 줍니다. 한국어(음절)·영어(알파벳) 모두 지원.

**🔗 바로 플레이:** https://djai32521.github.io/Word_Wheel/
**🧪 데모 모드(API 키 없이 모든 기능):** https://djai32521.github.io/Word_Wheel/?demo

![워드 휠 게임 화면](docs/game_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 🎡 원형 글자판 | 5~7개 글자를 원형으로 배치, 스와이프하면 연결선이 그려지고 손을 떼면 제출. 직전 글자로 되돌아가면 취소 |
| ✋ 다양한 입력 | 스와이프 / 탭으로 하나씩 고르고 ✔ 제출 / 키보드(영어 알파벳·숫자 1~7, Enter, Backspace, Space=섞기) |
| 🧩 십자말 자동 배치 | 단어 목록을 받아 교차가 많고 판이 작은 배치를 여러 순서로 탐색(시드 고정) — 배치 못 한 단어는 숨은 단어로 |
| 🔎 Gemini 단서 | 단어마다 십자말 단서와 글자 수(○○○)·방향(→↓) 표시, 찾으면 정답 공개 |
| ✨ AI 레벨 생성 | 테마 → Gemini가 **구조화 출력(JSON)**으로 글자·단어·단서·숨은 단어 생성, 앱이 글자판으로 만들 수 없는 단어를 걸러냄 |
| ⚖️ Gemini 단어 심판 | 목록에 없는 단어를 그으면 Gemini가 실제 단어인지 판정(뜻 포함) → 숨은 단어 +5🪙, 결과는 캐시 |
| 🧑‍🏫 AI 단어 코치 | 클리어 후 단어 뜻·어원 이야기와 다음 레벨 팁 |
| 🪙 코인·힌트 | 단어 +10, 숨은 단어 +5, 힌트(한 글자 공개) −20. 별점은 힌트 사용 횟수로 |
| 🌐 한국어 / English | UI 언어에 따라 레벨도 한글 음절판 6개 / 영어 알파벳판 6개로 바뀜 (`?lang=en`) |
| 📱 모바일 | 십자말 위, 글자판 아래 배치, 터치 스와이프 |
| 🔒 개인정보 | 서버 없음. API 키는 브라우저 localStorage에만 저장 |

## 사용 방법

1. 키 없이도 바로 내장 레벨 12개(한국어 6 · 영어 6)를 플레이할 수 있습니다.
2. AI 기능을 쓰려면 [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key**로 무료 키를 발급합니다.
3. 오른쪽 위 **API 키** 버튼에 붙여넣고 저장합니다. 모델은 기본 `gemini-4-neon`(빠름) / `gemini-4-carbon`(최고 성능) / `gemini-helium`(가벼움) / 직접 입력.
4. **Gemini에게 새 레벨 주문**에 테마(예: "크리스마스")를 적고 **만들기**.
5. 글자판을 그어 단서에 맞는 단어를 모두 찾으면 클리어 → **한마디 듣기**로 AI 코치의 이야기.

## 핵심 코드 — 글자판으로 만들 수 있는 단어만 남기기

```js
const LEVEL_SCHEMA = {
  type: "OBJECT",
  properties: {
    title:   { type: "STRING" },
    letters: { type: "ARRAY", items: { type: "STRING" } },                 // ["산","타","선","물",...]
    words:   { type: "ARRAY", items: { type: "OBJECT",
               properties: { word: { type: "STRING" }, clue: { type: "STRING" } } } },
    bonus:   { type: "ARRAY", items: { type: "STRING" } }
  },
  required: ["title", "letters", "words", "bonus"]
};
// LLM이 글자판에 없는 글자를 쓴 단어를 섞어도 괜찮도록 중복 개수까지 검사
function fits(word, letters) {
  const pool = {}; letters.forEach((l) => (pool[l] = (pool[l] || 0) + 1));
  for (const ch of Array.from(word)) { if (!pool[ch]) return false; pool[ch]--; }
  return true;
}
```

`Array.from(word)`로 글자를 나누므로 한국어는 음절(산·타) 단위, 영어는 알파벳 단위로 똑같은 코드가 동작합니다.

## 로컬 실행

```bash
git clone https://github.com/djai32521/Word_Wheel.git
cd Word_Wheel
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조 + SEO 메타태그 + JSON-LD
app.js       글자판 스와이프·판정·힌트·코인, Gemini 호출(레벨 생성·단어 심판·코치), 효과음
levels.js    내장 레벨 12개 + 데모용 AI 레벨 + 십자말 배치 알고리즘
i18n.js      한국어/영어 문구
styles.css   스타일 (반응형, 모바일)
```

## 시리즈: Google AI Studio 게임 31선

18번째 게임입니다. 전체 목록과 다른 게임은 블로그와 [GitHub 프로필](https://github.com/djai32521)에서 확인하세요.

## 라이선스

MIT

---

### English

**Word Wheel** — a free letter-wheel crossword game built with Google AI Studio (Gemini API). Swipe across the letters on the wheel to spell words and fill the crossword grid. Type a theme and Gemini generates a new level (letters, words, clues, hidden words) as structured JSON; the app keeps only words the wheel can actually spell and lays them out as a crossword. Words not in the puzzle are judged by Gemini and count as hidden-word bonuses. Korean (syllable wheel) and English (alphabet wheel) levels; 12 built-in levels work without a key (`?demo` shows every AI feature). Default model `gemini-4-neon`.
