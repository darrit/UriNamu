/** iCalendar (RFC 5545) export of births, wedding days and deaths as yearly all-day events. */
import { anniversary, hasDay, isoDay, type FamilyDate } from "./calendar";

export interface IcsText {
  calendarName: string;
  summary: (item: FamilyDate) => string;
  description: (item: FamilyDate) => string;
}

/** Several calendar programs reject or misplace events that start much earlier. */
const EARLIEST_YEAR = 1900;

const escapeText = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");

/** Lines are at most 75 bytes. A multi-byte character is never split. */
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "";
  let used = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (used + size > 75) {
      result += "\r\n ";
      used = 1;
    }
    result += char;
    used += size;
  }
  return result;
}

const compact = (iso: string) => iso.replace(/-/g, "");

function nextDay(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day + 1));
  return isoDay(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
  );
}

/** Entries without a complete date are left out. */
export function buildIcs(
  items: FamilyDate[],
  text: IcsText,
  now = new Date(),
): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//UriNamu//Family dates//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(text.calendarName)}`,
  ];
  for (const item of items.filter(hasDay)) {
    const year = Math.max(Number(item.date.slice(0, 4)), EARLIEST_YEAR);
    const { month, day } = anniversary(item.date, year);
    lines.push(
      "BEGIN:VEVENT",
      // The same id on every export lets calendar programs recognise the event again.
      `UID:${item.kind}-${encodeURIComponent(item.id)}@urinamu`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(isoDay(year, month, day))}`,
      `DTEND;VALUE=DATE:${compact(nextDay(year, month, day))}`,
      // A 29 February date recurs on the last day of February, so it appears every year.
      item.date.slice(5) === "02-29"
        ? "RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1"
        : "RRULE:FREQ=YEARLY",
      `SUMMARY:${escapeText(text.summary(item))}`,
      `DESCRIPTION:${escapeText(text.description(item))}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}
