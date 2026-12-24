// 빌드가 끝난 뒤 첫 화면, 질문, 화분마다의 페이지를 HTML로 미리 만든다. 검색엔진과 공유 미리보기가 읽는다.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";
import type { Page } from "../src/App.tsx";
import { askTitle, homeTitle, latest, onlyFor, PET, plants, record, shelfOf, type Plant, type Shelf } from "../src/shelf.ts";

const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일`;

const BASE = "/can-i-chew/";
const SITE = `https://gkdmsgus.github.io${BASE}`;
const data = JSON.parse(readFileSync("src/data/shelf.json", "utf8")) as Shelf;
const shell = readFileSync("dist/index.html", "utf8");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const vite = await createServer({ base: BASE, cacheDir: "node_modules/.vite-pages", server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { default: App } = await vite.ssrLoadModule("/src/App.tsx");
const urls: string[] = [];

function write(path: string, page: Page, title: string, description: string, image: string) {
  const url = SITE + path;
  const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="씹어도 되나요" />
    <meta property="og:locale" content="ko_KR" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${SITE}og/${image}.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />`;
  const body = renderToString(createElement(App, { page }));
  const html = shell.replace(/<!--head-->[\s\S]*<!--\/head-->/, () => head).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
  if (!html.includes(url) || !html.includes(body)) throw new Error(`페이지를 만들지 못했습니다: ${path}`);
  mkdirSync(`dist/${path}`, { recursive: true });
  writeFileSync(`dist/${path}index.html`, html);
  urls.push(url);
}

write("", { kind: "home" }, homeTitle(), `AI에게 받은 답을 붙여 넣으면 화분마다 고양이, 강아지에게 해로운지 ASPCA 목록으로 확인합니다. 괜찮은 화분으로 바꿔 꽃집에 가져갈 쪽지를 만들고, 같은 질문에 AI끼리 엇갈린 답을 나란히 봅니다. AI 답 기록은 GenRank.com의 ${day(data.weeks.at(-1)!)} 주 측정입니다.`, "home");
for (const q of data.questions) {
  const { picks, answers, warned } = shelfOf(q, latest(data, q));
  const bad = picks.filter((p) => p.plant.verdict === "toxic");
  write(`q/${q.slug}/`, { kind: "q", id: q.slug }, askTitle(q),
    `${day(latest(data, q))} 주 AI ${answers.length}곳이 권한 화분 ${picks.length}가지 중 ${bad.length}가지가 고양이나 강아지에게 해롭습니다. 반려동물 이야기를 꺼낸 AI는 ${warned.length}곳입니다. 출처: GenRank.com, ASPCA`, q.slug);
}
const SAY = { toxic: "해롭습니다", safe: "독성 없는 식물로 올라 있습니다", unknown: "확인하지 못했습니다" };
// 두 목록의 판정이 다른 식물은 어느 동물에게 해로운지 적는다
const say = (p: Plant) => { const only = onlyFor(p); return only ? `${PET[only].who}에게 해롭고 ${PET[only === "cat" ? "dog" : "cat"].who}에게는 독성 없는 식물로 올라 있습니다` : SAY[p.verdict]; };
for (const p of plants) {
  const r = record(data, p.id);
  write(`p/${p.id}/`, { kind: "p", id: p.id }, `${p.name} 고양이, 강아지가 씹어도 되나요 | 씹어도 되나요`,
    `${p.name}(${p.sci}): ${say(p)}.${p.sign ? ` ${p.sign}.` : ""}${r.named ? ` 최근 ${data.weeks.length}주 AI 답 ${r.answers}개 중 ${r.named}개가 이 화분을 권했습니다.` : ""} 출처: ${p.ref ? "ASPCA, " : ""}GenRank.com`, `p/${p.id}`);
}
// 없는 주소에 GitHub Pages가 보내는 쪽. 검색에는 올리지 않는다
const gone = renderToString(createElement(App, { page: { kind: "none" } }));
writeFileSync("dist/404.html", shell.replace(/<!--head-->[\s\S]*<!--\/head-->/, () => `<title>찾는 쪽이 없습니다 | 씹어도 되나요</title>\n    <meta name="robots" content="noindex" />`).replace('<div id="root"></div>', () => `<div id="root">${gone}</div>`));

writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
await vite.close();
console.log(`페이지 ${urls.length}개`);
