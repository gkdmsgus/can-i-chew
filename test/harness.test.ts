// docs/harness의 규칙 가운데 기계가 볼 수 있는 것. 실패하면 규칙을 읽고 코드를 고친다.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import { plants, type Shelf } from "../src/shelf.ts";

const read = (f: string) => readFileSync(f, "utf8");
const imports = (f: string) => [...read(f).matchAll(/from "(.+?)"/g)].map((m) => m[1]);
const src = globSync("src/*.{ts,tsx}").map((f) => f.replaceAll("\\", "/"));

test("구조: 셈하는 파일은 화면과 저장을 모른다", () => {
  for (const f of ["src/shelf.ts", "src/calendar.ts", "src/note.ts"]) {
    for (const i of imports(f)) assert.ok(!/react|App|Draw|scripts/.test(i), `${f}가 ${i}를 부름`);
    assert.ok(!/localStorage/.test(read(f)), `${f}가 저장소를 만짐`);
  }
});
test("구조: 화면 코드는 scripts를 부르지 않고 바깥 주소에 요청하지 않는다", () => {
  for (const f of src) {
    assert.ok(imports(f).every((i) => !i.includes("scripts")), f);
    assert.ok(!/\bfetch\(|XMLHttpRequest|process\.env|api\/v2/.test(read(f)), `${f}에 네트워크나 환경 변수`);
  }
});
test("비밀: 저장소에 키가 없다", () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter((f) => f && !/\.png$|package-lock/.test(f));
  assert.ok(!files.some((f) => /(^|\/)\.env$/.test(f)), ".env가 올라감");
  for (const f of files) {
    let t = ""; try { t = read(f); } catch { continue; } // 지웠지만 아직 커밋하지 않은 파일
    assert.ok(!/GENRANK_API_KEY\s*[=:]\s*["']?[A-Za-z0-9_-]{12,}|Bearer [A-Za-z0-9_-]{16,}/.test(t), `${f}에 키로 보이는 값`);
  }
});
test("사실: 답변에 나온 화분이 모두 식물 표에 있다", () => {
  const ids = new Set(plants.map((p) => p.id)), data = JSON.parse(read("src/data/shelf.json")) as Shelf;
  for (const q of data.questions) for (const list of Object.values(q.weeks)) for (const a of list) for (const id of a.plants) assert.ok(ids.has(id), id);
});
test("사실: 식물 표는 스크립트가 만든 그대로다", () => {
  const py = read("scripts/make-plants.py");
  for (const p of plants) assert.ok(py.includes(`("${p.id}","${p.name}","${p.sci}"`), `${p.name}: make-plants.py에 없는 줄. JSON을 손으로 고치지 않는다`);
});
test("문구: 빈말, 이모지, 채점하는 쪽에 하는 말이 없다", () => {
  for (const f of [...src, "index.html", "README.md"]) {
    assert.ok(!/AI 기반|한눈에|인사이트|스마트한|혁신적/.test(read(f)), `${f}에 빈말`);
    assert.ok(!/\p{Extended_Pictographic}/u.test(read(f)), `${f}에 이모지`);
    assert.ok(!/심사위원|만점|높은 점수/.test(read(f)), `${f}에 채점하는 쪽에 하는 말`);
  }
});
test("사실: 기록이 몇 주치인지 화면과 쪽 설명에 숫자로 박아 두지 않는다", () => {
  for (const f of ["src/App.tsx", "scripts/pages.ts"]) assert.deepEqual(read(f).match(/\d+주(?! 전)/g) ?? [], [], `${f}: 주 수는 data.weeks.length에서 읽는다`);
});
test("설명서: 화면에 뜨는 글의 자리로 적은 줄에 정말 그 글이 있다", () => {
  const rows = [...read("README.md").matchAll(/\| “(.+?)”.*\| `(src\/[\w.]+):(\d+)` \|/g)];
  assert.ok(rows.length >= 6, "표를 찾지 못했다");
  for (const [, say, file, n] of rows) assert.ok((say.match(/[가-힣]{3,}/g) ?? []).some((w) => read(file).split("\n")[Number(n) - 1].includes(w)), `${file}:${n}에 “${say}”가 없다. 줄 번호를 고친다`);
});
test("디자인: 화면 코드에 색 값을 적지 않는다", () => assert.ok(!/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i.test(read("src/App.tsx"))));
test("디자인: 글자와 바탕의 명암비가 4.5 이상", () => {
  const v = Object.fromEntries([...read("src/style.css").matchAll(/--([\w-]+):(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [a, b] of [["ink", "wall"], ["dim", "wall"], ["dim", "sun"], ["dim", "paper"], ["leaf", "wall"], ["bite", "wall"], ["leaf", "paper"], ["bite", "paper"], ["paper", "leaf"], ["paper", "bite"], ["paper", "dim"], ["paper", "ink"],
    ["on", "leaf"], ["on", "bite"], ["on", "dim"], ["on", "leaf-deep"], ["ink", "plain"], ["ink", "bite-soft"], ["ink", "leaf-soft"], ["foot", "ink"]])
    assert.ok(ratio(v[a], v[b]) >= 4.5, `--${a} / --${b} = ${ratio(v[a], v[b]).toFixed(2)}`);
});
test("디자인: 입력칸 테두리는 둘레와 명암비 3 이상", () => {
  const v = Object.fromEntries([...read("src/style.css").matchAll(/--([\w-]+):(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
  const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const bg of ["wall", "sun", "paper"]) { const [x, y] = [lum(v.edge), lum(v[bg])].sort((p, q) => q - p); assert.ok((x + 0.05) / (y + 0.05) >= 3, `--edge / --${bg}`); }
});
test("디자인: 색 값은 style.css 맨 위 변수에만 있다", () => {
  const css = read("src/style.css"), end = css.indexOf("}", css.indexOf(":root{"));
  assert.ok(end > 0, ":root 변수가 없다");
  assert.deepEqual(css.slice(end).match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi) ?? [], []);
});
test("디자인: 그라데이션은 벽에 든 볕 하나뿐", () => assert.equal(read("src/style.css").match(/gradient\(/g)?.length, 1));
