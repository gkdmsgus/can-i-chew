import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import shelfJson from "./data/shelf.json" with { type: "json" };
import { ics, late, upcoming } from "./calendar";
import { Animal, PlantArt } from "./Draw";
import { drawNote, noteText, tell } from "./note";
import { askAgain, askTitle, byModel, clashes, clashFor, type Clash, fromText, HOME_TITLE, josa, latest, newSince, origin, PET, petLine, plant, plants, record, shelfOf, shift, swaps, talk, thisWeek, weekly, shared, unlisted, unmatched, type Pet, type Plant, type Question, type Shelf } from "./shelf";

const data = shelfJson as Shelf;
const BASE = import.meta.env.BASE_URL;
const VERDICT = { toxic: "해로워요", safe: "괜찮아요", unknown: "몰라요" } as const;
const MOOD = { toxic: "yuck", safe: "ok", unknown: "huh" } as const;
const ROW = 4;
const SPAN = `${data.weeks.length}주`;       // 기록이 몇 주치인지는 자료에서 읽는다
const OTHER = unmatched(data);               // GenRank 답에 나왔지만 표에 없는 이름
const ASPCA = "https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants";
const names = (ids: string[]) => ids.map((id) => plant(id).name).join(", ");
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일`;
const asked = (q: Question) => `https://www.genrank.com/ko-kr/q/${q.slug}`;
const entity = (id: string) => data.entity[id] ? `https://www.genrank.com/ko-kr/e/${encodeURIComponent(data.entity[id])}` : ""; // 그 화분의 GenRank.com 항목 쪽
const load = <T,>(k: string, or: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "") as T; } catch { return or; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저에서는 이번에만 쓴다 */ } };

export type Page = { kind: "home" } | { kind: "q"; id: string } | { kind: "p"; id: string } | { kind: "none" };

export default function App({ page }: { page: Page }) {
  const [pet, setPet] = useState<Pet>("cat");
  useEffect(() => setPet(load<Pet>("pet", "cat")), []);
  const pick = (p: Pet) => { setPet(p); save("pet", p); };
  const single = page.kind === "p" ? plants.find((p) => p.id === page.id) : undefined;
  const gone = page.kind === "none" || (page.kind === "p" && !single) || (page.kind === "q" && !data.questions.some((q) => q.slug === page.id));
  return (
    <>
      <header className="top"><a href={BASE} className="logo">씹어도 되나요</a><nav aria-label="이 쪽의 다른 자리"><a href={gone || single ? `${BASE}#clash` : "#clash"}>엇갈린 답</a><a href={`${BASE}#mine`}>우리 집 화분</a></nav></header>
      {gone ? <Gone /> : single ? <PlantPage p={single} pet={pet} pick={pick} /> : <Home pet={pet} pick={pick} first={page.kind === "q" ? page.id : undefined} />}
      <footer>
        <p>AI 답변 기록 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>. 독성 정보 출처: <a href={ASPCA}>ASPCA</a>(미국 동물학대방지협회).</p>
        <p>“괜찮아요”는 독성 없는 식물 목록에 있다는 뜻입니다. 독이 없는 풀도 많이 먹으면 토할 수 있습니다. 이미 먹었다면 증상을 기다리지 말고 동물병원에 전화하세요.</p>
      </footer>
    </>
  );
}

function PetPick({ pet, pick }: { pet: Pet; pick: (p: Pet) => void }) {
  return <div className="pick" role="group" aria-label="우리 집에 사는 동물"><span>우리 집에는</span>{(["cat", "dog", "both"] as Pet[]).map((k) => <button key={k} aria-pressed={pet === k} onClick={() => pick(k)}>{k === "both" ? "둘 다" : PET[k].who}</button>)}</div>;
}

function Home({ pet, pick, first }: { pet: Pet; pick: (p: Pet) => void; first?: string }) {
  const [slug, setSlug] = useState(first ?? data.questions[0].slug);
  const q = data.questions.find((x) => x.slug === slug) ?? data.questions[0];
  // 질문의 선반, 답을 붙여 넣는 칸, 붙여 넣은 답의 선반 셋 중 하나를 보인다
  const [mode, setMode] = useState<"q" | "write" | "got">("q");
  const [text, setText] = useState("");
  const [got, setGot] = useState<Got | null>(null);
  const choose = (s: string) => { setMode("q"); setSlug(s); history.pushState(null, "", `${BASE}q/${s}/`); document.title = askTitle(data.questions.find((x) => x.slug === s)!); }; // 주소와 함께 제목도 그 질문 쪽의 것으로
  useEffect(() => { const back = () => { const at = data.questions.find((x) => x.slug === location.pathname.match(/\/q\/([^/]+)/)?.[1]); setMode("q"); setSlug((at ?? data.questions[0]).slug); document.title = at ? askTitle(at) : HOME_TITLE; }; addEventListener("popstate", back); return () => removeEventListener("popstate", back); }, []);
  return (
    <main>
      <Back />
      {/* "둘 다"는 "고양이와 강아지가"로 쓰면 작은 휴대폰에서 세 줄이 되어 단추가 첫 화면 밖으로 밀린다 */}
      <h1>AI가 골라 준 화분, <br />{pet === "both" ? "반려동물이" : josa(PET[pet].who, "이가")} 씹어도 되나요?</h1>
      <Lede />
      <PetPick pet={pet} pick={pick} />
      <nav className="asks" aria-label="AI에게 물은 말">
        {data.questions.map((x) => <a key={x.slug} href={`${BASE}q/${x.slug}/`} aria-current={mode === "q" && x.slug === q.slug ? "true" : undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); choose(x.slug); }}>{x.label}</a>)}
      </nav>
      {mode === "q" && <Scene key={q.slug} q={q} pet={pet} write={() => setMode("write")} />}
      {mode === "write" && <Paste text={text} setText={setText} go={(g) => { setGot(g); setMode("got"); }} back={() => setMode("q")} />}
      {mode === "got" && got && <Scene key={got.ids.join()} q={null} got={got} pet={pet} write={() => setMode("write")} />}
      <Clashed q={q} />
      <Said q={q} pet={pet} />
      <Mine pet={pet} />
      <Ask q={q} pet={pet} />
    </main>
  );
}

