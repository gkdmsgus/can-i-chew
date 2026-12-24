import type { ReactNode } from "react";
import type { Plant } from "./shelf";

const G = ["#347a52", "#4c9866", "#255c40", "#79b583"];
const Leaf = ({ x, y, l, w, a, c, children }: { x: number; y: number; l: number; w: number; a: number; c: string; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}><path d={`M0 0C${w} ${-l * 0.25} ${w * 0.8} ${-l * 0.8} 0 ${-l}C${-w * 0.8} ${-l * 0.8} ${-w} ${-l * 0.25} 0 0Z`} fill={c} stroke={c === "#fff" ? "#7d8a83" : undefined} strokeWidth="1.2" />{children}</g>
);
const Heart = ({ x, y, s, a, c }: { x: number; y: number; s: number; a: number; c: string }) => (
  <path transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} d="M0 0C-7-8-13-1-10 6-7 13-2 16 0 20 2 16 7 13 10 6 13-1 7-8 0 0Z" fill={c} />
);
const point = (x: number, y: number, a: number, r: number): [number, number] => [x + Math.sin((a * Math.PI) / 180) * r, y - Math.cos((a * Math.PI) / 180) * r];

function Frond({ a, l, c, n = 7, from = 2, spread = 44, leaf = 19 }: { a: number; l: number; c: string; n?: number; from?: number; spread?: number; leaf?: number }) {
  // 줄기가 바깥으로 휘고 잎이 양쪽으로 달린다
  const bits: ReactNode[] = [];
  let [x, y] = [50, 90], t = a * 0.3;
  for (let i = 0; i < n; i++) {
    const [nx, ny] = point(x, y, t, l / n);
    bits.push(<line key={`s${i}`} x1={x} y1={y} x2={nx} y2={ny} stroke={c} strokeWidth="2.2" strokeLinecap="round" />);
    if (i >= from) for (const k of [-1, 1]) bits.push(<Leaf key={`${i}${k}`} x={nx} y={ny} l={leaf - i} w={3.4} a={t + k * spread} c={c} />);
    [x, y] = [nx, ny]; t += a * 0.16;
  }
  return <>{bits}<Leaf x={x} y={y} l={12} w={3.4} a={t} c={c} /></>;
}

// 덩굴의 줄기와 잎 자리
const VINE = <path d="M46 88C26 60 20 78 14 112M54 88C76 56 82 80 88 116M50 88C48 62 54 52 50 40" stroke={G[2]} strokeWidth="2.4" fill="none" />;
const SPOTS = [[30, 66, .85, 20, 1], [20, 76, .8, 40, 0], [13, 94, .8, 10, 1], [70, 62, .9, -20, 0], [82, 74, .85, -40, 1], [88, 95, .8, -8, 0], [44, 50, .95, 40, 1], [57, 44, .95, -40, 0], [50, 26, .9, 0, 1], [36, 74, .8, 60, 2], [63, 72, .8, -60, 2]];
const Star = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}>{[0, 60, 120, 180, 240, 300].map((a) => { const [px, py] = point(0, 0, a, 6.4); return <g key={a} transform={`translate(${px} ${py}) rotate(${a})`}><path d="M0-4.6L3.6 2.2H-3.6Z" fill="#f7d3dc" stroke="#b5677a" strokeWidth=".6" /><circle cy=".4" r="1.4" fill="#9b3a54" /></g>; })}</g>;

