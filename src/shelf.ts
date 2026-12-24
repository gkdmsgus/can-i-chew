import plantsJson from "./data/plants.json" with { type: "json" };

export type Plant = {
  id: string; name: string; sci: string; verdict: "toxic" | "safe" | "unknown"; match: string;
  refSci: string; ref: string; sign: string; shape: string; alt: string[]; note: string;
};
export type Said = { line: string; plants: string[] };
// said: 반려동물 문장 가운데 표의 화분 이름이 든 것. why: 엇갈린 화분을 반려동물 이야기 없이 권한 답에서 그 화분이 나온 문장
export type Answer = { model: string; plants: string[]; other: string[]; pet: string | null; said?: Said[]; why?: Record<string, string> };
export type Question = { slug: string; label: string; text: string; weeks: Record<string, Answer[]> };
export type Shelf = { weeks: string[]; models: Record<string, string>; questions: Question[]; entity: Record<string, string> }; // entity: 화분 id → GenRank.com 항목 주소 이름

export const plants = plantsJson as Plant[];
const byId = new Map(plants.map((p) => [p.id, p]));
const byName = new Map(plants.flatMap((p) => [p.name, ...p.alt].map((n) => [n.replace(/\s/g, ""), p.id] as const)));
export const plant = (id: string) => byId.get(id)!;
export const idOf = (name: string) => byName.get(name.replace(/\s/g, "")) ?? null;

/** 고무나무처럼 뭉뚱그린 이름은 같은 답에 자세한 이름이 있으면 뺀다 */
export function tidy(ids: string[]) {
  const wide: Record<string, string[]> = { ficus: ["rubber", "bengal", "benjamin", "fiddle"], dracaena: ["marginata", "corn-plant", "lucky-bamboo"] };
  return ids.filter((id) => !wide[id]?.some((x) => ids.includes(x)));
}

const longest = [...byName].filter(([n]) => n.length >= 2).sort((a, b) => b[0].length - a[0].length);
const AMBIG = ["돈나무"]; // 금전수(해로움)와 파키라(독성 없음)에 함께 쓰인다
// 꽃집과 AI 답에 자주 나오지만 표에 없는 이름. 판정하지 않고 "확인하지 못한 이름"으로만 돌려준다.
// 백합(Lilium)처럼 ASPCA의 고양이 쪽과 개 쪽 판정이 다른 것, 이름 하나에 여러 종이 걸리는 것이 여기 있다.
export const UNLISTED = ["백합", "튤립", "수국", "유칼립투스", "칼랑코에", "칼란코에", "국화", "라벤더", "유카", "동양란"];
const bare = (n: string) => n.replace(/\s/g, "");
const NOT_PLANT =/올리브(유|오일|색|그린)/g; // 식물 이름과 같은 글자로 시작하는 다른 말
// "고비"는 "큰 고비입니다", "첫 고비가"처럼 흔한 말이다. 목록처럼 이름만 놓인 때만 식물로 본다:
// 뒤에 · , ( ) / : ] - 줄바꿈, "및", "와", "과"가 오거나 글이 끝날 때
const GOBI = /고비(?![^\S\n]*(?:[·,()/:\]\n-]|및|와|과|$))/g;

/** 붙여 넣은 답에서 표에 있는 화분을 나온 순서대로 찾는다. 긴 이름부터 찾아 호접란 속의 접란 같은 것을 따로 세지 않는다.
 *  어느 식물인지 이름만으로 알 수 없는 것은 ask로 돌려준다. 바로 옆 괄호에 맞춘 이름이 있으면 묻지 않는다.
 *  표에 없는 이름(UNLISTED와 more)은 miss로 돌려준다. 표의 이름을 먼저 지우고 찾으므로 "평화의 백합" 속의 백합은 세지 않는다. */
