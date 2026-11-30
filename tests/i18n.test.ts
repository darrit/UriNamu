import { afterEach, describe, expect, it, vi } from "vitest";
import { getLocale, languagePrompt, localeTag, setLocale, shown, t, text, timeOptions } from "../src/i18n";
import { years, type Person } from "../src/domain";
import { de } from "../src/locales/de";
import { en } from "../src/locales/en";
import { ko } from "../src/locales/ko";
import demo from "../src/demo.json";
import { ja } from "../src/locales/ja";
import { defaultPreferences, loadPreferences, savePreferences } from "../src/preferences";

afterEach(() => {
  setLocale("de");
  vi.unstubAllGlobals();
});

describe("Sprachen", () => {
  it("beginnt auf Deutsch und wechselt die Oberfläche sofort", () => {
    expect(getLocale()).toBe("de");
    expect(t("settings")).toBe("Einstellungen");
    expect(t("required")).toBe("Pflicht");
    setLocale("en");
    expect(t("settings")).toBe("Settings");
    expect(t("required")).toBe("Required");
    setLocale("ja");
    expect(t("settings")).toBe("設定");
    expect(t("navTree")).toBe("家系図");
    expect(languagePrompt("ja")).toBe("表示言語を選択してください");
    setLocale("ko");
    expect(t("settings")).toBe("설정");
    expect(t("required")).toBe("필수");
    expect(t("navTree")).toBe("가계도");
  });

  it("übersetzt gespeicherte Verlaufseinträge und Desktop-Fehler", () => {
    setLocale("en");
    expect(text("logMoved")).toBe("Person moved");
    expect(text("Person verschoben")).toBe("Person moved");
    expect(shown("Ungültige Familie.")).toBe("Invalid family.");
    expect(shown("Error: Stammbaum nicht gefunden.")).toBe("Family tree not found.");
    setLocale("ja");
    expect(text("Person verschoben")).toBe("人物を移動しました");
    expect(shown("Error: Stammbaum nicht gefunden.")).toBe("家系図が見つかりません。");
  });

  it("lässt unbekannte Notizen stehen", () => {
    setLocale("ko");
    expect(text("Anonyme Testnotiz")).toBe("Anonyme Testnotiz");
  });

  it("folgt in Personenjahren der gewählten Sprache", () => {
    const person = {
      born: "",
      died: "",
    } as Person;
    expect(years(person)).toContain("unbekannt");
    setLocale("en");
    expect(years(person)).toContain("unknown");
    setLocale("ko");
    expect(years(person)).toContain("미상");
  });

  it("behält Platzhalter in der japanischen Übersetzung bei", () => {
    const tokens = (message: string) => (message.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(tokens(ja[key]), key).toEqual(tokens(en[key]));
    }
  });

  it("behält Japanisch nach dem Speichern und Neuladen der Einstellungen bei", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const preferences = {
      ...defaultPreferences(),
      language: "ja" as const,
      guideStep: 4 as const,
    };
    savePreferences(preferences);
    expect(loadPreferences()).toEqual(preferences);
  });
});

describe("Uhrzeit je Sprache", () => {
  it("zeigt Englisch mit am/pm und Deutsch sowie Japanisch im 24-Stunden-Format", () => {
    const at = new Date(2026, 9, 27, 17, 15);
    expect(at.toLocaleString(localeTag.en, timeOptions("en"))).toMatch(/5:15.*pm/i);
    expect(at.toLocaleString(localeTag.de, timeOptions("de"))).toContain("17:15");
    expect(at.toLocaleString(localeTag.ja, timeOptions("ja"))).toContain("17:15");
  });
});

describe("Alle Sprachen", () => {
  const catalogs = { de, en, ja, ko };
  const tokens = (message: string) => (message.match(/{w+}/g) ?? []).sort();

  it("verwenden dieselben Platzhalter und keine leeren Texte", () => {
    for (const key of Object.keys(de) as (keyof typeof de)[])
      for (const [language, catalog] of Object.entries(catalogs)) {
        expect(catalog[key].trim(), `${language} ${key}`).not.toBe("");
        expect(tokens(catalog[key]), `${language} ${key}`).toEqual(tokens(de[key]));
      }
  });

  it("nennen im Leitfaden nur Personen der Beispielfamilie", () => {
    const people = new Set(demo.members.map((person) => person.name.split(" ")[0]));
    const surnames = new Set(demo.members.map((person) => person.name.split(" ").at(-1)));
    const stale = /(?<![A-Za-z])(Thomas|Clara|Lena|Morgenstern|Weber)(?![A-Za-z])/;
    for (const [language, catalog] of Object.entries(catalogs))
      for (const [key, value] of Object.entries(catalog)) {
        if (!key.startsWith("guide")) continue;
        expect(value, `${language} ${key}`).not.toMatch(stale);
        for (const [, first, last] of value.matchAll(/(Test[a-z]{1,2}) (Test[a-z]+)/g)) {
          expect(people, `${language} ${key}`).toContain(first);
          expect(surnames, `${language} ${key}`).toContain(last);
        }
      }
  });

  it("nennen im Kalenderkapitel die Bedienelemente wie die Oberfläche", () => {
    const named = {
      guideStepCalendarOpenBody: ["navCalendar", "navMembers", "calViewList"],
      guideStepCalendarMonthBody: ["calToday", "calNextDate"],
      guideStepCalendarFilterBody: [
        "calFilters", "calShowBirths", "calShowWeddings", "calShowDeaths",
        "calShowDeceased", "calShowDivorced",
      ],
      guideStepCalendarListBody: [
        "calColName", "calColBorn", "calColAge", "calColPartner", "calColMarried",
        "calColMarriageYears", "calColDied", "calColStatus", "calSort", "partnerships",
      ],
      guideStepCalendarExportBody: ["calExport", "calFilters"],
    } as const;
    for (const [language, catalog] of Object.entries(catalogs))
      for (const [text, labels] of Object.entries(named))
        for (const label of labels)
          expect(
            catalog[text as keyof typeof named].toLowerCase(),
            `${language} ${text}`,
          ).toContain(catalog[label].toLowerCase());
  });
});
