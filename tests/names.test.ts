import { describe, expect, it } from "vitest";
import { newPerson, normalize, updatePerson, type Family, type Person } from "../src/domain";

const family = (member: Partial<Person>): Family => ({
  version: 2,
  name: "Test",
  members: [{ ...newPerson(), id: "a", name: "Anna Alt", ...member }],
  unions: [],
});

describe("Namen nur aus Leerzeichen", () => {
  it("werden beim Speichern zu leeren Feldern", () => {
    const person = {
      ...newPerson(),
      id: "a",
      name: "Anna",
      firstName: "  Anna  ",
      lastName: "   ",
      birthName: " \t ",
    };
    const saved = updatePerson(family({}), person, "").members[0];
    expect([saved.name, saved.firstName, saved.lastName, saved.birthName]).toEqual(
      ["Anna", "Anna", "", ""],
    );
  });

  it("werden auch aus geladenen und importierten Daten entfernt", () => {
    const [loaded] = normalize(
      family({ name: "Alt", firstName: "   ", lastName: "Alt", birthName: "  " }),
    ).members;
    expect([loaded.firstName, loaded.lastName, loaded.birthName]).toEqual([
      "",
      "Alt",
      "",
    ]);
  });

  it("allein ergeben keine Person", () => {
    const blank = { ...newPerson(), id: "a", name: "", firstName: " ", lastName: "  " };
    expect(() => updatePerson(family({}), { ...blank }, "")).toThrow();
    expect(() => normalize(family({ name: "   " }))).toThrow();
  });

  it("genügen mit nur einem Vornamen oder nur einem Nachnamen", () => {
    const only = (firstName: string, lastName: string) =>
      updatePerson(family({}), { ...newPerson(), id: "a", name: "", firstName, lastName }, "").members[0].name;
    expect(only("Anna", "")).toBe("Anna");
    expect(only("", "Alt")).toBe("Alt");
  });
});