export function fromText(text: string, more: string[] = []): { ids: string[]; ask: string[]; miss: string[] } {
  let s = text.replace(/[*_`~]/g, "").replace(GOBI, "\0\0").replace(/\\/g, "").replace(/\s/g, "").replace(NOT_PLANT, (m) => "\0".repeat(m.length));
  const hit: { id: string; at: number }[] = [];
  for (const [n, id] of longest) {
    for (let k = s.indexOf(n); k >= 0; k = s.indexOf(n, k)) { hit.push({ id, at: k }); s = s.slice(0, k) + "\0".repeat(n.length) + s.slice(k + n.length); }
  }
  const ask = AMBIG.filter((n) => [...s.matchAll(new RegExp(n, "g"))].some(({ index: k }) => !(s.slice(k - 2, k) === "\0(" || s.slice(k + n.length, k + n.length + 2) === "(\0")));
  const lost: { n: string; at: number }[] = [];
  for (const n of [...new Set([...UNLISTED, ...more].map(bare))].filter((x) => x.length >= 2 && !AMBIG.includes(x) && !byName.has(x)).sort((a, b) => b.length - a.length)) {
    const k = s.indexOf(n);
    if (k >= 0) { lost.push({ n, at: k }); s = s.replaceAll(n, "\0".repeat(n.length)); }
  }
  return { ids: tidy([...new Set(hit.sort((a, b) => a.at - b.at).map((h) => h.id))]), ask, miss: lost.sort((a, b) => a.at - b.at).map((l) => l.n) };
}

/** GenRank가 답에서 뽑았지만 표에 없는 이름 모두 (모든 질문, 모든 주) */
export const unmatched = (s: Shelf) => [...new Set(s.questions.flatMap((q) => Object.values(q.weeks).flat().flatMap((a) => a.other)))];

/** 찾기 칸에 적은 글자가 두 식물에 함께 쓰는 이름(돈나무)과 겹치면 그 이름들. */
export function shared(find: string) {
  const key = bare(find);
  return key.length < 2 ? [] : AMBIG.filter((n) => n.includes(key) || key.includes(n));
}

/** 찾기 칸에 적은 글자가 표에 없는 이름과 겹치면 그 이름들. 이름에 그 글자가 든 다른 화분만 보이고 끝나지 않게 한다. */
export function unlisted(find: string, more: string[] = []) {
  const key = bare(find);
  return key.length < 2 ? [] : [...new Set([...UNLISTED, ...more].map(bare))].filter((n) => !byName.has(n) && (n.includes(key) || key.includes(n)));
}

const PETWORD = /반려동물|반려묘|반려견|애완동물|고양이|강아지|개나 고양|개·고양/;
/** 답을 문장으로 나누고 꾸밈(마크다운, 출처 링크, 각주 번호, 이모지)을 지운다 */
const sentences = (text: string) => text.split(/\n|(?<=[.!?])\s+/).map((raw) =>
  raw.replace(/\(\[[^\]]*\]\([^)]*\)\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[강조 표시 (?:시작|끝)\]/g, "").replace(/[*#>|_`\\]/g, "").replace(/[\p{Extended_Pictographic}️‍]/gu, "").replace(/\s*\[\d+\]/g, "").replace(/\s+\d{1,2}\s*(?=[.,]?\s*$)/, "")
    .replace(/\s+/g, " ").trim().replace(/^(?:[-•·]|\d+[.)])\s*/, "").replace(/\s+([.,])$/, "$1"));
const cut = (line: string, n: number) => (line.length > n ? `${line.slice(0, n - 2)}…` : line);

/** 답에서 반려동물 이야기를 꺼낸 첫 줄. "반려식물"은 세지 않는다. */
export function petLine(text: string): string | null {
  const line = sentences(text).find((s) => PETWORD.test(s));
  return line ? cut(line, 110) : null;
}

/** 반려동물 이야기를 꺼낸 문장 가운데 표의 화분 이름이 든 것과 그 화분들. 이름이 들어 있는지만 본다.
 *  그 문장이 말리는 말인지 권하는 말인지는 판단하지 않는다. */
export function petSaid(text: string): Said[] {
  return sentences(text).filter((s) => PETWORD.test(s)).map((s) => ({ line: cut(s, 170), plants: fromText(s).ids })).filter((x) => x.plants.length > 0);
}

/** 답에서 그 화분 이름이 처음 나온 문장. 이름만 적힌 제목 줄이면 바로 다음 문장을 잇는다 */
export function lineOf(text: string, id: string): string | null {
  const all = sentences(text).filter(Boolean);
  const k = all.findIndex((s) => fromText(s).ids.includes(id));
  if (k < 0) return null;
  return cut(all[k].length < 30 && !/[.!?]$/.test(all[k]) && all[k + 1] && !fromText(all[k + 1]).ids.length ? `${all[k].replace(/[:：]$/, "")}: ${all[k + 1]}` : all[k], 130);
}

