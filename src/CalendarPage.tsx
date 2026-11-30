import { useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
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
  monthCells,
  monthOccurrences,
  sortDates,
  yearsBetween,
  type DateFilter,
  type DateSort,
  type FamilyDate,
  type Occurrence,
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
  ["deceased", "calShowDeceased"],
  ["divorced", "calShowDivorced"],
];

function occurrenceLabel({ item, years }: Occurrence) {
  if (item.kind === "birth")
    return years ? t("calBirthYears", { count: years }) : t("calBirthDay");
  return years ? t("calWeddingYears", { count: years }) : t("calWeddingDay");
}

function statusLabel(item: FamilyDate) {
  return [
    item.divorced ? t("calStatusDivorced") : "",
    item.deceased
      ? t(item.kind === "birth" ? "calStatusDeceased" : "calStatusWidowed")
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Current age or years married. Empty when the dates cannot say. */
function elapsed(item: FamilyDate, today: string) {
  if (!hasDay(item)) return "";
  if (item.kind === "birth" && item.deceased)
    return item.died.length === 10
      ? t("calAgeAtDeath", { count: yearsBetween(item.date, item.died) })
      : "";
  if (item.divorced || item.deceased || item.date > today) return "";
  return String(yearsBetween(item.date, today));
}

const icsContent = (family: Family, items: FamilyDate[]) =>
  buildIcs(items, {
    calendarName: t("icsCalendarName", { family: family.name }),
    summary: (item) =>
      t(item.kind === "birth" ? "icsBirth" : "icsWedding", {
        year: item.date.slice(0, 4),
        // Last, so that braces in a name are never read as a placeholder.
        name: dateTitle(item),
      }),
    description: (item) =>
      [
        t(item.kind === "birth" ? "icsBornOn" : "icsMarriedOn", {
          date: dateLabel(item.date),
        }),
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

  const step = (delta: number) =>
    setShown(({ year, month }) => {
      const index = year * 12 + month - 1 + delta;
      return {
        year: Math.min(9999, Math.max(1, Math.floor(index / 12))),
        month: (((index % 12) + 12) % 12) + 1,
      };
    });
  const occurrences = monthOccurrences(visible, shown.year, shown.month);

  const entry = (occurrence: Occurrence, detailed: boolean) => {
    const { item } = occurrence;
    const Icon = item.kind === "birth" ? Gift : Heart;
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

  const table = (kind: FamilyDate["kind"]) => {
    const rows = sortDates(
      visible.filter((item) => item.kind === kind),
      sort,
    );
    const heading = t(kind === "birth" ? "calBirthDates" : "calWeddingDates");
    return (
      <section>
        <h2>
          {heading} <small>{rows.length}</small>
        </h2>
        {rows.length ? (
          <table aria-label={heading}>
            <thead>
              <tr>
                <th>{t(kind === "birth" ? "calColName" : "calColCouple")}</th>
                <th>{t("calColDate")}</th>
                <th>{t(kind === "birth" ? "calColAge" : "calColSince")}</th>
                <th>{t("calColStatus")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td>
                    <button onClick={() => onOpen(item)}>{dateTitle(item)}</button>
                  </td>
                  <td>
                    {item.date ? dateLabel(item.date) : t("calUnknown")}
                    {item.date && !hasDay(item) && (
                      <small> ({t("calYearOnly")})</small>
                    )}
                  </td>
                  <td>{elapsed(item, today)}</td>
                  <td>{statusLabel(item)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{t("calNoEntries")}</p>
        )}
      </section>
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
              onChange={(e) => setShown({ ...shown, month: Number(e.target.value) })}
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
                if (Number.isInteger(year) && year >= 1 && year <= 9999)
                  setShown({ ...shown, year });
                else e.target.value = String(shown.year);
              }}
            />
            <button aria-label={t("calNext")} onClick={() => step(1)}>
              <ChevronRight size={15} />
            </button>
            <button
              onClick={() =>
                setShown({ year: now.getFullYear(), month: now.getMonth() + 1 })
              }
            >
              {t("calToday")}
            </button>
          </div>
          <div className="calendar-grid">
            {weekdays.map((day) => (
              <div key={day} className="calendar-weekday">
                {day}
              </div>
            ))}
            {monthCells(shown.year, shown.month, weekStart).map((day, i) => (
              <div
                key={i}
                className={`calendar-day${day ? "" : " outside"}${
                  day && isoDay(shown.year, shown.month, day) === today
                    ? " today"
                    : ""
                }`}
              >
                {day && <span className="calendar-number">{day}</span>}
                {occurrences
                  .filter((occurrence) => occurrence.day === day)
                  .map((occurrence) => entry(occurrence, false))}
              </div>
            ))}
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
          {filter.births && table("birth")}
          {filter.weddings && table("wedding")}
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
