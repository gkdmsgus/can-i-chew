import { createRoot } from "react-dom/client";
import App, { type Page } from "./App";
import "./style.css";

// 미리 만든 HTML은 검색과 첫 화면용이다. 이 기기에 저장된 선택이 있어서 새로 그린다.
const m = location.pathname.match(/\/(q|p)\/([^/]+)/);
const page: Page = m ? { kind: m[1] as "q" | "p", id: decodeURIComponent(m[2]) } : { kind: "home" };
createRoot(document.getElementById("root")!).render(<App key={location.pathname} page={page} />);
