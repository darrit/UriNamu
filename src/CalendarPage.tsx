import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  Flower2,
  Gift,
  Heart,
  List,
  Search,
} from "lucide-react";
import {
  allDates,
  dateTitle,
  familyDates,
  filterDates,
  hasDay,
  isoDay,
  marriageYears,
  monthCells,
  monthOccurrences,
  nextEventDay,
  personRows,
  yearsBetween,
  type DateFilter,
  type DateSort,
  type FamilyDate,
  type Occurrence,
  type PersonRow,
} from "./calendar";
import type { Family } from "./domain";
import { dateLabel } from "./dates";
import { getLocale, localeTag, t, type MessageKey } from "./i18n";
import { buildIcs } from "./ics";
import { exportFileName, saveIcsFile } from "./saveFile";
import { desktop } from "./storage";
import { Modal } from "./Modal";

const filterLabels: [keyof DateFilter, MessageKey][] = [
  ["births", "calShowBirths"],
  ["weddings", "calShowWeddings"],
  ["deaths", "calShowDeaths"],
  ["deceased", "calShowDeceased"],
  ["divorced", "calShowDivorced"],
];

/** Wording and symbol for each kind of date. */
const kinds = {
  birth: {
    icon: Gift,
    day: "calBirthDay",
    years: "calBirthYears",
    summary: "icsBirth",
  },
  wedding: {
    icon: Heart,
    day: "calWeddingDay",
    years: "calWeddingYears",
    summary: "icsWedding",
  },
  death: {
    icon: Flower2,
    day: "calDeathDay",
    years: "calDeathYears",
    summary: "icsDeath",
  },
} as const;

function occurrenceLabel({ item, years }: Occurrence) {
  const kind = kinds[item.kind];
  return years ? t(kind.years, { count: years }) : t(kind.day);
}

const statusLabels = {
  married: "calStateMarried",
  widowed: "calStateWidowed",
  divorced: "calStatusDivorced",
} as const;

/** "Deceased" comes first, followed by the marital status at the time of death. */
function statusText({ person, status }: PersonRow) {
  const marital = status ? t(statusLabels[status]) : "";
  if (!person.deceased) return marital;
  return [t("calStatusDeceased"), marital.toLocaleLowerCase(getLocale())]
    .filter(Boolean)
    .join(" · ");
}

/** Year-only dates show the year; unknown dates say so. */
const dateText = (date: string) => (date ? dateLabel(date) : t("calUnknown"));

/** Current age, or the age at death marked with †. Empty without full dates. */
function ageText(person: FamilyDate, today: string) {
  const end = person.deceased ? person.died : today;
  if (!hasDay(person) || end.length !== 10 || end < person.date) return "";
  const age = yearsBetween(person.date, end);
  return person.deceased ? `† ${age}` : String(age);
}

const icsContent = (family: Family, items: FamilyDate[]) =>
  buildIcs(items, {
    calendarName: t("icsCalendarName", { family: family.name }),
    summary: (item) =>
      t(kinds[item.kind].summary, {
        year: item.date.slice(0, 4),
        // Last, so that braces in a name are never read as a placeholder.
        name: dateTitle(item),
      }),
    description: (item) =>
      [
        item.born ? t("icsBornOn", { date: dateLabel(item.born) }) : "",
        item.kind === "wedding"
          ? t("icsMarriedOn", { date: dateLabel(item.date) })
          : "",
        item.died ? t("icsDiedOn", { date: dateLabel(item.died) }) : "",
        item.divorced ? t("calStatusDivorced") : "",
      ]
        .filter(Boolean)
        .join("\n"),
  });