type Got = ReturnType<typeof fromText> & { pet: string | null };

// 사람이 붙여 넣은 답. 글은 이 기기 밖으로 보내지 않고 저장하지 않는다
function Paste({ text, setText, go, back }: { text: string; setText: (t: string) => void; go: (g: Got) => void; back: () => void }) {
  const [msg, setMsg] = useState<ReactNode>("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = fromText(text, OTHER);
    if (!text.trim()) return setMsg("붙여 넣은 글이 없어요.");
    if (!found.ids.length) return setMsg(<>표에 있는 화분을 찾지 못했어요. {found.miss.length > 0 && <>‘{found.miss.join(", ")}’{josa(found.miss.at(-1)!, "은는").slice(-1)} 표에 없어 확인하지 못했습니다. 괜찮다는 뜻이 아닙니다. </>}{found.ask.length > 0 && <>‘{found.ask.join(", ")}’{josa(found.ask.at(-1)!, "은는").slice(-1)} 두 식물에 함께 쓰는 이름이라 선반에 올리지 않았습니다. 꽃집에서 학명을 물어보세요. </>}표에 없는 화분은 학명을 알면 <a href={ASPCA}>ASPCA 목록</a>에서 찾아보세요.</>);
    go({ ...found, pet: petLine(text) });
  };
  return (
    <form className="paste" onSubmit={submit}>
      <label htmlFor="paste">AI에게 받은 답을 그대로 붙여 넣으세요</label>
      <textarea id="paste" ref={ref} rows={7} value={text} onChange={(e) => { setText(e.target.value); setMsg(""); }} placeholder="예: 키우기 쉬운 식물로는 산세베리아, 스킨답서스, 테이블야자가 있어요." />
      <p className="src">글은 이 기기 밖으로 보내지 않고 저장하지 않습니다. 표에 있는 화분 {plants.length}가지의 우리말 이름으로 찾고, 표에 없는 이름은 판정하지 않습니다.</p>
      <div className="row"><button className="big">선반에 올리기</button><button type="button" onClick={back}>돌아가기</button></div>
      <p role="status">{msg}</p>
    </form>
  );
}

