// 화면에 달린 바깥 링크가 정말 열리는지 하나씩 가 본다. 인터넷이 필요해서 커밋할 때는 돌지 않는다. 배포 전에 돌린다.
import { readFileSync } from "node:fs";
import { plants, type Shelf } from "../src/shelf.ts";

const data = JSON.parse(readFileSync("src/data/shelf.json", "utf8")) as Shelf;
const app = readFileSync("src/App.tsx", "utf8");
const form = app.match(/`(https:\/\/www\.genrank\.com\/[^`]*)\$\{q\.slug\}`/)?.[1];
const item = app.match(/`(https:\/\/www\.genrank\.com\/[^`$]*)\$\{encodeURIComponent\(data\.entity\[id\]\)\}`/)?.[1];
if (!form || !item) throw new Error("App.tsx에서 GenRank 질문 주소나 항목 주소를 찾지 못했습니다");
const urls = [...new Set([...data.questions.map((q) => form + q.slug), ...Object.values(data.entity).map((s) => item + encodeURIComponent(s)), ...plants.map((p) => p.ref).filter(Boolean), ...[...app.matchAll(/"(https:[^"]+)"/g)].map((m) => m[1])])];
const bad: string[] = [], shut: string[] = [];
async function visit(url: string) {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(20_000) }).catch((e: Error) => ({ status: 0, statusText: e.message }));
  if (r.status === 403 || r.status === 429) shut.push(`${r.status} ${url}`); // 자동 방문을 막는 곳. 브라우저로 직접 연다
  else if (r.status !== 200) bad.push(`${r.status} ${r.statusText} ${url}`);
}
for (let i = 0; i < urls.length; i += 4) await Promise.all(urls.slice(i, i + 4).map(visit));
console.log(`링크 ${urls.length}개, 열림 ${urls.length - bad.length - shut.length}개`);
if (shut.length) console.log(`직접 열어 볼 것 ${shut.length}개\n${shut.join("\n")}`);
if (bad.length) { console.error(`안 열림 ${bad.length}개\n${bad.join("\n")}`); process.exit(1); }
