import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { askAgain, idOf, josa, latest, newSince, petLine, plant, plants, record, shelfOf, swaps, talk, thisWeek, tidy, type Question, type Shelf } from "../src/shelf.ts";
import { noteText } from "../src/note.ts";
import { ics, nextLook } from "../src/calendar.ts";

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
test("조사와 쪽지 문장", () => {
  assert.equal(josa("고양이", "이가"), "고양이가"); assert.equal(josa("AI 6곳", "이가"), "AI 6곳이"); assert.equal(josa("호접란", "을를"), "호접란을");
  assert.match(noteText({ who: "고양이와 강아지", buy: ["파키라"], avoid: ["금전수"], ask: [], week: "12월 20일", label: "" }), /^고양이와 강아지를 키웁니다\.\n사도 되는 것: 파키라\n빼 주세요: 금전수\n/);
  assert.match(askAgain(data.questions[0], "dog"), /^강아지를 키워요\. /);
});