// 같은 꼴로 묶인 화분 가운데 같은 선반에 놓이면 헷갈리는 것은 따로 그린다
const ONLY: Record<string, () => ReactNode> = {
  // 호야: 두껍고 둥근 잎에 옅은 점, 분홍 별꽃 송이
  hoya: () => <>{VINE}{SPOTS.map(([x, y, s, a, c], i) => <Leaf key={i} x={x} y={y + 2} l={21 * s} w={11 * s} a={a + 180} c={["#5f9470", "#4f8361", "#3f6f50"][c]}><circle cx="2" cy={-8 * s} r="1.3" fill="#dde8cf" /><circle cx="-2.5" cy={-13 * s} r="1.1" fill="#dde8cf" /><circle cx="1" cy={-17 * s} r=".9" fill="#dde8cf" /></Leaf>)}<Star x={50} y={24} /><Star x={80} y={60} /></>,
  // 안시리움: 진한 하트 잎과 붉은 불염포, 노란 꽃대
  anthurium: () => <>{[[-48, 40, 2], [46, 42, 0], [-20, 50, 0], [20, 48, 2]].map(([a, l, c], i) => { const [x, y] = point(50, 92, a, l); return <g key={i}><path d={`M50 92L${x} ${y}`} stroke={G[2]} strokeWidth="2" /><Heart x={x} y={y - 4} s={1.15} a={a + 180} c={G[c]} /></g>; })}
    {[[-14, 72], [16, 64]].map(([a, l], i) => { const [x, y] = point(50, 92, a, l); return <g key={i}><path d={`M50 92L${x} ${y}`} stroke={G[3]} strokeWidth="2.2" /><Heart x={x} y={y + 2} s={1.25} a={a + 180} c="#c4373f" /><path d={`M${x} ${y - 2}L${point(x, y - 2, a + 18, 13).join(" ")}`} stroke="#f2cf4a" strokeWidth="3.2" strokeLinecap="round" /></g>; })}</>,
  // 아레카야자: 노란 줄기가 여럿 올라오고 연두빛 잎이 넓게 휜다
  areca: () => <>{[-10, 0, 9].map((a) => <path key={a} d={`M50 92L${point(50, 92, a, 26).join(" ")}`} stroke="#d8b84a" strokeWidth="3" strokeLinecap="round" />)}{[-52, 50, -30, 28, -10, 9].map((a, i) => <Frond key={a} a={a} l={70} c={["#6fae5a", "#86bf68", "#5c9c4c"][i % 3]} />)}</>,
  // 소철: 굵고 짧은 밑동에서 빳빳하고 짙은 잎이 둥글게 퍼진다 (멕시코소철, 야자와 한 선반에 놓여도 가려 보이게)
  sago: () => <><path d="M50 90V66" stroke="#6b4a2e" strokeWidth="13" strokeLinecap="round" /><g transform="translate(0 -22)">{[-66, 62, -42, 38, -20, 17, 0].map((a, i) => <Frond key={a} a={a} l={46} c={["#1f5a3c", "#2a6b47", "#174a31"][i % 3]} n={9} from={2} spread={74} leaf={14} />)}</g></>,
  // 켄차야자: 가늘고 긴 줄기 끝에서 잎이 아래로 늘어진다
  kentia: () => <>{[-38, 34, -19, 15, -2].map((a, i) => <Frond key={a} a={a} l={80} c={["#2f6b48", "#3c7d55", "#285e40"][i % 3]} n={11} from={5} spread={66} leaf={21} />)}</>,
};

