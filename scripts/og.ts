// 공유 미리보기 그림을 만든다. 내 컴퓨터에서만 돌리고 결과(public/og)를 커밋한다.
// 쓰는 법: BROWSER=<Chrome이나 Edge 실행 파일> npm run og
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { onlyFor, PET, plant, plants, type Plant, type Shelf } from "../src/shelf.ts";

const browser = process.env.BROWSER;
if (!browser) throw new Error("BROWSER에 Chrome이나 Edge 실행 파일 경로를 적어 주세요");
const vite = await createServer({ cacheDir: "node_modules/.vite-pages", server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { PlantArt, Animal } = await vite.ssrLoadModule("/src/Draw.tsx");
const data = JSON.parse(readFileSync("src/data/shelf.json", "utf8")) as Shelf;
const cards = [
  { slug: "home", big: "AI가 골라 준 화분, 고양이가 씹어도 되나요?", pots: ["snake-plant", "pothos", "zz", "monstera"], mood: "yuck" },
  ...data.questions.map((q, i) => ({ slug: q.slug, big: `“${q.text}” 고양이는요?`, pots: [["snake-plant", "pothos", "zz", "peace-lily"], ["zz", "bengal", "phalaenopsis", "stuckyi"], ["monstera", "rubber", "areca", "strelitzia"], ["areca", "peace-lily", "snake-plant", "pachira"]][i % 4], mood: "huh" })),
];
const MOOD = { toxic: "yuck", safe: "ok", unknown: "huh" } as const;
const run = promisify(execFile), dir = mkdtempSync(join(tmpdir(), "og-"));
mkdirSync("public/og/p", { recursive: true });
const FONT = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=IBM+Plex+Sans+KR:ital,wght@0,400;0,600;1,400&display=block">`;
const BAR = `.b{position:absolute;left:0;right:0;bottom:0;height:88px;background:#2c6a4b;color:#fffdf8;border-top:14px solid #b88557;padding:14px 60px;font:600 30px "IBM Plex Sans KR";display:flex;justify-content:space-between}`;
async function shoot(name: string, html: string) {
  const page = join(dir, `${name.replace("/", "-")}.html`);
  writeFileSync(page, html);
  await run(browser!, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=6000", `--user-data-dir=${join(dir, `p-${name.replace("/", "-")}`)}`, `--screenshot=${resolve(`public/og/${name}.png`)}`, pathToFileURL(page).href], { timeout: 45_000 });
}

// 화분 쪽마다 하나: 그 화분 그림, 이름, 학명, 판정. 주마다 바뀌는 숫자는 넣지 않는다(그림은 내 컴퓨터에서만 다시 만든다)
const SAY = { toxic: "고양이, 강아지가 씹으면 해로워요", safe: "고양이, 강아지에게 괜찮아요", unknown: "독성을 확인하지 못했어요" };
// 두 목록의 판정이 다른 식물(백합, 원추리)은 어느 동물에게 해로운지 적는다
const say = (p: Plant) => { const only = onlyFor(p); return only ? `${PET[only].who}가 씹으면 해로워요` : SAY[p.verdict]; };
const INK = { toxic: "#b0351f", safe: "#2c6a4b", unknown: "#55635b" };
const why = (p: Plant) => p.verdict === "toxic" ? `${p.sign}.${onlyFor(p) ? ` ${PET[onlyFor(p) === "cat" ? "dog" : "cat"].who}에게는 독성 없음으로 올라 있어요.` : ""}` : p.verdict === "unknown" ? "ASPCA 목록에서 같은 식물을 찾지 못했습니다. 괜찮다는 뜻이 아닙니다."
  : p.match === "genus" && p.refSci.toLowerCase() !== p.sci.toLowerCase() ? `ASPCA 목록의 같은 속 식물(${p.refSci})로 확인했습니다.` : "ASPCA 독성 없는 식물 목록에 있습니다.";
const card = (p: Plant) => `<!doctype html><meta charset="utf-8">${FONT}
<style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#e4ece1;color:#20302a;position:relative;overflow:hidden;word-break:keep-all}
.st{position:absolute;left:50px;top:44px;width:430px;height:440px;background:#fffdf8;border-radius:28px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:26px}.st .art{width:290px;display:block}.st .animal{position:absolute;right:-30px;bottom:-6px;width:190px}
.t{position:absolute;left:540px;right:56px;top:56px}h1{margin:0;font:400 ${p.name.length > 5 ? 78 : 96}px/1.1 "Bagel Fat One"}.sci{margin:8px 0 26px;font:italic 400 30px "IBM Plex Sans KR";color:#55635b}
.v{display:inline-block;background:${INK[p.verdict]};color:#fffdf8;font:600 34px/1.3 "IBM Plex Sans KR";padding:10px 22px 12px;border-radius:16px}.w{margin:18px 0 0;font:400 30px/1.45 "IBM Plex Sans KR"}${BAR}</style>
<div class="st">${renderToStaticMarkup(createElement(PlantArt, { plant: p }))}${renderToStaticMarkup(createElement(Animal, { kind: onlyFor(p) ?? "cat", mood: MOOD[p.verdict] }))}</div>
<div class="t"><h1>${p.name}</h1><p class="sci">${p.sci}</p><span class="v">${say(p)}</span><p class="w">${why(p)}</p></div>
<div class="b"><span>씹어도 되나요</span><span>독성 정보: ASPCA</span></div>`;

async function draw({ slug, big, pots, mood }: (typeof cards)[number]) {
  const page = join(dir, `${slug}.html`);
  const art = pots.map((id) => renderToStaticMarkup(createElement(PlantArt, { plant: plant(id) }))).join("");
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=IBM+Plex+Sans+KR:wght@600&display=block">
<style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#e4ece1;color:#20302a;position:relative;overflow:hidden;word-break:keep-all}h1{margin:0;padding:44px 60px;font:400 ${big.length > 24 ? 74 : 88}px/1.15 "Bagel Fat One"}
.s{position:absolute;left:60px;right:60px;bottom:88px;display:flex;align-items:flex-end;gap:20px}.s .art{width:186px;display:block}.s .animal{width:230px;margin-left:auto}.b{position:absolute;left:0;right:0;bottom:0;height:88px;background:#2c6a4b;color:#fffdf8;border-top:14px solid #b88557;padding:14px 60px;font:600 30px "IBM Plex Sans KR";display:flex;justify-content:space-between}</style>
<h1>${big}</h1><div class="s">${art}${renderToStaticMarkup(createElement(Animal, { kind: "cat", mood }))}</div><div class="b"><span>씹어도 되나요</span><span>출처: GenRank.com, ASPCA</span></div>`);
  await run(browser!, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=6000", `--user-data-dir=${join(dir, `p-${slug}`)}`, `--screenshot=${resolve(`public/og/${slug}.png`)}`, pathToFileURL(page).href], { timeout: 45_000 });
}
for (let i = 0; i < cards.length; i += 4) await Promise.all(cards.slice(i, i + 4).map(draw));
for (let i = 0; i < plants.length; i += 4) await Promise.all(plants.slice(i, i + 4).map((p) => shoot(`p/${p.id}`, card(p))));
await vite.close();
console.log(`그림 ${cards.length + plants.length}장`);