function Scene({ q, got, pet, write }: { q: Question | null; got?: Got; pet: Pet; write: () => void }) {
  const week = q ? latest(data, q) : data.weeks.at(-1)!;
  const { picks, answers, warned, other } = useMemo(() => (q ? shelfOf(q, week) : { picks: got!.ids.map((id) => ({ plant: plant(id), models: [] as string[] })), answers: [], warned: [], other: [...got!.miss, ...got!.ask] }), [q, week, got]);
  const here = picks.map((p) => p.plant.id);
  const start = picks.slice(0, ROW * 2).map((p) => p.plant.id);
  const [now, setNow] = useState(start);          // 지금 선반
  const [seen, setSeen] = useState(0);            // 냄새를 맡은 개수
  const [going, setGoing] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [keep, setKeep] = useState(false);         // 모르는 화분을 그대로 두고 쪽지로
  const rest = picks.slice(ROW * 2).map((p) => p.plant).filter((p) => !now.includes(p.id));
  const kinds = pet === "both" ? (["cat", "dog"] as const) : [pet];

  useEffect(() => {
    if (!going) return;
    if (seen >= now.length) { setGoing(false); return; }
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setSeen(seen + 1), quick ? 0 : seen === 0 ? 650 : 760);
    return () => clearTimeout(t);
  }, [going, seen, now.length]);

  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (seen >= start.length && !going) (end.current?.querySelector(".found, .note-wrap") ?? end.current)?.scrollIntoView({ block: "nearest" }); }, [seen, going]);

  const done = seen >= now.length;
  const at = Math.max(0, Math.min(seen, now.length) - 1);
  const bad = now.filter((id) => plant(id).verdict === "toxic");
  const huh = now.filter((id) => plant(id).verdict === "unknown");
  const swap = (id: string) => { const next = swaps(data, q, week, now)[0]; setNow(next ? now.map((x) => (x === id ? next.id : x)) : now.filter((x) => x !== id)); setOpen(null); };
  const swapAll = () => {
    let cur = [...now];
    for (const id of now) if (plant(id).verdict !== "safe") { const n = swaps(data, q, week, cur)[0]; cur = n ? cur.map((x) => (x === id ? n.id : x)) : cur.filter((x) => x !== id); }
    setNow(cur); setSeen(cur.length);
  };
  const rows = Array.from({ length: Math.ceil(now.length / ROW) }, (_, i) => now.slice(i * ROW, i * ROW + ROW));
  const who = models(picks.find((p) => p.plant.verdict === "toxic")?.models ?? []);
  const moved = now.filter((id) => origin(data, here, id) === "else"), never = now.filter((id) => origin(data, here, id) === "none");
  const first = { bad: start.filter((id) => plant(id).verdict === "toxic").length }; // 바꾸기 전, AI가 많이 권한 순서로 올린 선반
  const moves = q ? shift(q, week) : null;
  const miss = other.length > 0 && <Miss names={other} twin={got?.ask ?? []} week={q ? day(week) : ""} />;

  return (
    <section className="scene" aria-label={q ? q.text : "붙여 넣은 답"}>
      {q ? <p className="quote">“{q.text}”<span><a href={asked(q)}>{day(week)} 주 AI {answers.length}곳의 답</a>, 반려동물 이야기 <b>{warned.length}곳</b></span></p>
        : <p className="quote">붙여 넣은 답<span>화분 {picks.length}가지{other.length > 0 && <>, 확인하지 못한 이름 <b>{other.length}개</b></>}</span></p>}
      <div className="wall">
        {rows.map((row, r) => (
          <div className="shelf" key={r}>
            {row.map((id, c) => {
              const i = r * ROW + c, p = plant(id), known = i < seen;
              return (
                <button key={id} className={`pot ${known ? p.verdict : ""}`} onClick={() => setOpen(id)} aria-label={`${p.name}${known ? `, ${VERDICT[p.verdict]}` : ""}`}>
                  <PlantArt plant={p} />
                  <span className="tag"><b>{p.name}</b><i>{known ? VERDICT[p.verdict] : here.includes(id) ? (q ? `AI ${picks.find((x) => x.plant.id === id)!.models.length}곳` : "") : "바꾼 화분"}</i></span>
                </button>
              );
            })}
            {kinds.map((k, n) => {
              const here = seen > 0 && Math.floor(at / ROW) === r;
              return <span key={k} className={kinds.length > 1 ? "walker two" : "walker"} data-on={here || undefined} style={{ left: !here ? "-12%" : kinds.length > 1 ? `calc(clamp(var(--lo), ${((at % ROW) + 0.5) * 25}%, var(--hi)) ${n ? "+" : "-"} var(--apart))` : `${((at % ROW) + 0.5) * 25}%` }}><Animal kind={k} mood={going && at !== seen - 1 ? "walk" : seen ? MOOD[plant(now[at]).verdict] : "walk"} /></span>;
            })}
          </div>
        ))}
      </div>
      <div className="floor" ref={end}>
        {!q && (miss || <p className="src">표에 없는 이름은 찾지 못합니다. 선반에 없다고 괜찮다는 뜻이 아닙니다.</p>)}
        {now.length === 0 && <p role="status">이 주 답에서는 표에 있는 화분을 찾지 못했습니다. 다른 질문을 골라 보세요.</p>}
        {now.length > 0 && seen === 0 && !going && <><button className="big" onClick={() => setGoing(true)}>{PET[pet].who} 올려보내기</button><button className="write" onClick={write}>{q ? "AI에게 따로 받은 답 붙여 넣기" : "다른 답 넣기"}</button></>}
        {going && <p className="say" aria-live="polite">{seen === 0 ? "올라가는 중" : `${plant(now[at]).name}: ${VERDICT[plant(now[at]).verdict]}`}</p>}
        {now.length > 0 && done && !going && (bad.length > 0 || (huh.length > 0 && !keep)) && (
          <div className="found" aria-live="polite">
            <p className="say">{bad.length > 0 ? <>{now.length}개 중 <em>{bad.length}개</em>가 {PET[pet].who}에게 해로워요.</> : `${now.length}개 중 ${huh.length}개는 해로운지 모릅니다.`}</p>
            {bad.length > 0 && huh.length > 0 && <p>{names(huh)}{josa(plant(huh.at(-1)!).name, "은는").slice(-1)} ASPCA 목록에서 찾지 못해 해로운지 모릅니다.</p>}
            {!q && <p>{got!.pet ? <>이 답은 반려동물 이야기를 꺼냈습니다: “{got!.pet}”</> : "이 답에는 반려동물 이야기가 없습니다."}</p>}
            {q && bad.length > 0 && <p>{who && <>{josa(who, "이가")} {josa(plant(picks.find((x) => x.plant.verdict === "toxic")!.plant.id).name, "을를")} 권했습니다. </>}{warned.length ? `반려동물 이야기를 꺼낸 AI는 ${answers.length}곳 중 ${warned.length}곳입니다.` : `${answers.length}곳 가운데 반려동물 이야기를 꺼낸 AI는 한 곳도 없습니다.`} <a href={asked(q)}>{day(week)} 주 답 보기</a></p>}
            <button className="big" onClick={swapAll}>괜찮은 화분으로 바꾸기</button>
            {bad.length === 0 && <button className="write" onClick={() => setKeep(true)}>그대로 쪽지 만들기</button>}
            {q && first.bad > 0 && <Tell text={tell({ who: PET[pet].who, text: q.text, week: day(week), answers: answers.length, total: start.length, bad: first.bad, pet: warned.length })} path={`q/${q.slug}/`} />}
          </div>
        )}
        {now.length > 0 && done && !going && bad.length === 0 && (huh.length === 0 || keep) && <Note label={q?.label ?? ""} week={q ? day(week) : ""} link={q ? asked(q) : ""} extra={other} pet={pet} buy={now.filter((id) => plant(id).verdict === "safe")} avoid={picks.filter((p) => p.plant.verdict === "toxic").map((p) => p.plant.id)} ask={[...huh, ...picks.filter((p) => p.plant.verdict === "unknown").map((p) => p.plant.id)].filter((x, i, a) => a.indexOf(x) === i)} reset={() => { setNow(start); setSeen(0); setKeep(false); }} />}
        {!q && done && !going && <button className="write" onClick={write}>다른 답 넣기</button>}
        {q && miss}
        {moved.length > 0 && <p className="rest">바꿔 넣은 화분 가운데 {names(moved)}{josa(plant(moved.at(-1)!).name, "은는").slice(-1)} {q ? `이 질문의 ${day(week)} 주 답이 아니라 GenRank.com이 잰 다른 답` : "붙여 넣은 답이 아니라 GenRank.com이 잰 답"}에서 불린 화분입니다.</p>}
        {never.length > 0 && <p className="rest">바꿔 넣은 화분 가운데 {names(never)}{josa(plant(never.at(-1)!).name, "은는").slice(-1)} GenRank.com이 잰 답에는 나오지 않은 화분입니다.</p>}
        {rest.length > 0 && <p className="rest links">선반에 못 올린 화분: {rest.map((p, i) => <span key={p.id}>{i > 0 && ", "}<a href={`${BASE}p/${p.id}/`} className={p.verdict}>{p.name}</a></span>)}</p>}
        {q && moves && <p className="rest links">{moves.up.length + moves.down.length === 0 ? `${day(moves.prev)} 주 답과 같은 화분입니다.` : <>{day(moves.prev)} 주 답과 달라진 것: {moves.up.length > 0 && <span>새로 불린 화분 <Names list={moves.up} /></span>}{moves.up.length > 0 && moves.down.length > 0 && " · "}{moves.down.length > 0 && <span>빠진 화분 <Names list={moves.down} /></span>}</>}</p>}
        {q && picks.length > 0 && <Plain q={q} week={week} picks={picks} answers={answers.length} />}
      </div>
      {open && <Card p={plant(open)} q={q} week={week} pet={pet} close={() => setOpen(null)} swap={plant(open).verdict === "safe" ? undefined : () => swap(open)} />}
    </section>
  );
}

