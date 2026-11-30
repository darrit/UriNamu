import { afterEach, describe, expect, it } from "vitest";
import rust from "../src-tauri/src/lib.rs?raw";
import { exampleFamily } from "../src/exampleFamily";
import { locales, setLocale, shown } from "../src/i18n";
import { de } from "../src/locales/de";
import { en } from "../src/locales/en";
import { ja } from "../src/locales/ja";
import { ko } from "../src/locales/ko";

const catalogs = { de, en, ja, ko };

afterEach(() => setLocale("de"));

describe("Übersetzungen außerhalb der Oberfläche", () => {
  it("kennt jede Meldung der Desktop-Seite", () => {
    const code = rust.split("#[cfg(test)]")[0];
    const messages = [
      ...code.matchAll(
        /(?:Err\(|ok_or(?:_else)?\(\s*(?:\|\| )?|map_err\(\|_\| |return Err\(\s*)"((?:[^"\\\n]|\\.)*)"/g,
      ),
    ]
      .map((match) => match[1])
      // Internal protocol errors that the interface cannot trigger.
      .filter((message) => !["missing path", "expected bytes"].includes(message));
    expect(messages.length).toBeGreaterThan(25);
    const known = new Set<string>(Object.values(de));
    expect(messages.filter((message) => !known.has(message))).toEqual([]);
  });

  it("übersetzt Meldungen der Desktop-Seite", () => {
    setLocale("en");
    expect(shown("Passwort falsch oder Datei beschädigt.")).toBe(
      "Wrong password or damaged file.",
    );
    expect(shown("Verschlüsselung fehlgeschlagen.")).toBe("Encryption failed.");
  });

  it("lädt die Beispielfamilie in der gewählten Sprache", () => {
    for (const language of locales) {
      setLocale(language);
      const family = exampleFamily();
      expect(family.name).toBe(catalogs[language].demoFamilyName);
      for (const person of family.members) {
        expect(person.bio).toBe(
          catalogs[language].demoNote.replace("{n}", person.id),
        );
        expect(person.place).toBe(catalogs[language].demoPlace);
        if (language !== "de")
          expect(`${person.bio} ${person.place}`).not.toMatch(
            /Anonyme|Beispielnotiz|Testort/,
          );
      }
    }
  });
});
