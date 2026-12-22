// 스크립트가 만드는 파일을 손으로 고치려 하면 막고, 어느 스크립트를 고칠지 알려 준다.
import { relative, resolve } from "node:path";
let s = ""; for await (const c of process.stdin) s += c;
const file = JSON.parse(s).tool_input?.file_path;
if (file) {
  const f = relative(resolve(process.env.CLAUDE_PROJECT_DIR ?? "."), resolve(file)).replaceAll("\\", "/");
  const by = [[/^src\/data\/plants\.json$/, "scripts/make-plants.py의 표를 고치고 npm run plants"], [/^src\/data\/shelf\.json$/, "scripts/fetch.ts를 고치고 npm run data"], [/^public\/og\//, "scripts/og.ts를 고치고 npm run og"], [/^docs\/[^/]+\.png$/, "npm run shots"]].find(([re]) => re.test(f));
  if (by) { console.error(`${f}는 만들어진 파일입니다. 손으로 고치지 말고 ${by[1]}`); process.exit(2); }
}
