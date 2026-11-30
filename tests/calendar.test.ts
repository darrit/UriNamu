import { describe, expect, it } from "vitest";
import {
  allDates,
  dateTitle,
  familyDates,
  filterDates,
  monthCells,
  monthOccurrences,
  sortDates,
  yearsBetween,
} from "../src/calendar";
import { buildIcs } from "../src/ics";
import { newPerson, unionKey, type Family, type Person } from "../src/domain";

const person = (id: string, name: string, extra: Partial<Person> = {}): Person => ({
  ...newPerson(),
  id,
  name,
  ...extra,
});

const family: Family = {
  version: 2,
  name: "Test",
  members: [
    person("a", "Anna", { born: "1960-03-14" }),
    person("b", "Ben", { born: "1958", died: "2020-01-02" }),
    person("c", "Cleo", { born: "1996-02-29" }),
    person("d", "Dana"),
  ],
  unions: [
    {
      id: unionKey("a", "b"),
      a: "a",
      b: "b",
      status: "active",
      ended: false,
      marriage: "married",
      marriedOn: "1984-03-14",
    },
    {
      id: unionKey("c", "d"),
      a: "c",
      b: "d",
      status: "active",
      ended: false,
      marriage: "unspecified",
    },
  ],
};
const items = familyDates(family);

describe("Familientermine", () => {
  it("sammelt jede Person und nur Ehen", () => {
    expect(items.filter((i) => i.kind === "birth")).toHaveLength(4);
    const weddings = items.filter((i) => i.kind === "wedding");
    expect(weddings).toHaveLength(1);
    expect(dateTitle(weddings[0])).toBe("Anna & Ben †");
  });

  it("filtert nach Art, Verstorbenen und Suche", () => {
    expect(filterDates(items, { ...allDates, deceased: false })).toHaveLength(3);
    expect(filterDates(items, { ...allDates, weddings: false })).toHaveLength(4);
    expect(filterDates(items, allDates, "ben")).toHaveLength(2);
  });

  it("setzt nur vollständige Daten in den Monat, nie vor dem Ursprungsjahr", () => {
    expect(
      monthOccurrences(items, 2026, 3).map((o) => [o.item.kind, o.day, o.years]),
    ).toEqual([
      ["birth", 14, 66],
      ["wedding", 14, 42],
    ]);
    expect(monthOccurrences(items, 1970, 3)).toHaveLength(1);
    expect(monthOccurrences(items, 2026, 1)).toHaveLength(0);
  });

  it("zeigt den 29. Februar in anderen Jahren am 28.", () => {
    expect(monthOccurrences(items, 2027, 2)[0].day).toBe(28);
    expect(monthOccurrences(items, 2028, 2)[0].day).toBe(29);
  });

  it("legt Wochen mit gewähltem Wochenbeginn an", () => {
    // 1 November 2026 is a Sunday.
    expect(monthCells(2026, 11, 0)[0]).toBe(1);
    expect(monthCells(2026, 11, 1).indexOf(1)).toBe(6);
    expect(monthCells(2026, 11, 1).length % 7).toBe(0);
    expect(monthCells(2028, 2, 1).filter(Boolean)).toHaveLength(29);
  });

  it("sortiert nach Jahreslauf mit unbekannten Daten am Ende", () => {
    const births = items.filter((i) => i.kind === "birth");
    expect(sortDates(births, "calendar").map((i) => i.id)).toEqual(["c", "a", "b", "d"]);
    expect(sortDates(births, "date").map((i) => i.id)).toEqual(["b", "a", "c", "d"]);
    expect(yearsBetween("1960-03-14", "2026-03-13")).toBe(65);
    expect(yearsBetween("1960-03-14", "2026-03-14")).toBe(66);
  });
});

describe("ICS-Export", () => {
  const build = (list = items, summary = "Termin") =>
    buildIcs(
      list,
      {
        calendarName: "Familie; Test, eins",
        summary: () => summary,
        description: () => "Zeile 1\nZeile 2",
      },
      new Date("2026-11-30T10:20:30.456Z"),
    );

  it("schreibt jährliche ganztägige Termine nur für vollständige Daten", () => {
    const ics = build();
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain("DTSTAMP:20261130T102030Z\r\n");
    expect(ics).toContain("DTSTART;VALUE=DATE:19600314\r\nDTEND;VALUE=DATE:19600315\r\nRRULE:FREQ=YEARLY\r\n");
    expect(ics).toContain("UID:birth-a@urinamu\r\n");
    expect(ics).toContain("UID:wedding-a%7Cb@urinamu\r\n");
    expect(ics).toContain("X-WR-CALNAME:Familie\\; Test\\, eins\r\n");
    expect(ics).toContain("DESCRIPTION:Zeile 1\\nZeile 2\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });

  it("wiederholt den 29. Februar jedes Jahr", () => {
    expect(build([items[2]])).toContain("RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1");
  });

  it("beginnt sehr alte Termine erst 1900", () => {
    const old = { ...items[0], date: "1750-12-31" };
    expect(build([old])).toContain("DTSTART;VALUE=DATE:19001231\r\nDTEND;VALUE=DATE:19010101");
  });

  it("bricht lange Zeilen bei 75 Byte um, ohne Zeichen zu teilen", () => {
    const summary = "가족 家族 ".repeat(20);
    const ics = build([items[0]], summary);
    for (const line of ics.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, "")).toContain(`SUMMARY:${summary}`);
  });
});
