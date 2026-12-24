import plantsJson from "./data/plants.json" with { type: "json" };

export type Verdict = "toxic" | "safe" | "unknown";
// cat은 ASPCA 고양이 목록, dog는 개 목록의 판정. verdict는 둘을 함께 키울 때의 판정으로, 한쪽이라도 해로우면 해로움이다
export type Plant = {
  id: string; name: string; sci: string; verdict: Verdict; cat: Verdict; dog: Verdict; match: string;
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

export type Pet ="cat" | "dog" | "both";
/** 고른 동물에게의 판정. 고양이는 고양이 목록, 강아지는 개 목록, 둘 다는 한쪽이라도 해로우면 해로움 */
export const verdictOf = (p: Plant, pet: Pet): Verdict => (pet === "both" ? p.verdict : p[pet]);
/** 두 목록의 판정이 다른 식물(백합, 원추리)에서 해로운 쪽 동물. 같으면 null */
export const onlyFor = (p: Plant): "cat" | "dog" | null => (p.cat === p.dog ? null : p.cat === "toxic" ? "cat" : p.dog === "toxic" ? "dog" : null);

/** 고무나무처럼 뭉뚱그린 이름은 같은 답에 자세한 이름이 있으면 뺀다 */
export function tidy(ids: string[]) {
  const wide: Record<string, string[]> = { ficus: ["rubber", "bengal", "benjamin", "fiddle"], dracaena: ["marginata", "corn-plant", "lucky-bamboo"] };
  return ids.filter((id) => !wide[id]?.some((x) => ids.includes(x)));
}

const AMBIG = ["돈나무"]; // 금전수(해로움)와 파키라(독성 없음)에 함께 쓰인다
// 꽃집과 AI 답에 자주 나오지만 표에 없는 이름. 판정하지 않고 "확인하지 못한 이름"으로만 돌려준다.
// 표의 이름이 들어 있지만 다른 식물인 것(사막의 장미, 장미허브, 튤립나무, 수레국화)도 여기 둬서 표의 화분으로 잘못 맞추지 않는다.
export const UNLISTED = ["동양란", "프리지아", "카네이션", "안개꽃", "해바라기", "거베라", "작약", "수선화", "히아신스", "라넌큘러스", "리시안셔스", "아마릴리스", "포인세티아", "시클라멘", "베고니아", "제라늄", "로즈마리", "틸란드시아", "철쭉", "동백", "은방울꽃",
  "사막의 장미", "사막장미", "장미허브", "크리스마스로즈", "튤립나무", "백합나무", "수레국화"];
const bare = (n: string) => n.replace(/\s/g, "");
// 식물 이름과 같은 글자로 시작하는 다른 말. 장미과, 국화과, "백합과 식물"은 과 이름이지 그 꽃이 아니다
const NOT_PLANT = /올리브\s*(유|오일|색|그린)|(장미|국화)과|백합과(?=\s*(?:식물|에\s*속|의|다년|여러해|입니다|이며))|장미(색|빛)|장밋빛|국화차/g;
// "고비"는 "큰 고비입니다", "첫 고비가"처럼 흔한 말이다. 목록처럼 이름만 놓인 때만 식물로 본다:
// 뒤에 · , ( ) / : ] - 줄바꿈, "및", "와", "과"가 오거나 글이 끝날 때
const GOBI = /고비(?![^\S\n]*(?:[·,()/:\]\n-]|및|와|과|$))/g;
const outside = (more: string[]) => [...new Set([...UNLISTED, ...more].map(bare))].filter((x) => x.length >= 2 && !AMBIG.includes(x) && !byName.has(x));

/** 붙여 넣은 답에서 표에 있는 화분을 나온 순서대로 찾는다. 긴 이름부터 찾아 호접란 속의 접란 같은 것을 따로 세지 않는다.
 *  어느 식물인지 이름만으로 알 수 없는 것은 ask로 돌려준다. 바로 옆 괄호에 맞춘 이름이 있으면 묻지 않는다.
 *  표에 없는 이름(UNLISTED와 more)은 miss로 돌려준다. 표의 이름과 표 밖 이름을 한데 놓고 긴 것부터 찾으므로
 *  "평화의 백합" 속의 백합이나 "사막의 장미" 속의 장미는 따로 세지 않는다.
 *  maybe는 어느 쪽에도 없지만 식물 이름으로 보이는 말이다(guess). 조용히 빠지지 않게 miss와 함께 보인다. */
