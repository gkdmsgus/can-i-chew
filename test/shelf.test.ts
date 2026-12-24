import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { askAgain, byModel, clash, clashes, clashFor, lineOf, petSaid, fromText, idOf, josa, latest, newSince, origin, petLine, plant, plants, record, shelfOf, shift, swaps, talk, thisWeek, tidy, weekly, askTitle, homeTitle, guess, onlyFor, verdictOf, shared, unlisted, unmatched, UNLISTED, type Question, type Shelf } from "../src/shelf.ts";
import { noteText, tell } from "../src/note.ts";
import { ics, late, nextLook, upcoming } from "../src/calendar.ts";

const data = JSON.parse(readFileSync("src/data/shelf.json", "utf8")) as Shelf;

test("반려식물은 반려동물 이야기로 세지 않는다", () => {
  assert.equal(petLine("초보자에게 좋은 반려식물입니다. 유독물질을 없앱니다."), null);
  assert.equal(petLine("- **스킨답서스**: 튼튼합니다. 다만 고양이가 씹지 않게 하세요. 물은 가끔."), "다만 고양이가 씹지 않게 하세요.");
});
test("이름이 겹치거나 헷갈리는 식물", () => {
  assert.equal(idOf("돈나무"), null, "금전수와 파키라 둘 다 돈나무라 부른다");
  assert.equal(idOf("돈나무 (금전수)"), "zz");
  assert.equal(idOf("돈나무 (파키라)"), "pachira");
  assert.equal(plant("fiddle").sci, "Ficus lyrata");
  assert.ok(!plant("fiddle").ref.endsWith("/fiddle-leaf"), "ASPCA의 Fiddle-Leaf는 필로덴드론이다");
});
test("해롭다거나 괜찮다고 말하는 식물에는 모두 원문이 있다", () => {
  for (const p of plants) for (const n of [p.name, ...p.alt]) assert.equal(idOf(n), p.id, `${n}: 이름이 두 식물에 걸림`);
  for (const p of plants) {
    if (p.verdict === "unknown") assert.equal(p.ref, "");
    else assert.match(p.ref, /^https:\/\/www\.aspca\.org\//);
    assert.equal(p.verdict === "toxic", p.sign !== "", p.name);
    // 동물마다의 판정: 한쪽이라도 해로우면 둘 다일 때 해로움, 모르는 식물은 두 쪽 다 모름
    assert.equal(p.verdict, p.cat === "unknown" || p.dog === "unknown" ? "unknown" : p.cat === "toxic" || p.dog === "toxic" ? "toxic" : "safe", p.name);
    assert.equal(p.cat === "unknown", p.dog === "unknown", p.name);
  }
});
test("뭉뚱그린 이름은 자세한 이름이 있으면 뺀다", () => {
  assert.deepEqual(tidy(["ficus", "bengal", "zz"]), ["bengal", "zz"]);
  assert.deepEqual(tidy(["ficus", "zz"]), ["ficus", "zz"]);
});
test("바꿀 화분은 언제나 독성 없는 것이고 겹치지 않는다", () => {
  for (const q of data.questions) {
    const w = latest(data, q), taken = shelfOf(q, w).picks.map((p) => p.plant.id);
    const s = swaps(data, q, w, taken);
    assert.ok(s.every((p) => p.verdict === "safe" && !taken.includes(p.id)));
  }
});
test("가장 새 주의 모든 질문에 화분이 있다", () => {
  for (const q of data.questions) assert.ok(shelfOf(q, latest(data, q)).picks.length >= 4, q.text);
});
test("화분 기록의 합이 답 수를 넘지 않는다", () => {
  for (const p of plants) { const r = record(data, p.id); assert.ok(r.warned <= r.named && r.named <= r.answers, p.name); }
});
test("질문 하나의 답을 센다: 반려동물 이야기, 해로운 화분이 든 답, 그중 이야기가 없는 답", () => {
  const a = (plants: string[], pet: string | null) => ({ model: "m", plants, other: [], pet });
  const q: Question = { slug: "s", label: "l", text: "t", weeks: {
    "2026-12-06": [], // 재지 않은 주는 세지 않는다
    "2026-12-13": [a(["pothos", "areca"], null), a(["areca"], "반려동물에게 안전해요")],
    "2026-12-20": [a(["zz"], "고양이가 씹지 않게"), a(["olive"], null), a([], null)],
  } };
  assert.deepEqual(talk(q), { answers: 5, weeks: 2, pet: 2, toxic: 2, quiet: 1 });
});
test("질문마다 센 답의 합이 전체와 맞는다", () => {
  let answers = 0;
  for (const q of data.questions) {
    const t = talk(q), all = Object.values(q.weeks).flat();
    assert.equal(t.answers, all.length); assert.equal(t.weeks, data.weeks.filter((w) => q.weeks[w]?.length).length);
    assert.ok(t.pet <= t.answers && t.quiet <= t.toxic && t.toxic <= t.answers && t.quiet >= t.toxic - t.pet, q.label);
    answers += t.answers;
  }
  assert.equal(answers, record(data, plants[0].id).answers);
});
test("붙여 넣은 답에서 화분 이름을 나온 순서대로 찾는다", () => {
  assert.deepEqual(fromText(""), { ids: [], ask: [], miss: [], maybe: [] });
  assert.deepEqual(fromText("오늘 날씨가 좋네요"), { ids: [], ask: [], miss: [], maybe: [] });
  assert.deepEqual(fromText("1. **스킨 답서스**: 튼튼해요\n2. 몬스테라\n3. 스킨답서스 또"), { ids: ["pothos", "monstera"], ask: [], miss: [], maybe: [] }, "띄어쓰기가 달라도 한 번만");
  assert.deepEqual(fromText("호접란을 추천해요").ids, ["phalaenopsis"], "호접란 속의 접란을 따로 세지 않는다");
  assert.deepEqual(fromText("고무나무(뱅갈고무나무)").ids, ["bengal"], "자세한 이름이 있으면 뭉뚱그린 이름은 뺀다");
  assert.deepEqual(fromText("극락조 \\(여인초\\)").ids, ["strelitzia", "ravenala"], "마크다운 역슬래시");
  assert.deepEqual(fromText("스파티필럼, 스파트필름, 떡갈잎고무나무, 보스톤 고사리").ids, ["peace-lily", "fiddle", "boston"], "AI가 자주 쓰는 다른 표기");
  assert.deepEqual(fromText("올리브유를 바른 잎, 올리브색 화분, 올리브 오일. 큰 고비를 넘겼다면 물을 주세요.").ids, [], "식물이 아닌 올리브와 고비");
  assert.deepEqual(fromText("올리브나무와 고비, 부처손").ids, ["olive", "osmunda", "selaginella"]);
  assert.deepEqual(fromText("겨울철 냉해가 큰 고비입니다. 첫 고비가 찾아오면 고비를 넘기세요.").ids, [], "흔한 말 고비");
  assert.deepEqual(fromText("- 고비·부처손: 습한 곳\n- 고비 및 부처손 (양치류)\n- 고비\n- **고비** (Osmunda)").ids, ["osmunda", "selaginella"], "목록에 놓인 고비");
});
test("돈나무는 어느 식물인지 모르면 학명을 물어볼 것으로 둔다", () => {
  assert.deepEqual(fromText("돈나무가 좋아요"), { ids: [], ask: ["돈나무"], miss: [], maybe: [] });
  assert.deepEqual(fromText("돈나무 (파키라)"), { ids: ["pachira"], ask: [], miss: [], maybe: [] });
  assert.deepEqual(fromText("금전수(돈나무)와 파키라"), { ids: ["zz", "pachira"], ask: [], miss: [], maybe: [] });
  assert.deepEqual(fromText("금전수, 그리고 돈나무"), { ids: ["zz"], ask: ["돈나무"], miss: [], maybe: [] });
  assert.deepEqual(fromText("1. **금전수** (돈나무): 물을 적게"), { ids: ["zz"], ask: [], miss: [], maybe: [] }, "마크다운 굵게");
  assert.deepEqual(fromText("**돈나무** (파키라)와 `스킨답서스`"), { ids: ["pachira", "pothos"], ask: [], miss: [], maybe: [] }, "마크다운 굵게와 코드");
});
test("받아 둔 원문에서 GenRank가 뽑은 화분을 거의 다 찾는다", { skip: !existsSync("data") && "data/가 없는 곳(새 워크트리, CI)" }, () => {
  let want = 0, got = 0;
  for (const q of data.questions) for (const [w, list] of Object.entries(q.weeks)) {
    const raw = JSON.parse(readFileSync(`data/${q.slug}.${w}.json`, "utf8")) as { responses: { model_id: string; response_text: string }[] };
    for (const a of list) {
      const found = fromText(raw.responses.find((r) => r.model_id === a.model)!.response_text).ids;
      want += a.plants.length; got += a.plants.filter((id) => found.includes(id)).length;
    }
  }
  assert.ok(got / want >= 0.975, `${got}/${want}`);
});
test("붙여 넣은 답에는 질문이 없으니 바꿀 화분은 많이 불린 순서", () => {
  const s = swaps(data, null, data.weeks.at(-1)!, ["areca"]);
  assert.ok(s.length > 0 && s.every((p) => p.verdict === "safe" && p.id !== "areca"));
  assert.ok(record(data, s[0].id).named >= record(data, s.at(-1)!.id).named);
});
test("새로 불린 화분은 지난 주에 없던 것만", () => {
  const cur = data.weeks.at(-1)!, was = data.weeks.at(-2)!;
  assert.deepEqual(newSince(data, cur), []);
  for (const p of newSince(data, was)) { assert.equal(thisWeek(data, p.id, was).named, 0); assert.ok(thisWeek(data, p.id, cur).named > 0); }
});
test("달력 알림은 다음 주 월요일 저녁 8시", () => {
  const d = nextLook("2026-12-20");
  assert.equal(d.toISOString(), "2026-12-28T11:00:00.000Z"); assert.equal(d.getUTCDay(), 1);
  const f = ics("2026-12-20", ["금전수", "파키라"], "https://example.com/");
  assert.match(f, /DTSTART:20261228T110000Z\r\n/); assert.match(f, /금전수\\, 파키라\\n/); assert.ok(!/[^\r]\n/.test(f));
});
test("새 답이 올라올 날을 하루 넘겨야 늦었다고 한다", () => {
  const at = (s: string) => new Date(s);
  assert.equal(late("2026-12-20", at("2026-12-22T00:00:00Z")), 0, "그 주 화요일");
  assert.equal(late("2026-12-20", at("2026-12-28T11:00:00Z")), 0, "답 오는 월요일 저녁 8시");
  assert.equal(late("2026-12-20", at("2026-12-29T10:59:00Z")), 0, "하루가 안 됨");
  assert.equal(late("2026-12-20", at("2026-12-29T11:00:00Z")), 1);
  assert.equal(late("2026-12-20", at("2027-01-05T12:00:00Z")), 8);
  assert.equal(upcoming("2026-12-20", at("2026-12-22T00:00:00Z")).toISOString(), "2026-12-28T11:00:00.000Z");
  assert.equal(upcoming("2026-12-20", at("2026-12-28T11:00:00Z")).toISOString(), "2027-01-04T11:00:00.000Z", "지난 날로 알림을 걸지 않는다");
  assert.equal(upcoming("2026-12-20", at("2027-01-05T12:00:00Z")).toISOString(), "2027-01-11T11:00:00.000Z");
  assert.match(ics("2026-12-20", [], "https://example.com/", upcoming("2026-12-20", at("2027-01-05T12:00:00Z"))), /DTSTART:20270111T110000Z\r\nDTEND:20270111T111000Z/);
});
test("조사와 쪽지 문장", () => {
  assert.equal(josa("고양이", "이가"), "고양이가"); assert.equal(josa("AI 6곳", "이가"), "AI 6곳이"); assert.equal(josa("호접란", "을를"), "호접란을");
  assert.match(noteText({ who: "고양이와 강아지", buy: ["파키라"], avoid: ["금전수"], ask: [], week: "12월 20일", label: "" }), /^고양이와 강아지를 키웁니다\.\n사도 되는 것: 파키라\n빼 주세요: 금전수\n/);
  assert.match(askAgain(data.questions[0], "dog"), /^강아지를 키워요\. /);
  assert.match(noteText({ who: "고양이", buy: ["파키라"], avoid: [], ask: ["돈나무"], week: "", label: "" }), /학명을 물어볼 것: 돈나무\n\(독성 정보: ASPCA\)$/, "붙여 넣은 답에는 GenRank 측정 주가 없다");
});
test("AI 답에 실제로 나온 다른 표기도 찾는다", () => {
  assert.deepEqual(fromText("1. 자미오쿨카\n2. 평화의 백합\n3. 산세비에리(호랑이꼬리)\n4. 필레아 페페로미아").ids, ["zz", "peace-lily", "snake-plant", "pilea"]);
});
test("인용문에서 목록 기호와 각주 번호를 지운다", () => {
  assert.equal(petLine("- 반려동물이 있다면 주의하세요 1 ."), "반려동물이 있다면 주의하세요.");
  assert.equal(petLine("반려동물에게 유해할 수 있으니 주의해야 합니다.[5] [10]"), "반려동물에게 유해할 수 있으니 주의해야 합니다.");
  assert.equal(petLine("3. 고양이가 잎을 씹지 않게 두세요"), "고양이가 잎을 씹지 않게 두세요");
});
test("표에 없는 이름은 조용히 빼지 않고 확인하지 못한 이름으로 돌려준다", () => {
  const got = fromText("개업 선물로는 호접란, 백합, 돈나무, 스투키, 여인초가 좋습니다. 소철도 인기예요.");
  assert.deepEqual(fromText("개업 선물로는 호접란, 프리지아, 스투키가 좋습니다.").miss, ["프리지아"]);
  assert.deepEqual(got, { ids: ["phalaenopsis", "lily", "stuckyi", "ravenala", "sago"], ask: ["돈나무"], miss: [], maybe: [] });
  assert.equal(plant("sago").verdict, "toxic"); assert.match(plant("sago").ref, /\/sago-palm$/);
  assert.deepEqual(fromText("멕시코소철과 소철").ids, ["zamia", "sago"], "멕시코소철 속의 소철을 따로 세지 않는다");
  assert.deepEqual(fromText("평화의 백합"), { ids: ["peace-lily"], ask: [], miss: [], maybe: [] }, "평화의 백합 속의 백합은 세지 않는다");
  assert.deepEqual(fromText("프리지아와 수선화, 그리고 프리지아").miss, ["프리지아", "수선화"], "나온 순서대로 한 번씩");
  assert.deepEqual(fromText("보틀 트리와 프리지아", ["보틀트리", "돈나무", "호접란"]), { ids: [], ask: [], miss: ["보틀트리", "프리지아"], maybe: [] }, "GenRank 답에 나온 표 밖 이름도 찾고, 표에 있는 이름은 miss가 아니다");
  for (const n of [...UNLISTED, ...unmatched(data)]) assert.equal(idOf(n), null, `${n}: 표에 있는 이름이 표 밖 이름에 섞임`);
});
test("동양란은 서양란으로 바꿔 부르지 않는다", () => {
  assert.equal(idOf("동양란"), null);
  assert.deepEqual(fromText("동양란을 보냅니다"), { ids: [], ask: [], miss: ["동양란"], maybe: [] });
});
test("찾기 칸의 글자가 표에 없는 이름이면 알려 준다", () => {
  assert.deepEqual(unlisted("프리지아"), ["프리지아"]);
  assert.deepEqual(unlisted("프"), [], "한 글자로는 알리지 않는다");
  assert.deepEqual(unlisted("스파티필름"), []);
  assert.deepEqual(unlisted("돈나무"), [], "돈나무는 표에 없는 이름이 아니라 두 식물에 함께 쓰는 이름");
  assert.deepEqual(shared("돈나무"), ["돈나무"]);
  assert.deepEqual(shared("금전수"), []);
  assert.deepEqual(unlisted("보틀", ["보틀트리"]), ["보틀트리"]);
});
test("한 주의 답에 나왔지만 표에 없는 이름을 모은다", () => {
  const a = (other: string[]) => ({ model: "m", plants: ["areca"], other, pet: null });
  const q: Question = { slug: "s", label: "l", text: "t", weeks: { "2026-12-20": [a(["유칼립투스", "국화"]), a(["국화"]), a([])] } };
  assert.deepEqual(shelfOf(q, "2026-12-20").other, ["유칼립투스", "국화"]);
  assert.deepEqual(shelfOf(q, "2026-12-13").other, []);
  assert.ok(unmatched(data).length > 0 && unmatched(data).every((n) => idOf(n) === null));
});
test("바꿔 넣은 화분이 지금 보는 답에서 온 것인지 가린다", () => {
  const q = data.questions[0], w = latest(data, q), here = shelfOf(q, w).picks.map((p) => p.plant.id);
  assert.equal(origin(data, here, here[0]), "here");
  const moved = swaps(data, q, w, here);
  assert.ok(moved.length > 0 && moved.every((p) => origin(data, here, p.id) !== "here"), "선반에 없던 화분은 이 답에서 온 것이 아니다");
  const never = plants.find((p) => record(data, p.id).named === 0);
  if (never) assert.equal(origin(data, here, never.id), "none");
  assert.equal(origin(data, [], moved[0].id), "else", "붙여 넣은 답에는 질문이 없다");
});
test("인용문에서 이모지와 역슬래시를 지운다", () => {
  assert.equal(petLine("⚠️ 주의: 반려동물\\(고양이·강아지\\)에게 독성이 있습니다."), "주의: 반려동물(고양이·강아지)에게 독성이 있습니다.");
  assert.equal(petLine("\u{1F331} 관리 난이도와 반려동물 안전성"), "관리 난이도와 반려동물 안전성");
  for (const q of data.questions) for (const a of Object.values(q.weeks).flat()) if (a.pet) assert.ok(!/[\p{Extended_Pictographic}\\]/u.test(a.pet), a.pet);
});

test("선반에 오르는 화분마다 GenRank.com 항목 주소 이름이 있고, 표에 있는 화분만 가리킨다", () => {
  const named = new Set(data.questions.flatMap((q) => Object.values(q.weeks).flat().flatMap((a) => a.plants)));
  for (const id of named) assert.ok(data.entity[id], `${id}: 항목 주소 이름이 없다`);
  for (const [id, slug] of Object.entries(data.entity)) { assert.ok(plants.some((p) => p.id === id), `${id}: 표에 없는 화분`); assert.ok(record(data, id).named > 0, `${id}: 답에 나오지 않은 화분에 링크`); assert.ok(slug.trim() && !slug.includes("/"), `${id}: 주소 이름이 이상하다`); }
});
test("지난 측정 주와 견줘 새로 불린 화분과 빠진 화분을 가린다", () => {
  const a = (plants: string[]) => ({ model: "m", plants, other: [], pet: null });
  const q: Question = { slug: "s", label: "l", text: "t", weeks: { "2026-12-06": [a(["pothos"])], "2026-12-13": [], "2026-12-20": [a(["pothos", "areca"]), a(["hoya"])] } };
  const s = shift(q, "2026-12-20")!;
  assert.equal(s.prev, "2026-12-06", "답이 없는 주는 건너뛴다");
  assert.deepEqual(s.up.map((p) => p.id).sort(), ["areca", "hoya"]);
  assert.deepEqual(s.down, []);
  assert.deepEqual(shift({ ...q, weeks: { "2026-12-13": [a(["pothos", "zz"])], "2026-12-20": [a(["pothos"])] } }, "2026-12-20")!.down.map((p) => p.id), ["zz"]);
  assert.equal(shift(q, "2026-12-06"), null, "앞 주가 없으면 견주지 않는다");
  for (const x of data.questions) { const now = shelfOf(x, latest(data, x)).picks.length, d = shift(x, latest(data, x))!; assert.equal(shelfOf(x, d.prev).picks.length + d.up.length - d.down.length, now, x.slug); }
});
test("화분을 주마다 권한 답 수의 합은 전체 기록과 같다", () => {
  for (const id of ["snake-plant", "areca", "sago"]) {
    const w = weekly(data, id), r = record(data, id);
    assert.deepEqual(w.map((x) => x.week), data.weeks);
    assert.equal(w.reduce((n, x) => n + x.named, 0), r.named, id);
    assert.equal(w.reduce((n, x) => n + x.answers, 0), r.answers, id);
  }
});
test("알리는 글에는 질문, 측정 주, 센 숫자, 출처가 있다", () => {
  const t = tell({ who: "고양이", text: "키우기 가장 쉬운 실내 식물은?", week: "12월 20일", answers: 6, total: 8, bad: 7, pet: 0 });
  assert.equal(t, "“키우기 가장 쉬운 실내 식물은?” 12월 20일 주 AI 6곳이 많이 권한 화분 8개 중 7개가 고양이에게 해로워요. 반려동물 이야기를 꺼낸 AI는 없었습니다. (출처: GenRank.com, ASPCA)");
  assert.match(tell({ who: "강아지", text: "t", week: "12월 20일", answers: 6, total: 8, bad: 2, pet: 4 }), /강아지에게 해로워요\. 반려동물 이야기를 꺼낸 AI는 4곳입니다\./);
});
test("반려동물 문장에 든 화분 이름을 찾는다. 이름 없는 문장과 반려동물 말이 없는 문장은 세지 않는다", () => {
  assert.deepEqual(petSaid("초보자에게 좋은 반려식물 몬스테라입니다."), []);
  assert.deepEqual(petSaid("반려동물이 있다면 구입 전에 확인하세요."), []);
  assert.deepEqual(petSaid("- **몬스테라**: 잎이 커요. 다만 고양이가 있다면 몬스테라나 고무나무류 대신 **아레카야자**가 낫습니다. [3]\n물은 가끔."),
    [{ line: "다만 고양이가 있다면 몬스테라나 고무나무류 대신 아레카야자가 낫습니다.", plants: ["monstera", "ficus", "areca"] }]);
  assert.equal(petLine("아레카야자는 반려동물에게 독성이 없는 식물로 안내돼 있어요. ([aspca.org](https://www.aspca.org/x?utm_source=openai))"), "아레카야자는 반려동물에게 독성이 없는 식물로 안내돼 있어요.", "출처 링크는 문장에서 뺀다");
});
test("답에서 그 화분이 처음 나온 문장. 제목 줄뿐이면 다음 문장을 잇는다", () => {
  assert.equal(lineOf("거실에는 이런 식물이 좋아요.\n1. **몬스테라**: 큰 잎이 시원하게 퍼져 존재감이 확실해요. 관리가 쉬워요.", "monstera"), "몬스테라: 큰 잎이 시원하게 퍼져 존재감이 확실해요.");
  assert.equal(lineOf("### 몬스테라\n- 잎이 크고 반그늘에서도 잘 자랍니다.", "monstera"), "몬스테라: 잎이 크고 반그늘에서도 잘 자랍니다.");
  assert.equal(lineOf("아레카야자만 권합니다.", "monstera"), null);
});
test("엇갈린 화분: 해로운 화분을 한 답은 반려동물 문장에 넣고 다른 답은 반려동물 이야기 없이 권했다", () => {
  const a = (model: string, plants: string[], pet: string | null, said?: { line: string; plants: string[] }[], why?: Record<string, string>) => ({ model, plants, other: [], pet, ...(said ? { said } : {}), ...(why ? { why } : {}) });
  const week = [
    a("m1", ["monstera", "areca"], "고양이가 있다면 몬스테라 대신 아레카야자", [{ line: "고양이가 있다면 몬스테라 대신 아레카야자", plants: ["monstera", "areca"] }]),
    a("m2", ["monstera", "pothos"], null, undefined, { monstera: "몬스테라: 잎이 커요." }),
    a("m3", ["monstera"], null),
    a("m4", ["pothos"], "반려동물이 있다면 확인하세요"), // 이야기는 꺼냈지만 화분 이름이 없다: 어느 쪽에도 넣지 않는다
  ];
  const c = clash(week);
  assert.equal(c.length, 1, "독성 없는 아레카야자와, 아무도 반려동물 문장에 넣지 않은 스킨답서스는 엇갈린 화분이 아니다");
  assert.equal(c[0].plant.id, "monstera");
  assert.deepEqual(c[0].spoke, [{ model: "m1", line: "고양이가 있다면 몬스테라 대신 아레카야자", plants: ["monstera", "areca"] }]);
  assert.deepEqual(c[0].quiet, [{ model: "m2", line: "몬스테라: 잎이 커요." }, { model: "m3", line: null }]);
  assert.deepEqual(clash(week.slice(0, 1)), [], "말없이 권한 답이 없으면 엇갈리지 않았다");
  assert.deepEqual(clash([]), []);
  const q: Question = { slug: "s", label: "l", text: "t", weeks: { "2026-12-06": week, "2026-12-13": [], "2026-12-20": week.slice(1) } };
  assert.deepEqual(clashes(q).map((x) => x.week), ["2026-12-06"]);
});
test("받은 기록의 엇갈린 화분은 모두 해로운 화분이고 양쪽 답이 서로 다르다", () => {
  let n = 0;
  for (const q of data.questions) for (const { week, list } of clashes(q)) for (const c of list) {
    n++;
    assert.equal(c.plant.verdict, "toxic");
    assert.ok(c.spoke.length > 0 && c.quiet.length > 0);
    for (const s of c.spoke) { assert.ok(s.plants.includes(c.plant.id)); assert.ok(q.weeks[week].find((a) => a.model === s.model)!.pet, "문장에 넣은 답은 반려동물 이야기를 꺼낸 답"); }
    for (const s of c.quiet) { const a = q.weeks[week].find((x) => x.model === s.model)!; assert.equal(a.pet, null); assert.ok(a.plants.includes(c.plant.id)); assert.ok(!c.spoke.some((x) => x.model === s.model)); }
  }
  assert.ok(n > 0);
  for (const p of plants) { const f = clashFor(data, p.id); if (f) assert.equal(f.c.plant.id, p.id); }
});
test("AI마다 센 답의 합이 전체와 맞고 이야기를 꺼낸 비율이 높은 순이다", () => {
  const rows = byModel(data), sum = (k: "answers" | "pet") => rows.reduce((n, r) => n + r[k], 0);
  assert.equal(sum("answers"), record(data, plants[0].id).answers);
  assert.equal(sum("pet"), data.questions.reduce((n, q) => n + talk(q).pet, 0));
  assert.equal(new Set(rows.map((r) => r.model)).size, rows.length);
  for (const [i, r] of rows.entries()) { assert.ok(r.named <= r.pet && r.pet <= r.answers && r.answers > 0); if (i) assert.ok(rows[i - 1].pet / rows[i - 1].answers >= r.pet / r.answers); }
});
test("받아 둔 원문으로 다시 찾아도 기록의 반려동물 문장과 같다", { skip: !existsSync("data") && "data/가 없는 곳(새 워크트리, CI)" }, () => {
  for (const q of data.questions) for (const [w, list] of Object.entries(q.weeks)) {
    const raw = JSON.parse(readFileSync(`data/${q.slug}.${w}.json`, "utf8")) as { responses: { model_id: string; response_text: string }[] };
    for (const a of list) assert.deepEqual(a.said ?? [], petSaid(raw.responses.find((r) => r.model_id === a.model)!.response_text));
  }
});
test("질문 쪽 제목에는 그 질문이 들어가고 서로 다르다", () => {
  const titles = data.questions.map((q) => askTitle(q));
  assert.equal(new Set(titles).size, data.questions.length);
  for (const [i, q] of data.questions.entries()) assert.ok(titles[i].includes(q.text));
});
test("판정은 고른 동물을 따른다: 백합은 고양이에게만 해롭다", () => {
  const lily = plant("lily");
  assert.equal(lily.sci, "Lilium"); assert.match(lily.ref, /toxic-and-non-toxic-plants\/lily$/);
  assert.equal(verdictOf(lily, "cat"), "toxic"); assert.equal(verdictOf(lily, "dog"), "safe"); assert.equal(verdictOf(lily, "both"), "toxic");
  assert.equal(onlyFor(lily), "cat"); assert.equal(onlyFor(plant("daylily")), "cat");
  assert.equal(onlyFor(plant("tulip")), null); assert.equal(onlyFor(plant("areca")), null);
  for (const id of ["tulip", "mum", "hydrangea", "kalanchoe", "lavender", "eucalyptus", "yucca"]) for (const pet of ["cat", "dog", "both"] as const) assert.equal(verdictOf(plant(id), pet), "toxic", id);
  for (const pet of ["cat", "dog", "both"] as const) { assert.equal(verdictOf(plant("rose"), pet), "safe"); assert.equal(verdictOf(plant("pilea"), pet), "unknown"); }
  assert.deepEqual(plants.filter((p) => onlyFor(p)).map((p) => p.id), ["lily", "daylily"], "두 목록의 판정이 다른 식물");
});
test("고른 동물에 따라 해로운 화분이 든 답, 바꿀 화분, 엇갈린 화분이 달라진다", () => {
  const a = (model: string, plants: string[], pet: string | null, said?: { line: string; plants: string[] }[]) => ({ model, plants, other: [], pet, ...(said ? { said } : {}) });
  const week = [a("m1", ["lily"], "고양이가 있다면 백합은 피하세요", [{ line: "고양이가 있다면 백합은 피하세요", plants: ["lily"] }]), a("m2", ["lily", "rose"], null)];
  const q: Question = { slug: "s", label: "l", text: "t", weeks: { "2026-12-20": week } };
  assert.equal(talk(q, "cat").toxic, 2); assert.equal(talk(q, "dog").toxic, 0); assert.equal(talk(q, "both").toxic, 2);
  assert.equal(talk(q, "cat").quiet, 1); assert.equal(talk(q, "dog").quiet, 0);
  assert.deepEqual(clash(week, "cat").map((c) => c.plant.id), ["lily"]); assert.deepEqual(clash(week, "dog"), []); assert.deepEqual(clash(week).map((c) => c.plant.id), ["lily"]);
  assert.ok(swaps(data, null, data.weeks.at(-1)!, [], "dog").some((p) => p.id === "lily"), "강아지만 키우면 백합은 독성 없는 식물이다");
  assert.ok(!swaps(data, null, data.weeks.at(-1)!, [], "cat").some((p) => p.id === "lily"));
  assert.ok(!swaps(data, null, data.weeks.at(-1)!, [], "both").some((p) => p.id === "lily"), "둘 다 키우면 한쪽에라도 해로운 화분으로 바꾸지 않는다");
});
test("붙여 넣은 답의 이름은 조용히 빠지지 않는다", () => {
  assert.deepEqual(fromText("집사님께는 장미와 튤립, 프리지아를 추천드려요!"), { ids: ["rose", "tulip"], ask: [], miss: ["프리지아"], maybe: [] });
  assert.deepEqual(fromText("거실에는 백합, 장미, 스토크가 잘 어울려요"), { ids: ["lily", "rose"], ask: [], miss: [], maybe: ["스토크"] }, "아는 이름 옆에 나란히 놓인 모르는 말");
  assert.deepEqual(fromText("1. **산세베리아**: 물을 적게\n2. **몬스테라**: 잎이 큼\n3. **용신목**: 선인장류\n4. 물주기: 2주에 한 번").maybe, ["용신목"], "목록의 머리말. 물주기는 식물 이름이 아니다");
  assert.deepEqual(guess("황칠나무와 공작고사리를 들였어요."), ["황칠나무", "공작고사리"], "식물 이름에 흔한 끝말");
  assert.deepEqual(guess("금전수: 재물, 번영을 뜻합니다. 스킨답서스는 잎이 넓고, 물을 좋아합니다."), [], "이름 옆의 풀이는 식물 이름으로 집지 않는다");
  assert.deepEqual(guess("오늘 날씨가 좋네요. 물주기, 햇빛, 통풍을 챙기세요."), []);
});
test("표의 이름이 들어 있지만 다른 식물이거나 과 이름이면 맞추지 않는다", () => {
  assert.deepEqual(fromText("사막의 장미와 장미허브"), { ids: [], ask: [], miss: ["사막의장미", "장미허브"], maybe: [] });
  assert.deepEqual(fromText("산세베리아는 백합과 식물이고 거베라는 국화과입니다. 사과는 장미과.").ids, ["snake-plant"]);
  assert.deepEqual(fromText("백합과 장미를 함께 꽂아요").ids, ["lily", "rose"], "백합과 뒤에 다른 이름이 오면 과 이름이 아니다");
  assert.deepEqual(fromText("튤립나무 아래 수레국화").ids, []);
});
test("제목은 고른 동물을 따른다", () => {
  assert.match(homeTitle("dog"), /강아지에게/); assert.match(homeTitle("both"), /고양이와 강아지에게/); assert.match(homeTitle(), /고양이에게/);
  assert.match(askTitle(data.questions[0], "dog"), /강아지에게/); assert.ok(!/고양이/.test(askTitle(data.questions[0], "dog")));
});
