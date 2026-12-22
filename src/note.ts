export type NoteInfo = { who: string; buy: string[]; avoid: string[]; ask: string[]; week: string; label: string };

const rows = (n: NoteInfo): [string, string[]][] => [["사도 되는 것", n.buy], ["빼 주세요", n.avoid], ["학명을 물어볼 것", n.ask]];
const kin = (who: string) => who + (who.endsWith("지") || who.endsWith("이") ? "를" : "을");

// 붙여 넣은 답으로 만든 쪽지에는 GenRank 측정 주가 없다
const source = (n: NoteInfo) => (n.week ? `독성 정보: ASPCA, AI 추천 기록: GenRank.com ${n.week} 주` : "독성 정보: ASPCA");
const INK: Record<string, string> = { "사도 되는 것": "#2c6a4b", "빼 주세요": "#b0351f", "학명을 물어볼 것": "#55635b" };

export const noteText = (n: NoteInfo) => `${kin(n.who)} 키웁니다.\n${rows(n).filter(([, l]) => l.length).map(([h, l]) => `${h}: ${l.join(", ")}`).join("\n")}\n(${source(n)})`;

export async function drawNote(n: NoteInfo): Promise<Blob> {
  await Promise.all([document.fonts.load('60px "Bagel Fat One"', noteText(n)), document.fonts.load('600 40px "IBM Plex Sans KR"', noteText(n)), document.fonts.load('400 28px "IBM Plex Sans KR"', `독성 정보 ASPCA · AI 추천 기록 ${n.week}`)]).catch(() => {});
  const c = document.createElement("canvas"); const g = c.getContext("2d")!;
  const W = 1080, X = 90, room = W - X * 2;
  const wrap = (words: string[]) => {
    g.font = '600 46px "IBM Plex Sans KR", sans-serif';
    const out: string[] = []; let line = "";
    words.forEach((w, i) => { const add = w + (i < words.length - 1 ? ", " : ""); if (line && g.measureText(line + add).width > room) { out.push(line); line = add; } else line += add; });
    return [...out, line];
  };
  const blocks = rows(n).filter(([, l]) => l.length).map(([h, l]) => [h, wrap(l)] as const);
  const H = 400 + blocks.reduce((s, [, l]) => s + 110 + l.length * 64, 0) + 90;
  c.width = W; c.height = H;
  g.fillStyle = "#fffdf8"; g.fillRect(0, 0, W, H); g.fillStyle = "#2c6a4b"; g.fillRect(0, 0, W, 40);
  g.fillStyle = "#20302a"; g.font = '84px "Bagel Fat One", sans-serif'; g.fillText(`${kin(n.who)}`, X, 170); g.fillText("키웁니다", X, 270);
  let y = 390;
  blocks.forEach(([h, l]) => {
    g.fillStyle = INK[h]; g.font = '44px "Bagel Fat One", sans-serif'; g.fillText(h, X, y);
    g.fillStyle = "#20302a"; g.font = '600 46px "IBM Plex Sans KR", sans-serif'; l.forEach((t, k) => g.fillText(t, X, y + 66 + k * 64)); y += 110 + l.length * 64;
  });
  g.fillStyle = "#55635b"; g.font = '400 28px "IBM Plex Sans KR", sans-serif'; g.fillText(source(n).replaceAll(": ", " ").replace(", ", " · "), X, H - 50);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("빈 그림"))), "image/png"));
}