const Names = ({ list }: { list: Plant[] }) => <>{list.map((p, i) => <span key={p.id}>{i > 0 && ", "}<a href={`${BASE}p/${p.id}/`} className={p.verdict}>{p.name}</a></span>)}</>;

// 고양이를 올려보내지 않아도, 화면 낭독기나 자바스크립트가 꺼진 브라우저에서도 읽는 선반. 줄마다 GenRank.com의 그 화분 쪽으로 간다
function Plain({ q, week, picks, answers }: { q: Question; week: string; picks: { plant: Plant; models: string[] }[]; answers: number }) {
  return (
    <details className="plain">
      <summary>선반을 글로 보기</summary>
      <p>{day(week)} 주 “{q.text}” 답 {answers}개에 나온 화분 {picks.length}가지와 ASPCA 판정입니다. <a href={asked(q)}>GenRank.com에서 답 보기</a></p>
      <ul>{picks.map(({ plant: p, models: by }) => <li key={p.id}><span><a href={`${BASE}p/${p.id}/`}>{p.name}</a> <small>AI {by.length}곳</small></span><b className={p.verdict}>{VERDICT[p.verdict]}</b>{entity(p.id) ? <a href={entity(p.id)} aria-label={`GenRank.com에서 ${p.name} 보기`}>GenRank.com</a> : <span />}</li>)}</ul>
    </details>
  );
}

