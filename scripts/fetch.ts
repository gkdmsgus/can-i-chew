// GenRank에서 화분 질문의 최근 LAST주 답변을 받아 화면에 쓸 만큼만 남긴다. 키는 환경 변수에서만 읽는다.
// 받은 원문은 data/에 두고 저장소에는 올리지 않는다. 이미 받은 주는 다시 부르지 않는다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { clash, idOf, lineOf, petLine, petSaid, plant, tidy, type Answer, type Shelf } from "../src/shelf.ts";

export const QUESTIONS = [
  ["houseplants-easiest-care-ko", "쉬운 화분"],
  ["plants-best-general-2", "개업 선물"],
  ["plants-best-general-3", "거실 큰 화분"],
  ["plants-indoor-air-quality-ko", "공기 좋은 화분"],
] as const;
const SKIP = /꽃집|플라워|조화화분|숯|환기|환풍|공기청정|HEPA|필터|확인|오염원|플랫폼|받침대|명태|후드|^식물$|마사토|바크|펄라이트/; // 화분이 아닌 이름
type Raw = { question: { text: string }; models: { model_id: string; name: string }[]; responses?: { model_id: string; response_text: string | null; entities: { name: string; slug?: string }[] }[] };

const LAST = 9;
const sunday = (now: number, back: number) => {
  const d = new Date(now); // 측정 주는 일요일에 시작한다
  d.setUTCDate(d.getUTCDate() - d.getUTCDay() - back * 7);
  return d.toISOString().slice(0, 10);
};

async function get(slug: string, week: string): Promise<Raw | null> {
  const file = `data/${slug}.${week}.json`;
  if (existsSync(file)) { const j = JSON.parse(readFileSync(file, "utf8")); return j.responses ? j : null; }
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error("GENRANK_API_KEY가 없습니다");
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://www.genrank.com/api/v2/questions/${slug}/results?language=ko&week=${week}`, { headers: { Authorization: `Bearer ${key}` } });
    await new Promise((k) => setTimeout(k, r.status === 429 ? 30_000 : 2_100)); // 1분에 30번까지
    if (r.status === 404) return null; // 그 주에는 재지 않은 질문
    if (!r.ok) continue;
    mkdirSync("data", { recursive: true });
    const text = await r.text(); writeFileSync(file, text);
    return JSON.parse(text);
  }
  throw new Error(`받지 못했습니다: ${slug} ${week}`);
}

const missing = new Map<string, number>();
const slugs = new Map<string, Map<string, number>>(); // 화분 id → GenRank 항목 주소 이름과 나온 횟수
const weeks = Array.from({ length: LAST }, (_, i) => sunday(Date.now(), LAST - 1 - i));
const out: Shelf = { weeks: [], models: {}, questions: [], entity: {} };
for (const [slug, label] of QUESTIONS) {
  const q: Shelf["questions"][number] = { slug, label, text: "", weeks: {} };
  for (const week of weeks) {
    const raw = await get(slug, week);
    if (!raw?.responses) continue;
    q.text = raw.question.text;
    for (const m of raw.models) out.models[m.model_id] = m.name;
    q.weeks[week] = raw.responses.filter((r) => r.response_text).map((r): Answer => {
      const names = [...new Set(r.entities.map((e) => e.name))].filter((n) => !SKIP.test(n));
      const plants: string[] = [], other: string[] = [];
      for (const n of names) { const id = idOf(n); if (id) { if (!plants.includes(id)) plants.push(id); } else { other.push(n); missing.set(n, (missing.get(n) ?? 0) + 1); } }
      for (const e of r.entities) { const id = e.slug && !SKIP.test(e.name) ? idOf(e.name) : undefined; if (id && tidy(plants).includes(id)) { const m = slugs.get(id) ?? new Map(); m.set(e.slug!, (m.get(e.slug!) ?? 0) + 1); slugs.set(id, m); } }
      const said = petSaid(r.response_text!);
      return { model: r.model_id, plants: tidy(plants), other, pet: petLine(r.response_text!), ...(said.length ? { said } : {}) };
    });
    // 엇갈린 화분을 반려동물 이야기 없이 권한 답에는 그 화분이 나온 문장을 남긴다
    for (const c of clash(q.weeks[week])) for (const { model } of c.quiet) {
      const a = q.weeks[week].find((x) => x.model === model)!, line = lineOf(raw.responses.find((r) => r.model_id === model)!.response_text!, c.plant.id);
      if (line) a.why = { ...a.why, [c.plant.id]: line };
    }
  }
  if (Object.keys(q.weeks).length) out.questions.push(q);
}
const ours = (id: string, slug: string) => Number(slug.replace(/-/g, "") === plant(id).name.replace(/\s/g, "")); // 표의 이름과 같은 항목
for (const [id, m] of [...slugs].sort(([a], [b]) => a.localeCompare(b))) out.entity[id] = [...m].sort((a, b) => b[1] - a[1] || ours(id, b[0]) - ours(id, a[0]) || a[0].localeCompare(b[0]))[0][0]; // 가장 많이 나온 항목. 횟수가 같으면 표의 이름과 같은 쪽
out.weeks = weeks.filter((w) => out.questions.some((q) => q.weeks[w]?.length));
if (out.questions.length < QUESTIONS.length || out.weeks.length < 4) throw new Error("기록이 모자라 저장하지 않았습니다");
writeFileSync("src/data/shelf.json", JSON.stringify(out, null, 1) + "\n");
console.log(`질문 ${out.questions.length}개, ${out.weeks[0]} ~ ${out.weeks.at(-1)}`, "표에 없는 이름:", Object.fromEntries(missing));
