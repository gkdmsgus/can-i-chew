import plantsJson from "./data/plants.json" with { type: "json" };

export type Plant = {
  id: string; name: string; sci: string; verdict: "toxic" | "safe" | "unknown"; match: string;
  refSci: string; ref: string; sign: string; shape: string; alt: string[]; note: string;
};
export type Answer = { model: string; plants: string[]; other: string[]; pet: string | null };
export type Question = { slug: string; label: string; text: string; weeks: Record<string, Answer[]> };
export type Shelf = { weeks: string[]; models: Record<string, string>; questions: Question[] };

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
const NOT_PLANT = /올리브(유|오일|색|그린)/g; // 식물 이름과 같은 글자로 시작하는 다른 말
// "고비"는 "큰 고비입니다", "첫 고비가"처럼 흔한 말이다. 목록처럼 이름만 놓인 때만 식물로 본다:
// 뒤에 · , ( ) / : ] - 줄바꿈, "및", "와", "과"가 오거나 글이 끝날 때
const GOBI = /고비(?![^\S\n]*(?:[·,()/:\]\n-]|및|와|과|$))/g;

/** 붙여 넣은 답에서 표에 있는 화분을 나온 순서대로 찾는다. 긴 이름부터 찾아 호접란 속의 접란 같은 것을 따로 세지 않는다.
 *  어느 식물인지 이름만으로 알 수 없는 것은 ask로 돌려준다. 바로 옆 괄호에 맞춘 이름이 있으면 묻지 않는다. */
export function fromText(text: string): { ids: string[]; ask: string[] } {
  let s = text.replace(/[*_`~]/g, "").replace(GOBI, "\0\0").replace(/\\/g, "").replace(/\s/g, "").replace(NOT_PLANT, (m) => "\0".repeat(m.length));
  const hit: { id: string; at: number }[] = [];
  for (const [n, id] of longest) {
    for (let k = s.indexOf(n); k >= 0; k = s.indexOf(n, k)) { hit.push({ id, at: k }); s = s.slice(0, k) + "\0".repeat(n.length) + s.slice(k + n.length); }
  }
  const ask = AMBIG.filter((n) => [...s.matchAll(new RegExp(n, "g"))].some(({ index: k }) => !(s.slice(k - 2, k) === "\0(" || s.slice(k + n.length, k + n.length + 2) === "(\0")));
  return { ids: tidy([...new Set(hit.sort((a, b) => a.at - b.at).map((h) => h.id))]), ask };
}

/** 답에서 반려동물 이야기를 꺼낸 첫 줄. "반려식물"은 세지 않는다. */
export function petLine(text: string): string | null {
  for (const raw of text.split(/\n|(?<=[.!?])\s+/)) {
    const line = raw.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*#>|_`]/g, "").replace(/\s*\[\d+\]/g, "").replace(/\s+\d{1,2}\s*(?=[.,]?\s*$)/, "")
      .replace(/\s+/g, " ").trim().replace(/^(?:[-•·]|\d+[.)])\s*/, "").replace(/\s+([.,])$/, "$1");
    if (/반려동물|반려묘|반려견|애완동물|고양이|강아지|개나 고양|개·고양/.test(line)) return line.length > 110 ? `${line.slice(0, 108)}…` : line;
  }
  return null;
}

/** 한 질문의 한 주: 많이 불린 순서대로 화분과 부른 AI */
export function shelfOf(q: Question, week: string) {
  const answers = q.weeks[week] ?? [];
  const by = new Map<string, string[]>();
  for (const a of answers) for (const id of a.plants) by.set(id, [...(by.get(id) ?? []), a.model]);
  const picks = [...by].map(([id, models]) => ({ plant: plant(id), models })).sort((a, b) => b.models.length - a.models.length || a.plant.name.localeCompare(b.plant.name, "ko"));
  return { answers, picks, warned: answers.filter((a) => a.pet) };
}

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

export type Pet = "cat" | "dog" | "both";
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
