/** 다음 답이 화면에 올라오는 날: 측정 주(일요일)의 다음 주 월요일 저녁 8시(한국) */
export function nextLook(week: string): Date {
  const d = new Date(`${week}T11:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 8);
  return d;
}

const DAY = 86_400_000;

/** 새 답이 올라올 때를 넘긴 날 수. 다음 주 월요일 저녁 8시에서 하루가 지나면 1이다. */
export function late(week: string, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - nextLook(week).getTime()) / DAY));
}

/** 지금 뒤로 가장 가까운, 답이 올라오는 월요일 저녁 8시 */
export function upcoming(week: string, now: Date): Date {
  const d = nextLook(week);
  while (d <= now) d.setUTCDate(d.getUTCDate() + 7);
  return d;
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const esc = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");

export function ics(week: string, mine: string[], url: string, at = nextLook(week)): string {
  const end = new Date(at.getTime() + 10 * 60_000);
  const memo = `${mine.length ? `우리 집 화분: ${mine.join(", ")}\n` : ""}AI가 새로 권한 화분을 확인하는 날입니다.\n${url}`;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//can-i-chew//KO", "BEGIN:VEVENT", `UID:chew-${stamp(at).slice(0, 8)}@can-i-chew`, `DTSTAMP:${stamp(at)}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc("AI가 새로 권한 화분, 씹어도 되나 보기")}`, `DESCRIPTION:${esc(memo)}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${esc("씹어도 되나요")}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