export default function CalendarPage({
  family,
  query,
  setQuery,
  onOpen,
  onError,
  onNotice,
}: {
  family: Family;
  query: string;
  setQuery: (query: string) => void;
  onOpen: (item: FamilyDate) => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
}) {
  const now = new Date();
  const today = isoDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const [view, setView] = useState<"month" | "list">("month");
  const [filter, setFilter] = useState<DateFilter>(allDates);
  const [sort, setSort] = useState<DateSort>("calendar");
  const [shown, setShown] = useState({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });
  /** The day last reached with "next date". */
  const [marked, setMarked] = useState("");
  const markedCell = useRef<HTMLDivElement>(null);
  useEffect(() => {
    markedCell.current?.scrollIntoView({ block: "nearest" });
  }, [marked]);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);

  const items = useMemo(() => familyDates(family), [family]);
  const selected = filterDates(items, filter);
  const visible = filterDates(items, filter, query);
  const exportable = selected.filter(hasDay).length;

  const locale = localeTag[getLocale()];
  // German weeks start on Monday, the other three languages on Sunday.
  const weekStart = getLocale() === "de" ? 1 : 0;
  const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
      new Date(`${iso}T00:00:00Z`),
    );
  const monthNames = Array.from({ length: 12 }, (_, i) =>
    format(isoDay(2001, i + 1, 1), { month: "long" }),
  );
  // 2023-01-01 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    format(isoDay(2023, 1, 1 + weekStart + i), { weekday: "short" }),
  );

  const step = (delta: number) => {
    setMarked("");
    setShown(({ year, month }) => {
      const index = year * 12 + month - 1 + delta;
      return {
        year: Math.min(9999, Math.max(1, Math.floor(index / 12))),
        month: (((index % 12) + 12) % 12) + 1,
      };
    });
  };
  /** Choosing a month directly starts "next date" afresh. */
  const showMonth = (year: number, month: number) => {
    setMarked("");
    setShown({ year, month });
  };
  // Continue from the marked day. Otherwise start today in the current month,
  // and at the beginning of any other month.
  const shownStart = isoDay(shown.year, shown.month, 0);
  const next = nextEventDay(
    visible,
    marked.slice(0, 7) === shownStart.slice(0, 7)
      ? marked
      : today.slice(0, 7) === shownStart.slice(0, 7)
        ? isoDay(now.getFullYear(), now.getMonth() + 1, now.getDate() - 1)
        : shownStart,
  );
  const jumpToNext = () => {
    if (!next) return;
    setShown({
      year: Number(next.slice(0, 4)),
      month: Number(next.slice(5, 7)),
    });
    setMarked(next);
  };
  const occurrences = monthOccurrences(visible, shown.year, shown.month);

  const entry = (occurrence: Occurrence, detailed: boolean) => {
    const { item } = occurrence;
    const Icon = kinds[item.kind].icon;
    const label = occurrenceLabel(occurrence);
    return (
      <button
        key={`${item.kind}-${item.id}`}
        className={`calendar-entry ${item.kind}${item.divorced ? " divorced" : ""}`}
        title={`${dateTitle(item)} — ${label}`}
        onClick={() => onOpen(item)}
      >
        <Icon size={11} aria-hidden />
        <span>
          <strong>{dateTitle(item)}</strong>
          {detailed && (
            <small>
              {[label, dateLabel(item.date), item.divorced ? t("calStatusDivorced") : ""]
                .filter(Boolean)
                .join(" · ")}
            </small>
          )}
        </span>
      </button>
    );
  };

  // Each of the three date checkboxes shows or hides its columns.
  const overview = () => {
    const rows = personRows(items, filter, query, sort);
    const columns: MessageKey[] = [
      "calColName",
      ...(filter.births ? (["calColBorn"] as const) : []),
      "calColAge",
      ...(filter.weddings
        ? (["calColPartner", "calColMarried", "calColMarriageYears"] as const)
        : []),
      ...(filter.deaths ? (["calColDied"] as const) : []),
      "calColStatus",
    ];
    // Several marriages share one row; each keeps its own line in both columns.
    const lines = (
      row: PersonRow,
      content: (marriage: PersonRow["marriages"][number]) => ReactNode,
    ) =>
      row.marriages.map((marriage) => (
        <div className="calendar-line" key={marriage.wedding.id}>
          {content(marriage)}
        </div>
      ));
    if (!rows.length) return <p>{t("calNoEntries")}</p>;
    return (
      <table aria-label={t("calViewList")}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{t(column)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.person.id}>
              <td>
                <button onClick={() => onOpen(row.person)}>
                  {dateTitle(row.person)}
                </button>
              </td>
              {filter.births && <td>{dateText(row.person.date)}</td>}
              <td>{ageText(row.person, today)}</td>
              {filter.weddings && (
                <>
                  <td>
                    {lines(row, ({ wedding, partner, partnerGone }) => (
                      <>
                        <button onClick={() => onOpen(wedding)}>
                          {partnerGone ? `${partner} †` : partner}
                        </button>
                        {wedding.divorced && (
                          <small>({t("calStatusDivorced")})</small>
                        )}
                      </>
                    ))}
                  </td>
                  <td>{lines(row, ({ wedding }) => dateText(wedding.date))}</td>
                  <td>
                    {lines(row, (marriage) => {
                      const years = marriageYears(row, marriage, today);
                      const ended = row.person.deceased || marriage.partnerGone;
                      if (years === null) return "–";
                      return ended ? `† ${years}` : years;
                    })}
                  </td>
                </>
              )}
              {filter.deaths && (
                <td>{row.person.deceased ? dateText(row.person.died) : ""}</td>
              )}
              <td>{statusText(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  const save = async () => {
    setSaving(true);
    try {
      const name = exportFileName(family.name, "ics");
      if (await saveIcsFile(name, icsContent(family, selected))) {
        onNotice(t(desktop ? "calExportDone" : "calExportDownloaded"));
        setExporting(false);
      }
    } catch (error) {
      setExporting(false);
      onError(`${t("calExportFailed")} ${String(error)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="calendar-page">
      <section className="intro">
        <div>
          <div className="eyebrow">{t("calEyebrow")}</div>
          <h1>{t("calTitle")}</h1>
          <p>{t("calBody")}</p>
        </div>
        <button className="primary" onClick={() => setExporting(true)}>
          <CalendarPlus size={17} /> {t("calExport")}
        </button>
      </section>
      <div className="toolbar">
        <div className="tabs">
          {(
            [
              ["month", "calViewMonth", CalendarDays],
              ["list", "calViewList", List],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              className={view === id ? "active" : ""}
              aria-pressed={view === id}
              onClick={() => setView(id)}
            >
              <Icon size={14} />
              {t(label)}
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchLabel")}
          />
        </label>
      </div>
      <fieldset className="calendar-filters">
        <legend>{t("calFilters")}</legend>
        {filterLabels.map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={filter[key]}
              onChange={(e) => setFilter({ ...filter, [key]: e.target.checked })}
            />
            {t(label)}
          </label>
        ))}
      </fieldset>

      {view === "month" ? (
        <>
          <div className="calendar-nav">
            <button aria-label={t("calPrev")} onClick={() => step(-1)}>
              <ChevronLeft size={15} />
            </button>
            <select
              aria-label={t("calMonth")}
              value={shown.month}
              onChange={(e) => showMonth(shown.year, Number(e.target.value))}
            >
              {monthNames.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="number"
              aria-label={t("calYear")}
              min={1}
              max={9999}
              // Applied on Enter or when leaving the field, so that typing is not interrupted.
              key={shown.year}
              defaultValue={shown.year}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const year = Number(e.target.value);
                if (year === shown.year) return;
                if (Number.isInteger(year) && year >= 1 && year <= 9999)
                  showMonth(year, shown.month);
                else e.target.value = String(shown.year);
              }}
            />
            <button aria-label={t("calNext")} onClick={() => step(1)}>
              <ChevronRight size={15} />
            </button>
            <button
              onClick={() => showMonth(now.getFullYear(), now.getMonth() + 1)}
            >
              {t("calToday")}
            </button>
            <button disabled={!next} onClick={jumpToNext}>
              <SkipForward size={13} /> {t("calNextDate")}
            </button>
          </div>
          <div className="calendar-grid">
            {weekdays.map((day) => (
              <div key={day} className="calendar-weekday">
                {day}
              </div>
            ))}
            {monthCells(shown.year, shown.month, weekStart).map((day, i) => {
              const iso = day ? isoDay(shown.year, shown.month, day) : "";
              return (
                <div
                  key={i}
                  ref={iso && iso === marked ? markedCell : undefined}
                  className={`calendar-day${day ? "" : " outside"}${
                    iso === today ? " today" : ""
                  }${iso && iso === marked ? " marked" : ""}`}
                >
                  {day && <span className="calendar-number">{day}</span>}
                  {occurrences
                    .filter((occurrence) => occurrence.day === day)
                    .map((occurrence) => entry(occurrence, false))}
                </div>
              );
            })}
          </div>
          <div className="calendar-agenda">
            {occurrences.length ? (
              occurrences.map((occurrence) => (
                <div key={`${occurrence.item.kind}-${occurrence.item.id}`}>
                  <time>
                    {format(isoDay(shown.year, shown.month, occurrence.day), {
                      day: "numeric",
                      month: "short",
                    })}
                  </time>
                  {entry(occurrence, true)}
                </div>
              ))
            ) : (
              <p>{t("calMonthEmpty")}</p>
            )}
            <p className="hint">{t("calMonthNote")}</p>
          </div>
        </>
      ) : (
        <div className="calendar-list">
          <label className="calendar-sort">
            {t("calSort")}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as DateSort)}
            >
              <option value="calendar">{t("calSortCalendar")}</option>
              <option value="date">{t("calSortDate")}</option>
              <option value="name">{t("calSortName")}</option>
            </select>
          </label>
          {overview()}
        </div>
      )}

      {exporting && (
        <Modal
          title={t("calExportTitle")}
          onClose={() => {
            if (!saving) setExporting(false);
          }}
        >
          <p>{t("calExportBody", { count: exportable })}</p>
          {selected.length > exportable && (
            <p>{t("calExportSkipped", { count: selected.length - exportable })}</p>
          )}
          <p>{t("calExportFilters")}</p>
          <ul className="calendar-import-help">
            <li>{t("calExportGoogle")}</li>
            <li>{t("calExportOutlook")}</li>
          </ul>
          <p>{t("calExportTip")}</p>
          <p className="hint">{t("calExportPrivacy")}</p>
          <div className="actions">
            <button disabled={saving} onClick={() => setExporting(false)}>
              {t("cancel")}
            </button>
            <button
              className="primary"
              disabled={saving || !exportable}
              onClick={() => void save()}
            >
              <CalendarPlus size={15} /> {t("calExportSave")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
