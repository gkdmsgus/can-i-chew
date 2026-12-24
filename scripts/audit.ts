// 빌드해서 나온 모든 페이지를 점검한다. 하나라도 이상하면 실패한다.
import { existsSync, globSync, readFileSync } from "node:fs";

const BASE = "/can-i-chew/", SITE = `https://gkdmsgus.github.io${BASE}`;
const pages = globSync("dist/**/index.html").map((p) => p.replaceAll("\\", "/"));
const bad: string[] = [];
const seen = new Map<string, string>();
const entity = JSON.parse(readFileSync("src/data/shelf.json", "utf8")).entity as Record<string, string>;
for (const p of pages) {
  const t = readFileSync(p, "utf8"), no = (why: string) => bad.push(`${p}: ${why}`);
  const pick = (re: RegExp) => t.match(re)?.[1] ?? "";
  for (const [what, v] of [["제목", pick(/<title>(.*?)<\/title>/)], ["설명", pick(/name="description" content="(.*?)"/)]]) {
    if (!v) no(`${what} 없음`);
    else if (seen.has(what + v)) no(`${what}이 ${seen.get(what + v)}와 같음`);
    seen.set(what + v, p);
  }
  const og = pick(/og:image" content="(.*?)"/);
  if (!og.startsWith(SITE) || !existsSync(`dist/${og.slice(SITE.length)}`)) no(`공유 그림 없음 ${og}`);
  // 화분 쪽은 저마다 그 화분의 공유 그림을 쓴다
  const id = p.match(/^dist\/p\/([^/]+)\//)?.[1];
  if (id && og !== `${SITE}og/p/${id}.png`) no(`화분 쪽 공유 그림이 그 화분 것이 아님 ${og}`);
  // GenRank.com에 항목 쪽이 있는 화분은 그 쪽으로 가는 링크가 첫 HTML에 있다
  if (id && entity[id] && !t.includes(`href="https://www.genrank.com/ko-kr/e/${encodeURIComponent(entity[id])}"`)) no("GenRank 항목 링크 없음");
  // 첫 화면과 질문 쪽: 고양이를 올려보내기 전의 첫 HTML에도 화분마다의 판정과 GenRank.com 항목 링크가 글로 있다
  if (!id) {
    const plain = t.match(/<details class="plain">([\s\S]*?)<\/details>/)?.[1] ?? "";
    const rows = [...plain.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    if (rows.length < 4) no(`글로 보는 선반이 ${rows.length}줄뿐`);
    for (const li of rows) {
      const pid = li.match(/href="\/can-i-chew\/p\/([^/]+)\/"/)?.[1] ?? "";
      if (!/해로워요|괜찮아요|몰라요/.test(li)) no(`글로 보는 선반에 판정 없음: ${pid}`);
      if (entity[pid] && !li.includes(`href="https://www.genrank.com/ko-kr/e/${encodeURIComponent(entity[pid])}"`)) no(`글로 보는 선반에 GenRank 항목 링크 없음: ${pid}`);
    }
    if (!/\d+월 \d+일 주 답과 (달라진 것|같은 화분)/.test(t.replace(/<!-- -->/g, ""))) no("지난 측정 주와 견준 줄 없음");
    // 엇갈린 화분: 문장 둘 옆에 측정 주와 GenRank 질문 링크, 문장에 나온 화분마다의 판정, AI마다 센 줄이 첫 HTML에 있다
    const clash = (t.match(/<section class="clash" id="clash">([\s\S]*?)<\/section>/)?.[1] ?? "").replace(/<!-- -->/g, "");
    if (!clash) no("엇갈린 화분 자리 없음");
    else {
      if (!/href="https:\/\/www\.genrank\.com\/ko-kr\/q\/[^"]+"/.test(clash) || !/\d+월 \d+일 주/.test(clash)) no("엇갈린 화분 옆에 주나 GenRank 링크 없음");
      if (clash.includes('<div class="pair">') && (clash.match(/<blockquote>/g)?.length !== 2 || !/이 문장에 나온 화분: [\s\S]*?(해로워요|괜찮아요|몰라요)/.test(clash))) no("엇갈린 문장 둘이나 판정 없음");
      if ((clash.match(/답 \d+개 중 \d+개/g)?.length ?? 0) < 4) no("AI마다 센 줄 없음");
    }
  }
  if (pick(/rel="canonical" href="(.*?)"/) !== SITE + p.slice(5, -10)) no("대표 주소가 다름");
  const text = t.slice(t.indexOf('<div id="root">')).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  if (text.length < 300) no(`첫 HTML의 글이 ${text.length}자뿐`);
  if (/undefined|NaN|\[object/.test(text)) no("깨진 글자");
  if (!/https:\/\/www\.genrank\.com\/ko-kr\/q\//.test(t) && !/최근 \d+주 답에서는 나오지 않았습니다/.test(t)) no("GenRank 질문 링크 없음");
  if (/noindex/.test(t)) no("검색을 막음");
  // AI 답에서 옮긴 문장 옆에는 어느 주, 어느 질문인지와 GenRank 질문 링크가 있다
  for (const [, li] of (t.match(/<ul class="quotes">([\s\S]*?)<\/ul>/)?.[1] ?? "").matchAll(/<li>([\s\S]*?)<\/li>/g)) {
    const plain = li.replace(/<!-- -->/g, "");
    if (!/href="https:\/\/www\.genrank\.com\/ko-kr\/q\/[^"]+"/.test(li) || !/\d+월 \d+일 주/.test(plain)) no(`인용문 옆에 주나 GenRank 링크 없음: ${plain.replace(/<[^>]+>/g, "").slice(0, 40)}`);
  }
  for (const [, h] of t.matchAll(/(?:href|src)="(\/can-i-chew\/[^"#?]*)/g)) {
    const f = `dist/${decodeURIComponent(h.slice(BASE.length))}`;
    if (!existsSync(f.endsWith("/") ? `${f}index.html` : f)) no(`끊긴 링크 ${h}`);
  }
}
// 없는 주소에 나오는 쪽: 검색에 올리지 않고, 무엇이 없는지 말하고, 화분을 찾을 수 있다
const gone = existsSync("dist/404.html") ? readFileSync("dist/404.html", "utf8") : "";
if (!gone) bad.push("dist/404.html 없음");
else {
  if (!/name="robots" content="noindex"/.test(gone)) bad.push("404.html: 검색을 막지 않음");
  if (!/찾는 쪽이 없습니다/.test(gone) || !/aria-label="화분 이름 찾기"/.test(gone) || (gone.match(/href="\/can-i-chew\/p\//g)?.length ?? 0) < 10) bad.push("404.html: 안내나 화분 찾기 없음");
  for (const [, h] of gone.matchAll(/(?:href|src)="(\/can-i-chew\/[^"#?]*)/g)) {
    const f = `dist/${decodeURIComponent(h.slice(BASE.length))}`;
    if (!existsSync(f.endsWith("/") ? `${f}index.html` : f)) bad.push(`404.html: 끊긴 링크 ${h}`);
  }
}
if (pages.length < 50) bad.push(`페이지가 ${pages.length}개뿐`);
const map = readFileSync("dist/sitemap.xml", "utf8").match(/<loc>/g)?.length ?? 0;
if (map !== pages.length) bad.push(`사이트맵 ${map}개, 페이지 ${pages.length}개`);
for (const f of globSync("dist/assets/*.js")) if (/api\/v2|Bearer |GENRANK/.test(readFileSync(f, "utf8"))) bad.push(`${f}: 화면 코드에 API 흔적`);
if (bad.length) { console.error(`이상 ${bad.length}건\n${bad.slice(0, 20).join("\n")}`); process.exit(1); }
console.log(`페이지 ${pages.length}개 점검, 이상 없음`);