export function fromText(text: string, more: string[] = []): { ids: string[]; ask: string[]; miss: string[]; maybe: string[] } {
  let s = text.replace(/[*_`~]/g, "").replace(GOBI, "\0\0").replace(/\\/g, "").replace(NOT_PLANT, (m) => "\0".repeat(m.length)).replace(/\s/g, "");
  const hit: { id: string; at: number }[] = [], lost: { n: string; at: number }[] = [];
  const all = [...[...byName].filter(([n]) => n.length >= 2), ...outside(more).map((n) => [n, null] as const)].sort((a, b) => b[0].length - a[0].length);
  for (const [n, id] of all) {
    for (let k = s.indexOf(n); k >= 0; k = s.indexOf(n, k)) {
      if (id) hit.push({ id, at: k }); else if (!lost.some((l) => l.n === n)) lost.push({ n, at: k });
      s = s.slice(0, k) + "\0".repeat(n.length) + s.slice(k + n.length);
    }
  }
  const ask = AMBIG.filter((n) => [...s.matchAll(new RegExp(n, "g"))].some(({ index: k }) => !(s.slice(k - 2, k) === "\0(" || s.slice(k + n.length, k + n.length + 2) === "(\0")));
  const miss = lost.sort((a, b) => a.at - b.at).map((l) => l.n);
  return { ids: tidy([...new Set(hit.sort((a, b) => a.at - b.at).map((h) => h.id))]), ask, miss, maybe: guess(text, more) };
}

// 식물 이름이 아닌 흔한 말. 목록의 머리말이나 늘어놓은 말에서 식물 이름으로 잘못 집지 않는다
const COMMON = new Set("식물 화분 꽃 나무 관엽식물 공기정화식물 반려식물 다육식물 허브 꽃다발 생화 조화 물주기 물 햇빛 빛 온도 습도 통풍 흙 비료 분갈이 장점 단점 특징 관리 관리법 주의 주의사항 팁 참고 위치 환경 난이도 가격 추천 이유 효과 꽃말 의미 크기 장소 거실 침실 베란다 사무실 욕실 주방 초보자 선물 개업 집들이 고양이 강아지 반려동물 반려묘 반려견 아이 그리고 또는 혹은 특히 또한 다만 하지만 그래서 대표적으로 기타 요약 결론 정리 마무리".split(" "));
const TAIL = /(?:입니다|이에요|예요|이며|으로|[을를은는가도])$/;
const NAMEY = /^[가-힣]{3,10}$/, VERBY = /(?:[고며면서게지다요죠한된인할해히적운기것수등들만데때의에로]|하는|있는|같은|에는|로는|에서|에게|까지|부터|처럼|보다|상징|제거|효과|정화|배출|스타일|체크|카드|문구|여부|대비|중시|가스|가능성|[용성류실])$/;
const PLANTY = /(?:나무|야자|고사리|선인장|난초|덩굴|릴리|아이비|플랜트)$/; // 식물 이름에 흔한 끝말
const KNOWN = "\u0001", NOPE = "\u0002";

/** 표에도 표 밖 이름에도 없지만 식물 이름으로 보이는 말. 글을 다 읽어 내지는 못하므로 세 가지 자리만 본다.
 *  (1) 이미 아는 식물 이름 바로 옆에 쉼표, 와, 과, 및으로 나란히 놓인 세 글자 이상의 말: "튤립, 스토크를 추천"의 스토크.
 *      "금전수: 재물, 번영"처럼 이름 뒤에 다른 말이 붙은 자리의 옆은 보지 않는다
 *  (2) 목록의 머리말 가운데 아는 식물 이름이 둘 이상이고 절반을 넘을 때, 나머지 머리말: "1. 산세베리아: … 2. 용신목: …"의 용신목
 *  (3) 나무, 야자, 고사리처럼 식물 이름에 흔한 끝말로 끝나는 말: 황칠나무, 공작고사리 */
export function guess(text: string, more: string[] = []): string[] {
  const known = [...new Set([...plants.flatMap((p) => [p.name, ...p.alt]), ...byName.keys(), ...UNLISTED, ...more, ...outside(more), ...AMBIG])].filter((n) => n.length >= 2).sort((a, b) => b.length - a.length);
  const mask = (t: string) => known.reduce((x, n) => x.replaceAll(n, KNOWN), t.replace(/[*_`~\\]/g, "").replace(NOT_PLANT, NOPE));
  const ok = (w: string) => NAMEY.test(w) && !COMMON.has(w) && !VERBY.test(w);
  const word = (w: string) => w.replace(/^[“”"'‘’([{<]+|[“”"'‘’)\]}>.!?:;]+$/g, "");
  const out: string[] = [], lines = text.split(/\n/);
  // (2) 목록의 머리말
  const heads = lines.map((l) => l.replace(/[*_`~\\]/g, "").match(/^\s*(?:[-•·]|\d+[.)])\s*([^:：()\[\]–—,-]{2,16}?)\s*(?:[:：(–—]|\s-\s|$)/)?.[1]?.trim() ?? "").filter(Boolean);
  if (heads.filter((h) => mask(h).trim() === KNOWN).length * 2 >= Math.max(heads.length, 4)) for (const h of heads) {
    const m = mask(h), words = h.split(/\s+/);
    if (!m.includes(KNOWN) && !m.includes(NOPE) && words.length <= 2 && !words.some((x) => COMMON.has(x)) && ok(bare(h))) out.push(bare(h));
  }
  for (const raw of lines.flatMap((l) => l.split(/(?<=[.!?])\s+/))) {
    const m = mask(raw);
    // (3) 식물 이름에 흔한 끝말
    for (const w of m.split(/[^가-힣]+/)) for (const x of [w, w.replace(TAIL, ""), w.replace(/(?:와|과|이랑|랑|하고|에|의|로)$/, "")]) if (PLANTY.test(x) && ok(x)) { out.push(x); break; }
    // (1) 아는 이름 바로 옆에 나란히 놓인 말
    if (!m.includes(KNOWN)) continue;
    const parts = m.split(/\s*[,、·/]\s*|\s+(?:및|그리고)\s+|(?<=[가-힣\u0001])(?:와|과|이랑|랑|하고)\s+/);
    parts.forEach((part, i) => {
      const words = part.trim().split(/\s+/).map(word).filter(Boolean), last = i === parts.length - 1;
      if (parts.length < 2 || !words.length || part.includes(KNOWN) || part.includes(NOPE)) return;
      const before = parts[i - 1]?.trim() ?? "", after = parts[i + 1]?.trim() ?? "";
      if (!(before.endsWith(KNOWN) || /^\u0001(?:[가-힣]{0,2})?(?:\s|$)/.test(after))) return;
      const cand = i === 0 ? words.at(-1)! : last ? words[0] : words.length === 1 ? words[0] : "";
      const w = last && words.length > 1 ? cand.replace(TAIL, "") : cand;
      if (last && words.length > 1 && w === cand) return; // 뒤에 말이 이어지는데 조사가 없으면 이름이 아니라 꾸미는 말이다
      if (ok(w)) out.push(w);
    });
  }
  return [...new Set(out)].filter((w) => !byName.has(w) && w !== "플랜트");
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
  return key.length < 2 ? [] : outside(more).filter((n) => n.includes(key) || key.includes(n));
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
export function clash(answers: Answer[], pet: Pet = "both"): Clash[] {
  const ids = [...new Set(answers.flatMap((a) => (a.said ?? []).flatMap((s) => s.plants)))].filter((id) => verdictOf(plant(id), pet) === "toxic");
  return ids.map((id) => ({
    plant: plant(id),
    spoke: answers.flatMap((a) => { const s = (a.said ?? []).find((x) => x.plants.includes(id)); return s ? [{ model: a.model, ...s }] : []; }),
    quiet: answers.filter((a) => !a.pet && a.plants.includes(id)).map((a) => ({ model: a.model, line: a.why?.[id] ?? null })),
  })).filter((c) => c.quiet.length > 0).sort((a, b) => b.quiet.length - a.quiet.length || b.spoke.length - a.spoke.length || a.plant.name.localeCompare(b.plant.name, "ko"));
}

/** 한 질문에서 엇갈린 화분이 있던 주. 새 주부터 */
export function clashes(q: Question, pet: Pet = "both") {
  return Object.keys(q.weeks).sort().reverse().map((week) => ({ week, list: clash(q.weeks[week], pet) })).filter((x) => x.list.length > 0);
}

/** 화분 하나를 두고 가장 최근에 엇갈린 질문과 주 */
export function clashFor(s: Shelf, id: string, pet: Pet = "both") {
  return s.questions.flatMap((q) => clashes(q, pet).flatMap(({ week, list }) => list.filter((c) => c.plant.id === id).map((c) => ({ q, week, c }))))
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
export const homeTitle = (pet: Pet = "cat") => `씹어도 되나요: AI가 권한 화분, ${PET[pet].who}에게 괜찮을까`;
export const askTitle = (q: Question, pet: Pet = "cat") => `“${q.text}” AI가 권한 화분, ${PET[pet].who}에게 괜찮을까 | 씹어도 되나요`;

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

/** 한 질문의 모든 주: 답 수, 반려동물 이야기를 꺼낸 답, 고른 동물에게 해로운 화분이 하나라도 든 답, 그중 반려동물 이야기가 없는 답 */
export function talk(q: Question, pet: Pet = "both") {
  const all = Object.values(q.weeks).flat();
  const toxic = all.filter((a) => a.plants.some((id) => verdictOf(plant(id), pet) === "toxic"));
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
export function swaps(s: Shelf, q: Question | null, week: string, taken: string[], pet: Pet = "both") {
  const here = q ? shelfOf(q, week).picks.map((p) => p.plant.id) : [];
  const rest = plants.map((p) => p.id).sort((a, b) => record(s, b).named - record(s, a).named);
  return [...new Set([...here, ...rest])].map(plant).filter((p) => verdictOf(p, pet) === "safe" && !taken.includes(p.id));
}

/** 선반의 화분이 온 곳: 지금 보는 답(here), GenRank가 잰 다른 답(else), 잰 답 어디에도 없음(none) */
export function origin(s: Shelf, here: string[], id: string): "here" | "else" | "none" {
  return here.includes(id) ? "here" : record(s, id).named ? "else" : "none";
}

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