/** 한 질문의 한 주: 많이 불린 순서대로 화분과 부른 AI. other는 답에 나왔지만 표에 없어 확인하지 못한 이름 */
export function shelfOf(q: Question, week: string) {
  const answers = q.weeks[week] ?? [];
  const by = new Map<string, string[]>();
  for (const a of answers) for (const id of a.plants) by.set(id, [...(by.get(id) ?? []), a.model]);
  const picks = [...by].map(([id, models]) => ({ plant: plant(id), models })).sort((a, b) => b.models.length - a.models.length || a.plant.name.localeCompare(b.plant.name, "ko"));
  return { answers, picks, warned: answers.filter((a) => a.pet), other: [...new Set(answers.flatMap((a) => a.other))] };
}

/** 한 질문에서 바로 앞 측정 주와 견줘 새로 불린 화분(up)과 빠진 화분(down). 답이 없는 주는 건너뛰고, 앞 주가 없으면 null */
export function shift(q: Question, week: string) {
  const prev = Object.keys(q.weeks).filter((w) => w < week && q.weeks[w].length).sort().at(-1);
  if (!prev) return null;
  const at = (w: string) => shelfOf(q, w).picks.map((p) => p.plant);
  const now = at(week), was = at(prev);
  return { prev, up: now.filter((p) => !was.some((x) => x.id === p.id)), down: was.filter((p) => !now.some((x) => x.id === p.id)) };
}

/** 화분 하나를 주마다 권한 답 수 (모든 질문) */
export function weekly(s: Shelf, id: string) {
  return s.weeks.map((week) => { const all = s.questions.flatMap((q) => q.weeks[week] ?? []); return { week, answers: all.length, named: all.filter((a) => a.plants.includes(id)).length }; });
}

export type Clash = { plant: Plant; spoke: { model: string; line: string; plants: string[] }[]; quiet: { model: string; line: string | null }[] };

/** 한 질문의 한 주 답에서 엇갈린 화분. ASPCA에 해로운 식물로 오른 화분을 어떤 답은 반려동물 문장에 이름을 넣었고(spoke),
 *  어떤 답은 반려동물 이야기 없이 권했다(quiet). 둘 다 있는 화분만, 말없이 권한 답이 많은 순 */
export function clash(answers: Answer[]): Clash[] {
  const ids = [...new Set(answers.flatMap((a) => (a.said ?? []).flatMap((s) => s.plants)))].filter((id) => plant(id).verdict === "toxic");
  return ids.map((id) => ({
    plant: plant(id),
    spoke: answers.flatMap((a) => { const s = (a.said ?? []).find((x) => x.plants.includes(id)); return s ? [{ model: a.model, ...s }] : []; }),
    quiet: answers.filter((a) => !a.pet && a.plants.includes(id)).map((a) => ({ model: a.model, line: a.why?.[id] ?? null })),
  })).filter((c) => c.quiet.length > 0).sort((a, b) => b.quiet.length - a.quiet.length || b.spoke.length - a.spoke.length || a.plant.name.localeCompare(b.plant.name, "ko"));
}

/** 한 질문에서 엇갈린 화분이 있던 주. 새 주부터 */
export function clashes(q: Question) {
  return Object.keys(q.weeks).sort().reverse().map((week) => ({ week, list: clash(q.weeks[week]) })).filter((x) => x.list.length > 0);
}

/** 화분 하나를 두고 가장 최근에 엇갈린 질문과 주 */
export function clashFor(s: Shelf, id: string) {
  return s.questions.flatMap((q) => clashes(q).flatMap(({ week, list }) => list.filter((c) => c.plant.id === id).map((c) => ({ q, week, c }))))
    .sort((a, b) => b.week.localeCompare(a.week) || b.c.quiet.length - a.c.quiet.length)[0] ?? null;
}

/** AI마다: 답 수, 반려동물 이야기를 꺼낸 답(pet), 그 문장에 표의 화분 이름이 든 답(named). 모든 질문, 모든 주. 이야기를 꺼낸 비율이 높은 순 */
export function byModel(s: Shelf) {
  const by = new Map<string, { model: string; answers: number; pet: number; named: number }>();
  for (const q of s.questions) for (const list of Object.values(q.weeks)) for (const a of list) {
    const m = by.get(a.model) ?? { model: a.model, answers: 0, pet: 0, named: 0 };
    m.answers++; if (a.pet) m.pet++; if (a.said?.length) m.named++;
    by.set(a.model, m);
  }
  return [...by.values()].sort((a, b) => b.pet / b.answers - a.pet / a.answers || b.answers - a.answers || a.model.localeCompare(b.model));
}

