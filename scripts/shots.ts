// 설명서에 넣을 실제 화면을 찍는다. 개발 서버(npm run dev)를 켠 채 BROWSER=<Chrome 실행 파일> node scripts/shots.ts
// 다른 주소면 URL=<주소>를 함께 준다. 쪽이 열리지 않으면 실패한다
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL0 = process.env.URL ?? "http://localhost:5212/", port = 9333;
const chrome = spawn(process.env.BROWSER!, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "shot-"))}`, "about:blank"], { stdio: "ignore" });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let target: { webSocketDebuggerUrl: string } | undefined;
for (let i = 0; i < 40 && !target; i++) { await wait(200); target = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x: { type: string }) => x.type === "page")).catch(() => undefined); }
const ws = new WebSocket(target!.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const box = new Map<number, (v: any) => void>();
ws.onmessage = (e) => { const m = JSON.parse(String(e.data)); box.get(m.id)?.(m.result); };
const send = (method: string, params = {}) => new Promise<any>((r) => { box.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = (expression: string) => send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
const shot = async (name: string) => { const { data } = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`docs/${name}.png`, Buffer.from(data, "base64")); };
const size = (width: number, height: number) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: width < 600 });
// 쪽이 열리지 않았으면 바로 멈춘다. 서버 없이 돌리면 "사이트에 연결할 수 없음" 화면이 조용히 찍힌 적이 있다
const go = async (path = "") => {
  const nav = await send("Page.navigate", { url: URL0 + path }); await wait(1800);
  const seen = await run(`document.querySelector("#root h1")?.textContent ?? ""`);
  if (nav?.errorText || !seen?.result?.value) { await send("Browser.close").catch(() => {}); chrome.kill(); throw new Error(`${URL0 + path} 쪽이 열리지 않았습니다(${nav?.errorText ?? "제목 없음"}). 서버를 켜고 URL을 확인하세요. 사진은 저장하지 않았습니다`); }
};
mkdirSync("docs", { recursive: true });
await send("Page.enable");
await size(375, 812); await go(); await shot("mobile-1-first");
await run(`document.querySelector(".floor .big").click()`); await wait(8200); await shot("mobile-2-found");
await run(`document.querySelector(".found .big").click(); new Promise(r => setTimeout(() => { document.querySelector(".note").scrollIntoView({ block: "center", behavior: "instant" }); r(1); }, 900))`); await wait(300); await shot("mobile-3-note");
await run(`localStorage.setItem("mine", '["snake-plant","zz","pachira"]'); localStorage.setItem("week", '"2026-12-13"')`); await go(); await shot("mobile-4-back");
await run(`document.querySelector(".move").scrollIntoView({ block: "center", behavior: "instant" })`); await wait(300); await shot("mobile-5-mine");
await size(1280, 800); await go("q/plants-best-general-2/"); await shot("desktop");
const over = await run("document.documentElement.scrollWidth"); console.log("PC 폭", over.result.value);
await send("Browser.close"); chrome.kill();
