import demo from "./demo.json";
import { normalize, type Family } from "./domain";
import { t } from "./i18n";

/**
 * The fictional example family with its tree name, places and notes in the
 * active language. Names of people stay as they are. demo.json is also read by
 * the desktop tests, so its stored texts remain unchanged.
 */
export function exampleFamily(): Family {
  const family = normalize(structuredClone(demo) as Family);
  return {
    ...family,
    name: t("demoFamilyName"),
    members: family.members.map((person) => ({
      ...person,
      place: person.place ? t("demoPlace") : "",
      bio: person.bio ? t("demoNote", { n: person.id }) : "",
    })),
  };
}