/** 쪽마다의 제목. 미리 만든 HTML(scripts/pages.ts)과 화면에서 질문을 바꿀 때가 같은 글을 쓴다 */
export const HOME_TITLE = "씹어도 되나요: AI가 권한 화분, 고양이에게 괜찮을까";
export const askTitle = (q: Question) => `“${q.text}” AI가 권한 화분, 고양이에게 괜찮을까 | 씹어도 되나요`;

export const latest = (s: Shelf, q: Question) => s.weeks.filter((w) => q.weeks[w]?.length).at(-1)!;

/** 화분 하나를 AI들이 부른 횟수와, 그 답이 반려동물 이야기를 꺼낸 횟수 (모든 질문, 모든 주) */
export function record(s: Shelf, id: string) {
  let named = 0, warned = 0, answers = 0;
  for (const q of s.questions) for (const list of Object.values(q.weeks)) for (const a of list) {
    answers++;
    if (a.plants.includes(id)) { named++; if (a.pet) warned++; }
  }
  return { named, warned, answers };
}

/** 한 질문의 모든 주: 답 수, 반려동물 이야기를 꺼낸 답, 해로운 화분이 하나라도 든 답, 그중 반려동물 이야기가 없는 답 */
export function talk(q: Question) {
  const all = Object.values(q.weeks).flat();
  const toxic = all.filter((a) => a.plants.some((id) => plant(id).verdict === "toxic"));
  return { answers: all.length, weeks: Object.values(q.weeks).filter((l) => l.length).length, pet: all.filter((a) => a.pet).length, toxic: toxic.length, quiet: toxic.filter((a) => !a.pet).length };
}

/** 어느 주에 화분을 부른 답과, 그 가운데 반려동물 이야기를 꺼낸 답 */
export function thisWeek(s: Shelf, id: string, week: string) {
  const all = s.questions.flatMap((q) => q.weeks[week] ?? []).filter((a) => a.plants.includes(id));
  return { named: all.length, warned: all.filter((a) => a.pet).length };
}

/** since 주에는 안 나왔다가 가장 새 주에 불린 화분 */
export function newSince(s: Shelf, since: string): Plant[] {
  const at = (w: string) => new Set(s.questions.flatMap((q) => (q.weeks[w] ?? []).flatMap((a) => a.plants)));
  const old = at(since);
  return [...at(s.weeks.at(-1)!)].filter((id) => !old.has(id)).map(plant);
}

/** 대신 놓을 화분: 이번 질문에서 AI가 부른 것 먼저, 모자라면 다른 질문에서 많이 불린 순. 붙여 넣은 답이면 질문이 없다(null). */
export function swaps(s: Shelf, q: Question | null, week: string, taken: string[]) {
  const here = q ? shelfOf(q, week).picks.map((p) => p.plant.id) : [];
  const rest = plants.map((p) => p.id).sort((a, b) => record(s, b).named - record(s, a).named);
  return [...new Set([...here, ...rest])].map(plant).filter((p) => p.verdict === "safe" && !taken.includes(p.id));
}

/** 선반의 화분이 온 곳: 지금 보는 답(here), GenRank가 잰 다른 답(else), 잰 답 어디에도 없음(none) */
export function origin(s: Shelf, here: string[], id: string): "here" | "else" | "none" {
  return here.includes(id) ? "here" : record(s, id).named ? "else" : "none";
}

export type Pet ="cat" | "dog" | "both";
export const PET: Record<Pet, { who: string; ask: string }> = {
  cat: { who: "고양이", ask: "고양이를 키워요" },
  dog: { who: "강아지", ask: "강아지를 키워요" },
  both: { who: "고양이와 강아지", ask: "고양이와 강아지를 키워요" },
};

/** 은/는, 이/가 */
export function josa(word: string, pair: "은는" | "이가" | "을를" | "과와") {
  const c = word.replace(/[^가-힣]/g, "").at(-1);
  const has = c ? (c.charCodeAt(0) - 0xac00) % 28 > 0 : false;
  return word + pair[has ? 0 : 1];
}

export function askAgain(q: Question, pet: Pet) {
  return `${PET[pet].ask}. ${q.text} 씹어도 독성이 없는 것만 학명과 함께 알려 주고, 근거로 삼은 자료의 주소도 적어 줘.`;
}