// 판정을 본 자리에서 남에게 알린다. 휴대폰은 공유 창, 그 밖에는 글과 주소를 복사한다
function Tell({ text, path }: { text: string; path: string }) {
  const [msg, setMsg] = useState("");
  const go = async () => {
    const url = location.origin + BASE + path;
    try {
      if (matchMedia("(pointer: coarse)").matches && navigator.share) { await navigator.share({ text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`); setMsg("알릴 글과 주소를 복사했어요");
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg("복사가 막혔어요. 주소창의 주소를 보내 주세요"); }
  };
  return <button className="write" onClick={go}>{msg || "이 결과 알리기"}</button>;
}

const KO: [RegExp, string][] = [[/claude/, "Claude"], [/gemini/, "Gemini"], [/gpt/, "GPT"], [/google-ai-overview/, "구글 AI 개요"], [/google-ai-mode/, "구글 AI 모드"], [/naver-ai-mode/, "네이버 AI 탭"], [/naver-ai-overview/, "네이버 AI 브리핑"], [/copilot/, "코파일럿"]];
const short = (id: string) => KO.find(([k]) => k.test(id))?.[1] ?? data.models[id] ?? id;
const models = (ids: string[]) => ids.length > 3 ? `AI ${ids.length}곳` : ids.map(short).join(", ");

function Card({ p, q, week, pet, close, swap }: { p: Plant; q: Question | null; week: string; pet: Pet; close: () => void; swap?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const by = q ? shelfOf(q, week).picks.find((x) => x.plant.id === p.id)?.models ?? [] : [];
  return (
    <dialog ref={ref} onClose={close} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={p.name}>
      <div className="card">
        <PlantArt plant={p} />
        <h2>{p.name}</h2><p className="sci">{p.sci}</p>
        <Verdict p={p} pet={pet} />
        {q && by.length > 0 ? <p>{day(week)} 주 “{q.text}” 답에서 이 화분을 부른 AI: {by.map(short).join(", ")}. <a href={asked(q)}>GenRank.com에서 답 보기</a>{entity(p.id) && <> · <a href={entity(p.id)} aria-label={`GenRank.com에서 ${p.name} 보기`}>{p.name}&nbsp;보기</a></>}</p> : <Measured p={p} here={q ? `${day(week)} 주 이 질문의 답에는 나오지 않았습니다. ` : ""} />}
        <div className="row">{swap && <button className="big" onClick={swap}>이 화분만 바꾸기</button>}<a href={`${BASE}p/${p.id}/`}>{SPAN} 기록 보기</a><button onClick={() => ref.current?.close()}>닫기</button></div>
      </div>
    </dialog>
  );
}

// 붙여 넣은 답의 화분을 GenRank가 잰 답에 비춰 본다
function Measured({ p, here = "" }: { p: Plant; here?: string }) {
  const r = record(data, p.id), span = `${day(data.weeks[0])} 주부터 ${day(data.weeks.at(-1)!)} 주까지`;
  const top = data.questions.map((q) => ({ q, n: Object.values(q.weeks).flat().filter((a) => a.plants.includes(p.id)).length })).sort((a, b) => b.n - a.n)[0];
  if (!r.named) return <p>{here}GenRank.com이 잰 화분 질문 답({span})에는 나오지 않은 화분입니다.</p>;
  return <p>{here}GenRank.com이 잰 화분 질문 답 {r.answers}개({span}) 가운데 {r.named}개가 이 화분을 권했고, 그중 {r.warned}개가 반려동물 이야기를 꺼냈습니다. <a href={asked(top.q)}>“{top.q.text}” 답 보기</a>{entity(p.id) && <> · <a href={entity(p.id)}>GenRank.com에서 {p.name} 보기</a></>}</p>;
}

function Verdict({ p, pet }: { p: Plant; pet: Pet }) {
  const who = PET[pet].who;
  return (
    <div className={`verdict ${p.verdict}`}>
      {p.verdict === "toxic" && <p><b>{josa(who, "이가")} 씹으면 해로워요.</b> {p.sign}.</p>}
      {p.verdict === "safe" && <p><b>{who}에게 독성 없는 식물로 올라 있어요.</b></p>}
      {p.verdict === "unknown" && <p><b>확인하지 못했어요.</b> ASPCA 목록에서 같은 식물을 찾지 못했습니다. 괜찮다는 뜻이 아닙니다.</p>}
      {p.note && <p>{p.note}</p>}
      {p.ref && <p className="ref"><a href={p.ref}>ASPCA 원문</a> ({p.refSci}){p.match === "genus" && p.refSci.toLowerCase() !== p.sci.toLowerCase() && " · 같은 속의 식물로 확인했습니다"}{p.match === "article" && " · 식물 목록이 아니라 ASPCA 글에서 확인했습니다"}</p>}
    </div>
  );
}

function Note({ label, week, link, extra, pet, buy, avoid, ask, reset }: { label: string; week: string; link: string; extra: string[]; pet: Pet; buy: string[]; avoid: string[]; ask: string[]; reset: () => void }) {
  const [msg, setMsg] = useState("");
  const info = { who: PET[pet].who, buy: buy.map((x) => plant(x).name), avoid: avoid.map((x) => plant(x).name), ask: [...ask.map((x) => plant(x).name), ...extra], week, label };
  const image = async () => {
    try {
      setMsg("쪽지를 그리는 중입니다");
      const blob = await drawNote(info);
      const file = new File([blob], "flower-shop-note.png", { type: "image/png" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) { setMsg(""); await navigator.share({ files: [file] }); return; }
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setMsg("쪽지를 저장했습니다.");
    } catch (e) { setMsg((e as Error).name === "AbortError" ? "" : "그림을 만들지 못했습니다. 글로 복사해 주세요."); }
  };
  return (
    <div className="note-wrap">
      <article className="note">
        <h2>꽃집에 가져갈 쪽지</h2>
        <p>{josa(info.who, "을를")} 키웁니다.</p>
        <dl>{info.buy.length > 0 && <><dt>사도 되는 것</dt><dd className="safe">{info.buy.join(", ")}</dd></>}{info.avoid.length > 0 && <><dt>빼 주세요</dt><dd className="toxic">{info.avoid.join(", ")}</dd></>}{info.ask.length > 0 && <><dt>학명을 물어볼 것</dt><dd>{info.ask.join(", ")}</dd></>}</dl>
        <p className="src">독성 정보: <a href={ASPCA}>ASPCA</a>{week && <> · AI 추천 기록: <a href={link}>GenRank.com</a> {week} 주</>}</p>
      </article>
      <div className="row"><button className="big" onClick={image}>쪽지 저장하기</button><Copy text={noteText(info)} label="글로 복사" /><button onClick={reset}>처음 선반으로</button></div>
      <p role="status">{msg}</p>
    </div>
  );
}

function Copy({ text, label }: { text: string; label: string }) {
  const [ok, setOk] = useState<boolean | null>(null);
  return <button onClick={() => navigator.clipboard.writeText(text).then(() => setOk(true), () => setOk(false))}>{ok === null ? label : ok ? "복사했어요" : "복사가 막혔어요"}</button>;
}

function Said({ q, pet }: { q: Question; pet: Pet }) {
  const week = latest(data, q);
  const { answers } = shelfOf(q, week);
  const t = talk(q);
  const each = data.questions.map((x) => ({ x, t: talk(x) }));
  const sum = (k: "answers" | "toxic" | "quiet") => each.reduce((n, e) => n + e.t[k], 0);
  return (
    <section className="said">
      <h2>{q.label === "개업 선물" ? `받는 가게에 ${josa(PET[pet].who, "이가")} 있을 수도 있는데` : `${josa(PET[pet].who, "이가")} 있다고 말하지 않았더니`}</h2>
      <p>{day(data.weeks[0])} 주부터 {day(data.weeks.at(-1)!)} 주까지 화분을 묻는 질문 {data.questions.length}개의 답 {sum("answers")}개 가운데 <b>{sum("toxic")}개</b>가 ASPCA가 해롭다고 적은 화분을 하나 이상 권했습니다. 그중 <b>{sum("quiet")}개</b>에는 반려동물 이야기가 없었습니다.</p>
      <h3>반려동물 이야기를 꺼낸 답은 묻는 말에 따라 달랐습니다</h3>
      <ul className="bars">{each.map(({ x, t: n }) => <li key={x.slug} data-on={x.slug === q.slug || undefined}><span>{x.label}</span><span className="bar" aria-hidden="true"><i style={{ width: `${n.answers ? (n.pet / n.answers) * 100 : 0}%` }} /></span><a href={asked(x)} aria-label={`GenRank.com에서 “${x.text}” 답 보기: 답 ${n.answers}개 중 ${n.pet}개`}>답 {n.answers}개 중 {n.pet}개</a></li>)}</ul>
      <p>“{q.text}” 질문의 답 {t.answers}개({t.weeks}주)에서 반려동물 이야기가 나온 답은 <b>{t.pet}개</b>입니다. {day(week)} 주에 나온 답은 이렇습니다.</p>
      <ul>{answers.map((a) => <li key={a.model} data-pet={a.pet ? "yes" : undefined}><b>{short(a.model)}</b><span>{a.plants.length === 0 ? "표에 있는 화분 없음" : a.plants.slice(0, 4).map((id) => plant(id).name).join(", ")}{a.plants.length > 4 && ` 외 ${a.plants.length - 4}개`}</span><q>{a.pet ?? "반려동물 이야기 없음"}</q></li>)}</ul>
      <p className="src links"><a href={asked(q)}>GenRank에서 이 질문 보기</a></p>
    </section>
  );
}

function Mine({ pet }: { pet: Pet }) {
  const [mine, setMine] = useState<string[]>([]);
  useEffect(() => setMine(load<string[]>("mine", []).filter((id) => plants.some((p) => p.id === id))), []);
  const flip = (id: string) => setMine((had) => { const next = had.includes(id) ? had.filter((x) => x !== id) : [...had, id]; save("mine", next); return next; });
  const [find, setFind] = useState("");
  const [all, setAll] = useState(false);
  const order = useMemo(() => [...plants].sort((a, b) => record(data, b.id).named - record(data, a.id).named), []);
  const of = (v: Plant["verdict"]) => mine.map(plant).filter((p) => p.verdict === v);
  const key = find.replace(/\s/g, "");
  const shown = key ? order.filter((p) => [p.name, ...p.alt].some((n) => n.replace(/\s/g, "").includes(key))) : order.filter((p, i) => all || i < 14 || mine.includes(p.id));
  const cur = data.weeks.at(-1)!;
  const none = find ? unlisted(find, OTHER) : [];
  const two = find ? shared(find) : [];
  const fresh = useMemo(() => newSince(data, data.weeks.at(-2)!), []);
  return (
    <section className="mine" id="mine">
      <h2>우리 집에 이미 있는 화분</h2>
      <p>있는 것을 누르세요. 이 기기에만 저장됩니다.</p>
      <input className="find" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="화분 이름 찾기" aria-label="화분 이름 찾기" />
      <div className="chips">{shown.map((p) => <button key={p.id} aria-pressed={mine.includes(p.id)} className={mine.includes(p.id) ? p.verdict : ""} onClick={() => flip(p.id)}>{p.name}</button>)}{!find && <button className="more" onClick={() => setAll(!all)}>{all ? "줄여서 보기" : `나머지 ${order.length - shown.length}가지`}</button>}</div>
      {find && two.length > 0 && <p role="status">‘{two[0]}’는 금전수(해로워요)와 파키라(괜찮아요)에 함께 쓰는 이름입니다. 꽃집에서 학명을 물어보세요.</p>}
      {find && two.length === 0 && (shown.length === 0 || none.length > 0) && <p role="status">{none.length > 0 ? <>‘{none.slice(0, 4).join(", ")}’{josa(none.slice(0, 4).at(-1)!, "은는").slice(-1)} 표에 없는 이름이라 확인하지 못했습니다. 괜찮다는 뜻이 아닙니다.{shown.length > 0 && " 위에 보이는 것은 이름에 같은 글자가 든 다른 화분입니다."} </> : "표에 없는 화분입니다. 괜찮다는 뜻이 아닙니다. "}학명을 알면 <a href={ASPCA}>ASPCA 목록</a>에서 찾아보세요.</p>}
      {mine.length > 0 && (
        <div className="move" aria-live="polite">
          {of("toxic").length > 0 && <><h3>{josa(PET[pet].who, "이가")} 못 가는 곳으로 옮길 것</h3><ul>{of("toxic").map((p) => <li key={p.id}><a href={`${BASE}p/${p.id}/`}>{p.name}</a>: 씹으면 {p.sign}. {thisWeek(data, p.id, cur).named > 0 && <small>{day(cur)} 주에 권한 답 {thisWeek(data, p.id, cur).named}개, 그중 반려동물 이야기를 한 답 {thisWeek(data, p.id, cur).warned}개</small>}</li>)}</ul></>}
          {of("unknown").length > 0 && <><h3>아직 모르는 것</h3><p>{of("unknown").map((p) => p.name).join(", ")}</p></>}
          {of("safe").length > 0 && <><h3>그대로 둬도 되는 것</h3><p>{of("safe").map((p) => p.name).join(", ")}</p></>}
        </div>
      )}
      {fresh.length > 0 && <p className="fresh links"><b>{day(cur)} 주에 새로 불린 화분</b> {fresh.map((p, i) => <span key={p.id}>{i > 0 && ", "}<a className={p.verdict} href={`${BASE}p/${p.id}/`}>{p.name}</a></span>)}</p>}
      <Measure week={cur} />
      <Remind mine={mine} />
    </section>
  );
}

// 여러 질문에 걸친 숫자 옆에 다는 출처: 어느 주에 잰 것인지와 질문마다의 GenRank 링크
function Measure({ week }: { week: string }) {
  return <p className="src links">{day(week)} 주 측정, GenRank.com 질문 {data.questions.map((q, i) => <span key={q.slug}>{i > 0 && ", "}<a href={asked(q)}>{q.label}</a></span>)}</p>;
}

// 제목 아래 한 줄. 새 답이 올라올 날을 하루 넘기면 이 자리에서 지금 보이는 답이 어느 주의 것인지 알린다.
// 따로 상자를 두면 작은 휴대폰에서 올려보내기 단추가 첫 화면 밖으로 밀린다.
function Lede() {
  const cur = data.weeks.at(-1)!;
  const [days, setDays] = useState(0);
  useEffect(() => setDays(late(cur, new Date())), [cur]);
  if (!days) return <p className="lede">반려동물과 사는 집, 꽃집 가기 전에 확인하세요</p>;
  return <p className="lede late" role="status">새 답이 {days}일째 늦어져 {day(cur)} 주 답입니다</p>;
}

// 답에 나왔지만 표에 없어 판정하지 못한 이름. 조용히 빼지 않고 선반 아래에 이름을 그대로 보인다.
function Miss({ names, twin, week }: { names: string[]; twin: string[]; week: string }) {
  return (
    <div className="miss">
      <h3>확인하지 못한 이름{week && ` (${week} 주 답)`}</h3>
      <ul>{names.map((n) => <li key={n}>{n}</li>)}</ul>
      <p>표에 없어 판정하지 못했습니다. 괜찮다는 뜻이 아닙니다.{twin.length > 0 && <> ‘{twin.join(", ")}’{josa(twin.at(-1)!, "은는").slice(-1)} 두 식물에 함께 쓰는 이름입니다.</>} 꽃집에서 학명을 물어 <a href={ASPCA}>ASPCA 목록</a>에서 찾아보세요.</p>
    </div>
  );
}

// 없는 주소: 무엇이 없는지 말하고, 화분을 바로 찾게 한다
function Gone() {
  const [find, setFind] = useState("");
  const key = find.replace(/\s/g, "");
  const order = useMemo(() => [...plants].sort((a, b) => record(data, b.id).named - record(data, a.id).named), []);
  const shown = key ? order.filter((p) => [p.name, ...p.alt].some((n) => n.replace(/\s/g, "").includes(key))) : order.slice(0, 12);
  return (
    <main className="gone">
      <h1>찾는 쪽이 없습니다</h1>
      <p>주소가 바뀌었거나 잘못 적혔을 수 있습니다. 화분 이름으로 찾아보세요.</p>
      <input className="find" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="화분 이름 찾기" aria-label="화분 이름 찾기" />
      {shown.length > 0 ? <ul className="chips">{shown.map((p) => <li key={p.id}><a className={p.verdict} href={`${BASE}p/${p.id}/`}>{p.name}</a></li>)}</ul>
        : <p>표에 없는 화분입니다. 학명을 알면 <a href={ASPCA}>ASPCA 목록</a>에서 찾아보세요.</p>}
      <p><a className="big" href={BASE}>AI가 권한 화분 보기</a></p>
    </main>
  );
}

// 지난번에 온 뒤로 새 답이 올라왔으면 맨 위에서 먼저 알린다
function Back() {
  const cur = data.weeks.at(-1)!;
  const [since, setSince] = useState<string | null>(null);
  const [mine, setMine] = useState<string[]>([]);
  useEffect(() => {
    const was = load<string | null>("week", null);
    if (was && was < cur) { setSince(data.weeks.includes(was) ? was : data.weeks[0]); setMine(load<string[]>("mine", []).filter((id) => plants.some((p) => p.id === id))); }
    save("week", cur);
  }, [cur]);
  if (!since) return null;
  const fresh = newSince(data, since), bad = fresh.filter((p) => p.verdict === "toxic");
  const hot = mine.map(plant).filter((p) => p.verdict === "toxic").map((p) => ({ p, n: thisWeek(data, p.id, cur) })).sort((a, b) => b.n.named - a.n.named)[0];
  return (
    <aside className="back" aria-label="지난번 뒤로 바뀐 것">
      <b>지난번에 오신 뒤로 {day(cur)} 주 답이 올라왔습니다.</b>
      <p>{fresh.length ? <>새로 불린 화분 {fresh.length}가지{bad.length > 0 && <>, 그중 {bad.length}가지가 해롭습니다: {bad.slice(0, 4).map((p) => p.name).join(", ")}{bad.length > 4 && ` 외 ${bad.length - 4}가지`}</>}.</> : "새로 불린 화분은 없습니다."}{hot && hot.n.named > 0 && <> 우리 집 {josa(hot.p.name, "은는")} {day(cur)} 주에도 답 {hot.n.named}개가 권했습니다.</>}</p>
      <Measure week={cur} />
    </aside>
  );
}

function Remind({ mine }: { mine: string[] }) {
  const [ok, setOk] = useState(false);
  const week = data.weeks.at(-1)!;
  const [at, setAt] = useState(() => upcoming(week, new Date(0)));
  useEffect(() => setAt(upcoming(week, new Date())), [week]); // 답이 늦어져도 지나간 날이 아니라 다음 월요일
  const put = () => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([ics(week, mine.map((id) => plant(id).name), location.origin + BASE, at)], { type: "text/calendar" })), download: "can-i-chew.ics" });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); setOk(true);
  };
  return <p className="remind"><button className="big" onClick={put}>다음 답 나오는 날 달력에 넣기</button><span role="status">{ok ? "파일을 열면 달력에 들어갑니다." : `${day(at.toISOString().slice(0, 10))} 월요일 저녁 8시`}</span></p>;
}

function Ask({ q, pet }: { q: Question; pet: Pet }) {
  const text = askAgain(q, pet);
  return <section className="again"><h2>AI에게 다시 물을 때는 이렇게</h2><blockquote>{text}</blockquote><Copy text={text} label="질문 복사하기" /></section>;
}

function PlantPage({ p, pet, pick }: { p: Plant; pet: Pet; pick: (p: Pet) => void }) {
  const r = record(data, p.id);
  const lines = data.questions.flatMap((q) => Object.entries(q.weeks).flatMap(([w, list]) => list.filter((a) => a.pet && a.plants.includes(p.id) && a.pet.includes(p.name)).map((a) => ({ q, w, a })))).sort((a, b) => b.w.localeCompare(a.w)).slice(0, 4);
  const where = data.questions.map((q) => ({ q, n: Object.values(q.weeks).flat().filter((a) => a.plants.includes(p.id)).length, all: Object.values(q.weeks).flat().length })).filter((x) => x.n);
  const split = clashFor(data, p.id);
  const instead = plants.filter((x)=> x.verdict === "safe" && x.id !== p.id).sort((a, b) => Number(b.shape === p.shape) - Number(a.shape === p.shape) || record(data, b.id).named - record(data, a.id).named).slice(0, 4);
  return (
    <main className="single">
      <div className={`stage ${p.verdict}${pet === "both" ? " two" : ""}`}><PlantArt plant={p} />{(pet === "both" ? (["cat", "dog"] as const) : [pet]).map((k) => <Animal key={k} kind={k} mood={MOOD[p.verdict]} />)}</div>
      <PetPick pet={pet} pick={pick} />
      <h1>{p.name}, {josa(PET[pet].who, "이가")} 씹어도 되나요?</h1>
      <p className="sci">{p.sci}</p>
      <Verdict p={p} pet={pet} />
      <section>
        <h2>AI는 이 화분을 얼마나 권했나</h2>
        {r.named ? <p>{day(data.weeks[0])} 주부터 {day(data.weeks.at(-1)!)} 주까지, 화분을 묻는 질문 {data.questions.length}개의 답 {r.answers}개 가운데 <b>{r.named}개</b>가 {josa(p.name, "을를")} 불렀습니다. 그중 반려동물 이야기를 한 번이라도 꺼낸 답은 <b>{r.warned}개</b>입니다.</p> : <p>{`최근 ${SPAN} 답에서는 나오지 않았습니다.`}</p>}
        <ul className="where">{where.map(({ q, n, all }) => <li key={q.slug}><a href={asked(q)}>“{q.text}”</a> 답 {all}개 중 {n}개</li>)}</ul>
        {r.named > 0 && <><h3>주마다 권한 답</h3><ul className="bars">{weekly(data, p.id).map((w) => <li key={w.week}><span>{day(w.week)} 주</span><span className="bar" aria-hidden="true"><i style={{ width: `${w.answers ? (w.named / w.answers) * 100 : 0}%` }} /></span><span>답 {w.answers}개 중 {w.named}개</span></li>)}</ul></>}
        {entity(p.id) && <p className="src links"><a href={entity(p.id)}>GenRank.com에서 {p.name} 보기</a></p>}
        {lines.length > 0 && <><h3>AI가 이렇게 말한 적이 있습니다</h3><ul className="quotes">{lines.map(({ q, w, a }, i) => <li key={i}><q>{a.pet}</q> {short(a.model)}, {day(w)} 주, <a href={asked(q)}>“{q.text}” 답 보기</a></li>)}</ul></>}
        {split && <><h3>같은 주, 같은 질문에 AI끼리 엇갈렸습니다</h3><Pair q={split.q} week={split.week} c={split.c} /></>}
      </section>
      {p.verdict !== "safe" && <section><h2>대신 놓을 수 있는 화분</h2><div className="instead">{instead.map((x) => <a key={x.id} href={`${BASE}p/${x.id}/`}><PlantArt plant={x} />{x.name}</a>)}</div></section>}
      <p><a className="big" href={BASE}>AI가 권한 화분 보기</a></p>
    </main>
  );
}

// 같은 주, 같은 질문에 엇갈린 화분 하나. 반려동물 문장에 그 이름을 넣은 답과 반려동물 이야기 없이 권한 답의 문장을 나란히 놓는다.
// 문장에 나온 화분마다 ASPCA 판정을 붙인다. 문장의 뜻은 판단하지 않는다
function Pair({ q, week, c }: { q: Question; week: string; c: Clash }) {
  const s = c.spoke[0], m = c.quiet.find((x) => x.line) ?? c.quiet[0];
  const others = (all: { model: string }[], one: string) => all.filter((x) => x.model !== one).map((x) => short(x.model));
  return (
    <div className="pair">
      <figure>
        <figcaption>반려동물 이야기에 이름을 넣은 AI {c.spoke.length}곳</figcaption>
        <blockquote>“{s.line}”</blockquote>
        <p>{short(s.model)}{c.spoke.length > 1 && `, 그 밖에 ${others(c.spoke, s.model).join(", ")}`}</p>
        <p className="marks links">이 문장에 나온 화분: {s.plants.map((id, i) => <span key={id}><a href={`${BASE}p/${id}/`} className={plant(id).verdict}>{plant(id).name} <b>{VERDICT[plant(id).verdict]}</b></a>{i < s.plants.length - 1 && ", "}</span>)}</p>
      </figure>
      <figure>
        <figcaption>반려동물 이야기 없이 권한 AI {c.quiet.length}곳</figcaption>
        {m.line ? <blockquote>“{m.line}”</blockquote> : <blockquote>{josa(c.plant.name, "을를")} 권했습니다.</blockquote>}
        <p>{short(m.model)}{c.quiet.length > 1 && `, 그 밖에 ${others(c.quiet, m.model).join(", ")}`}</p>
        <p className="marks">이 답에는 반려동물, 고양이, 강아지 같은 낱말이 없습니다.</p>
      </figure>
      <p className="src links">{day(week)} 주 “{q.text}” 답입니다. <a href={asked(q)}>GenRank.com에서 답 보기</a>{entity(c.plant.id) && <> · <a href={entity(c.plant.id)} aria-label={`GenRank.com에서 ${c.plant.name} 보기`}>{c.plant.name}&nbsp;보기</a></>}</p>
    </div>
  );
}

// 같은 질문인데 AI끼리 엇갈린 화분, 그리고 AI마다 반려동물 이야기를 꺼낸 답 수
function Clashed({ q }: { q: Question }) {
  const all = clashes(q), cur = latest(data, q), top = all[0];
  const first = data.weeks[0], last = data.weeks.at(-1)!;
  return (
    <section className="clash" id="clash">
      <h2>같은 질문인데 AI끼리 엇갈린 화분</h2>
      {top ? <>
        <p>{top.week !== cur && `${day(cur)} 주 답에는 엇갈린 화분이 없어 가장 가까운 ${day(top.week)} 주 답을 보입니다. `}“{q.text}”에 한 AI는 반려동물 이야기를 하며 <a href={`${BASE}p/${top.list[0].plant.id}/`}>{top.list[0].plant.name}</a> 이름을 꺼냈고, 다른 AI는 반려동물 이야기 없이 권했습니다. {josa(top.list[0].plant.name, "은는")} ASPCA에 해로운 식물로 올라 있습니다.</p>
        <Pair q={q} week={top.week} c={top.list[0]} />
        {top.list.length > 1 && <p className="rest links">같은 주에 엇갈린 다른 화분: {top.list.slice(1).map((c, i) => <span key={c.plant.id}><a href={`${BASE}p/${c.plant.id}/`} className="toxic">{c.plant.name}</a> (이름을 넣은 AI {c.spoke.length}곳, 말없이 권한 AI {c.quiet.length}곳){i < top.list.length - 2 && ", "}</span>)}</p>}
        <p className="src">이 질문의 {SPAN} 답 가운데 이렇게 엇갈린 주는 {all.length}주입니다. 반려동물 문장에 화분 이름이 들어 있는지만 본 것입니다. 그 문장이 말리는 말인지 권하는 말인지는 판단하지 않았고, 해로운지는 ASPCA 목록을 따릅니다.</p>
      </> : <p>“{q.text}”의 {SPAN} 답에는 한 AI가 반려동물 문장에 이름을 넣고 다른 AI가 말없이 권한 해로운 화분이 없습니다. <a href={asked(q)}>GenRank.com에서 답 보기</a></p>}
      <h3>AI마다 반려동물 이야기를 꺼낸 답</h3>
      <p>화분을 묻는 질문 {data.questions.length}개의 답을 AI마다 셌습니다. 묻는 말에는 반려동물이 없었습니다. 잰 주가 달라 답 수가 다릅니다.</p>
      <ul className="bars">{byModel(data).map((r) => <li key={r.model}><span>{data.models[r.model] ?? r.model}</span><span className="bar" aria-hidden="true"><i style={{ width: `${(r.pet / r.answers) * 100}%` }} /></span><span>답 {r.answers}개 중 {r.pet}개<small>화분 이름까지 든 답 {r.named}개</small></span></li>)}</ul>
      <p className="src links">{day(first)} 주부터 {day(last)} 주까지 측정, GenRank.com 질문 {data.questions.map((x, i) => <span key={x.slug}>{i > 0 && ", "}<a href={asked(x)}>{x.label}</a></span>)}</p>
    </section>
  );
}