const shapes: Record<string, () => ReactNode> = {
  sword: () => [[-24, 58, 0], [24, 62, 1], [-11, 76, 1], [12, 72, 0], [0, 84, 2]].map(([a, l, c], i) => <Leaf key={i} x={50 + a / 3} y={92} l={l} w={9} a={a} c={G[c]}><path d={`M0-4C3 ${-l * 0.4} 2 ${-l * 0.7} 0 ${-l + 6}`} stroke="#cfe07a" strokeWidth="2.4" fill="none" /></Leaf>),
  rod: () => [[-17, 54, 0], [17, 60, 2], [-8, 72, 1], [9, 68, 0], [0, 80, 1]].map(([a, l, c], i) => <rect key={i} x={46} y={92 - l} width="8" height={l} rx="4" fill={G[c]} transform={`rotate(${a} 50 92)`} />),
  // 하트 잎에 노란 줄무늬(스킨답서스, 아이비 같은 덩굴)
  vine: () => <>{VINE}{SPOTS.map(([x, y, s, a, c], i) => <g key={i}><Heart x={x} y={y} s={s} a={a} c={G[c]} />{i % 2 === 0 && <path transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} d="M-1 4C-4 9-2 14 0 17" stroke="#e3d36a" strokeWidth="2" fill="none" strokeLinecap="round" />}</g>)}</>,
  zz: () => [-34, -13, 11, 33].map((a, j) => { const l = 78 - Math.abs(a) * 0.5; return <g key={a} transform={`translate(50 92) rotate(${a})`}><path d={`M0 0V${-l}`} stroke={G[2]} strokeWidth="3.4" />{Array.from({ length: 6 }, (_, i) => [-1, 1].map((k) => <Leaf key={`${i}${k}`} x={0} y={-18 - i * ((l - 20) / 6)} l={14} w={6} a={k * 58} c={G[(i + j) % 2]} />))}<Leaf x={0} y={-l + 3} l={13} w={6} a={0} c={G[1]} /></g>; }),
  tree: () => <><path d="M50 92V34M50 66L36 50M50 58L66 44" stroke="#7a4a2b" strokeWidth="4" fill="none" strokeLinecap="round" />
    {[[36, 52, 26, 11, -58, 0], [36, 52, 24, 11, -8, 1], [66, 46, 26, 11, 62, 1], [66, 46, 24, 11, 14, 0], [50, 40, 28, 12, -34, 2], [50, 40, 28, 12, 36, 0], [50, 38, 30, 12, 0, 1], [50, 70, 22, 9, 70, 2], [50, 74, 20, 9, -72, 1]].map(([x, y, l, w, a, c], i) => <Leaf key={i} x={x} y={y} l={l} w={w} a={a} c={G[c]}><path d={`M0-2V${-l + 5}`} stroke="#9fd6a0" strokeWidth="1.2" /></Leaf>)}</>,
  split: () => <><path d="M50 92C46 70 32 62 26 52M50 92C54 66 70 62 76 50M50 92V40" stroke={G[2]} strokeWidth="3" fill="none" />
    {[[26, 38, 1.55, 32, 0], [76, 36, 1.55, -32, 1], [50, 14, 1.75, 0, 0], [40, 62, 1.1, 58, 2], [62, 64, 1.1, -58, 2]].map(([x, y, s, a, c], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M0 0C-7-8-14-2-12 4L-6 5-12.500 7C-12 10-10 12-9 13L-4 10-7 15C-4 18-1 19 0 21 1 19 4 18 7 15L4 10 9 13C10 12 12 10 12.500 7L6 5 12 4C14-2 7-8 0 0Z" fill={G[c]} /></g>)}</>,
  spathe: () => <>{[[-44, 46, 0], [44, 48, 1], [-20, 56, 1], [22, 56, 2], [0, 48, 0]].map(([a, l, c], i) => <Leaf key={i} x={50} y={92} l={l} w={11} a={a} c={G[c]} />)}
    {[[-15, 80], [13, 72], [30, 58]].map(([a, l], i) => <g key={i} transform={`translate(50 92) rotate(${a})`}><path d={`M0 0V${-l + 14}`} stroke={G[3]} strokeWidth="2.2" /><Leaf x={0} y={-l + 18} l={22} w={9} a={8} c="#fff" /><path d={`M1 ${-l + 14}V${-l + 5}`} stroke="#f4c531" strokeWidth="3.4" strokeLinecap="round" /></g>)}</>,
  spiky: () => <><path d="M50 92V52M50 74L62 62" stroke="#7a4a2b" strokeWidth="4.600" strokeLinecap="round" />{[-100, -74, -50, -27, -6, 14, 36, 58, 82, 104].map((a, i) => <Leaf key={a} x={50} y={54} l={40 - Math.abs(a) / 9} w={4.4} a={a} c={G[i % 3]} />)}{[30, 62, 92].map((a, i) => <Leaf key={a} x={63} y={62} l={24} w={3.8} a={a} c={G[i]} />)}</>,
  banana: () => [[-40, 62, 0], [38, 64, 1], [-17, 80, 1], [16, 76, 2], [0, 88, 0]].map(([a, l, c], i) => <g key={i} transform={`translate(50 92) rotate(${a})`}><path d={`M0 0V${-l + 20}`} stroke={G[3]} strokeWidth="3.6" /><Leaf x={0} y={-l * 0.36} l={l * 0.64} w={14} a={0} c={G[c]}><path d={`M0-3V${-l * 0.6}`} stroke="#9fd6a0" strokeWidth="1.500" /></Leaf></g>),
  palm: () => <>{[-50, 48, -29, 27, -9, 10].map((a, i) => <Frond key={a} a={a} l={72} c={G[i % 3]} />)}</>,
  tall: () => <>{[-44, 40, -15, 14].map((a, i) => <Frond key={a} a={a} l={82} c={G[(i + 1) % 3]} n={8} />)}</>,
  fan: () => <>{[[26, 56, -34], [74, 54, 34], [38, 32, -12], [63, 34, 14], [50, 62, 0]].map(([x, y, b], j) => <g key={j}><path d={`M50 92L${x} ${y}`} stroke="#7a4a2b" strokeWidth="2.600" />{[-78, -52, -26, 0, 26, 52, 78].map((a) => <Leaf key={a} x={x} y={y} l={23} w={3.600} a={a + b} c={G[j % 3]} />)}</g>)}</>,
  braid: () => <><path d="M45 92C58 80 42 70 55 58 44 50 52 46 50 42M55 92C42 80 58 70 45 58 56 50 48 46 50 42" stroke="#9a6a3c" strokeWidth="5" fill="none" strokeLinecap="round" />
    {[[50, 42, 0], [32, 34, -40], [68, 34, 40]].map(([x, y, b], j) => <g key={j}><path d={`M50 44L${x} ${y}`} stroke={G[2]} strokeWidth="2.4" />{[-76, -38, 0, 38, 76].map((a, i) => <Leaf key={a} x={x} y={y} l={25} w={7} a={a + b} c={G[(i + j) % 2]} />)}</g>)}</>,
  orchid: () => <>{[[-64, 38, 0], [62, 38, 1], [-30, 30, 2]].map(([a, l, c], i) => <Leaf key={i} x={50} y={92} l={l} w={10} a={a} c={G[c]} />)}<path d="M50 92C48 60 44 30 62 20 76 13 84 24 88 34" stroke={G[2]} strokeWidth="2.600" fill="none" />
    {[[50, 42], [54, 24], [70, 16], [84, 26], [90, 42]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-6" rx="4.6" ry="6.4" fill="#fff" stroke="#7d8a83" strokeWidth=".6" transform={`rotate(${a})`} />)}<circle r="3" fill="#e0707f" /></g>)}</>,
  fern: () => [-84, 82, -58, 56, -34, 32, -12, 12].map((a, i) => <path key={a} d={`M50 92C${50 + a * 0.12} ${58 - (i % 3) * 5} ${50 + a * 0.35} ${34 + Math.abs(a) * 0.12} ${50 + a * 0.56} ${26 + Math.abs(a) * 0.62}`} stroke={G[i % 3]} strokeWidth="6.500" strokeLinecap="round" fill="none" />),
};

const POTS = ["#c9704a", "#fffdf8", "#8f9f97", "#dba679"];
const EDGE = "#20302a";
// 같은 나무꼴이라도 잎의 크기와 빛깔을 실제 식물에 가깝게 달리한다
const TREE: Record<string, { c: string[]; w: number; l: number; vein: string; small?: boolean }> = {
  rubber: { c: ["#234a3a", "#2f5c46", "#5b3a35"], w: 1.15, l: 1.05, vein: "#7d9c86" }, bengal: { c: ["#4f9a5d", "#66ad6c", "#3f854f"], w: 1.05, l: 1, vein: "#e3eec0" },
  fiddle: { c: ["#3d7f45", "#52934f", "#2f6b3c"], w: 1.55, l: 1.12, vein: "#c4dba0" }, benjamin: { c: ["#3f8a55", "#5aa268", "#2f7046"], w: .8, l: .7, vein: "#5aa268", small: true },
  eucalyptus: { c: ["#7fa39a", "#93b3a8", "#6a9186"], w: 1.5, l: .62, vein: "#93b3a8", small: true },
  aglaonema: { c: ["#6d9c78", "#c9797c", "#4e8260"], w: 1.2, l: 1.1, vein: "#f0d9cf" }, peperomia: { c: ["#4c8a5a", "#6aa56d", "#3a7549"], w: 1.4, l: .7, vein: "#4c8a5a" },
};
function Tree({ c, w, l, vein, small }: { c: string[]; w: number; l: number; vein: string; small?: boolean }) {
  const spots = small
    ? [[30, 44], [38, 32], [50, 26], [62, 32], [70, 44], [42, 46], [58, 46], [50, 40], [34, 56], [66, 56]].flatMap(([x, y], i) => [[x, y, -50 + i * 11, i], [x, y, 40 + i * 9, i + 1], [x, y, 150 - i * 13, i + 2]])
    : [[36, 54, -62, 0], [36, 52, -14, 1], [66, 48, 62, 1], [66, 48, 16, 0], [50, 42, -34, 2], [50, 42, 36, 0], [50, 40, 0, 1], [50, 72, 70, 2], [50, 76, -72, 1]];
  return <><path d="M50 92V34M50 66L36 50M50 58L66 44" stroke="#8a5f3f" strokeWidth={small ? 3 : 4} fill="none" strokeLinecap="round" />{spots.map(([x, y, a, k], i) => <Leaf key={i} x={x} y={y} l={(small ? 18 : 27) * l} w={(small ? 7 : 11) * w} a={a} c={c[k % 3]}>{!small && <path d={`M0-2V${-25 * l}`} stroke={vein} strokeWidth="1.3" />}</Leaf>)}</>;
}

// 꽃집의 꽃: 줄기 셋에 잎, 끝에 꽃. 꽃의 꼴과 빛깔을 화분마다 달리해 같은 선반에서 가려 보이게 한다. 흰 꽃은 벽에 묻혀 쓰지 않는다
const BLOOM: Record<string, { c: string; k: "cup" | "star" | "round" | "ball" | "spike"; mid?: string }> = {
  lily: { c: "#f3b8c6", k: "star", mid: "#c7566f" }, daylily: { c: "#f0932e", k: "star", mid: "#f6d04a" }, tulip: { c: "#d9443f", k: "cup", mid: "#b0302c" }, mum: { c: "#f2c230", k: "round", mid: "#d99a1c" },
  hydrangea: { c: "#7f9fd6", k: "ball", mid: "#5f7fc0" }, kalanchoe: { c: "#e8663a", k: "ball", mid: "#f3a63b" }, lavender: { c: "#8a6fc0", k: "spike" }, rose: { c: "#d8475f", k: "round", mid: "#a82c46" },
};
function Bloom({ c, k, mid = c }: { c: string; k: string; mid?: string }) {
  return <>{[[-22, 60], [20, 56], [0, 76]].map(([a, l], i) => {
    const [x, y] = point(50, 92, a, l);
    return <g key={i}>
      <path d={`M50 92L${x} ${y}`} stroke={G[2]} strokeWidth="2.4" strokeLinecap="round" />
      <Leaf x={(50 + x) / 2} y={(92 + y) / 2 + 6} l={k === "spike" ? 16 : 22} w={k === "cup" ? 7 : 5} a={a + (i % 2 ? 52 : -52)} c={G[i % 3]} />
      <g transform={`translate(${x} ${y})`}>
        {k === "cup" && <path d="M-9-2C-9-18-5-20-4-12L0-20 4-12C5-20 9-18 9-2 9 6-9 6-9-2Z" fill={c} stroke={mid} strokeWidth=".8" />}
        {k === "star" && <>{[0, 60, 120, 180, 240, 300].map((r) => <Leaf key={r} x={0} y={0} l={13} w={4.6} a={r} c={c} />)}<circle r="2.6" fill={mid} /></>}
        {k === "round" && <><circle r="10" fill={c} /><circle r="6.4" fill={mid} opacity=".55" /><circle r="3" fill={c} /></>}
        {k === "ball" && [[0, 0], [-6, -4], [6, -4], [-4, 5], [5, 5], [0, -9]].map(([dx, dy], j) => <circle key={j} cx={dx} cy={dy} r="4.4" fill={j % 2 ? mid : c} />)}
        {k === "spike" && [0, 1, 2, 3, 4].map((j) => <ellipse key={j} cx={0} cy={4 - j * 4.2} rx={4.4 - j * 0.5} ry="3" fill={c} />)}
      </g>
    </g>;
  })}</>;
}

export function PlantArt({ plant }: { plant: Plant }) {
  // 화분 색은 이름으로 정하되, 헷갈리는 짝과 같은 색이 되면 바꾼다(켄차야자, 아레카야자는 테이블야자와 같은 흙색이었다)
  const pot = plant.id === "kentia" ? POTS[2] : plant.id === "areca" ? POTS[3] : POTS[[...plant.id].reduce((n, c) => n + c.charCodeAt(0), 0) % POTS.length];
  const p = <g><path d="M30 88H70L65 120H35Z" fill={pot} stroke={EDGE} strokeWidth="1.2" /><rect x="27" y="84" width="46" height="9" rx="2" fill={pot} stroke={EDGE} strokeWidth="1.2" /></g>;
  const art = plant.id === "clivia" ? <>{[[-42, 50, 0], [40, 52, 1], [-24, 60, 1], [22, 58, 2]].map(([a, l, c]) => <Leaf key={a} x={50} y={92} l={l} w={9} a={a} c={G[c]} />)}<path d="M50 90V34" stroke="#5bb36f" strokeWidth="4" />{[-52, -18, 18, 52].map((a) => <Leaf key={a} x={50} y={36} l={20} w={7} a={a} c="#e9813b" />)}</> : BLOOM[plant.id] ? <Bloom {...BLOOM[plant.id]} /> : TREE[plant.id] ? <Tree {...TREE[plant.id]} /> : (ONLY[plant.id] ?? shapes[plant.shape] ?? shapes.tree)();
  return <svg viewBox="0 0 100 122" aria-hidden="true" className="art">{plant.shape === "vine" ? <>{p}{art}</> : <>{art}{p}</>}</svg>;
}

export function Animal({ kind, mood }: { kind: "cat" | "dog"; mood: "walk" | "yuck" | "ok" | "huh" }) {
  const ink = kind === "cat" ? "#262a2b" : "#a5693c";
  const eye = mood === "yuck" ? <path d="M78 27l6 4-6 4M94 27l-6 4 6 4" stroke="#fffdf8" strokeWidth="2" fill="none" /> : mood === "ok" ? <path d="M77 32q3.500-5 7 0M89 32q3.500-5 7 0" stroke="#fffdf8" strokeWidth="2" fill="none" /> : <><circle cx="81" cy="30" r="3.4" fill="#fffdf8" /><circle cx="93" cy="30" r="3.4" fill="#fffdf8" /><circle cx={mood === "huh" ? 81 : 82.4} cy={mood === "huh" ? 28.600 : 30.500} r="1.700" fill="#262a2b" /><circle cx={mood === "huh" ? 93 : 94.4} cy={mood === "huh" ? 28.600 : 30.500} r="1.700" fill="#262a2b" /></>;
  return (
    <svg viewBox="0 0 116 82" aria-hidden="true" className={`animal ${mood}`}>
      {kind === "cat" ? <path className="tail" d="M22 50C2 46 4 24 14 12" stroke={ink} strokeWidth="7" strokeLinecap="round" fill="none" /> : <path className="tail" d="M22 46C10 42 8 34 10 26" stroke={ink} strokeWidth="8" strokeLinecap="round" fill="none" />}
      <g className="legs" stroke={ink} strokeWidth="8" strokeLinecap="round"><path className="l1" d="M28 56V76" /><path className="l2" d="M40 58V76" /><path className="l3" d="M64 58V76" /><path className="l4" d="M75 56V76" /></g>
      <rect x="18" y="36" width="64" height="28" rx="14" fill={ink} />
      {kind === "cat" ? <path d="M70 32V8L80 16H94L104 8V32C104 44 96 48 87 48S70 44 70 32Z" fill={ink} /> : <><path d="M70 30C70 16 78 12 87 12S104 16 104 30 97 48 87 48 70 44 70 30Z" fill={ink} /><path d="M73 14C62 14 62 34 68 38 74 34 76 24 76 16ZM101 14C112 14 112 34 106 38 100 34 98 24 98 16Z" fill="#7a4a28" /></>}
      {eye}<path d="M85 37h5l-2.500 3z" fill="#e0707f" />
      {mood === "yuck" && <path d="M85 42q2.500 9 5.500 0z" fill="#e0707f" />}
    </svg>
  );
}
