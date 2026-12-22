import { createRoot } from "react-dom/client";
import App, { type Page } from "./App";
import "./style.css";

// 미리 만든 HTML은 검색과 첫 화면용이다. 이 기기에 저장된 선택이 있어서 새로 그린다.
// 정해진 주소가 아니면 없는 쪽이다. GitHub Pages는 없는 주소에 404.html을 보낸다.
const BASE = import.meta.env.BASE_URL, path = location.pathname;
const m = path.match(/^[^?#]*?\/(q|p)\/([^/]+)\/?(?:index\.html)?$/);
const page: Page = m ? { kind: m[1] as "q" | "p", id: decodeURIComponent(m[2]) } : path === BASE || path === `${BASE}index.html` ? { kind: "home" } : { kind: "none" };
createRoot(document.getElementById("root")!).render(<App key={location.pathname} page={page} />);
