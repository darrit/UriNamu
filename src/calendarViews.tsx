/** Presentation of the calendar page. The guide shows these same parts. */
import type { ReactNode, Ref } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flower2,
  Gift,
  Heart,
  List,
  SkipForward,
} from "lucide-react";
import {
  dateTitle,
  hasDay,
  isoDay,
  marriageYears,
  monthCells,
  yearsBetween,
  type DateFilter,
  type FamilyDate,
  type Occurrence,
  type PersonRow,
} from "./calendar";
import { dateLabel } from "./dates";
import { getLocale, localeTag, t, type MessageKey } from "./i18n";

export type CalendarView = "month" | "list";
export interface ShownMonth {
  year: number;
  /** 1–12 */
  month: number;
}

/** Wording and symbol for each kind of date. */
export const kinds = {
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

export function formatDay(iso: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(localeTag[getLocale()], {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

function occurrenceLabel({ item, years }: Occurrence) {
  const kind = kinds[item.kind];
  return years ? t(kind.years, { count: years }) : t(kind.day);
}

export function ViewTabs({
  view,
  onView,
}: {
  view: CalendarView;
  onView: (view: CalendarView) => void;
}) {
  return (
    <div className="tabs">
      {(
        [
          ["month", "calViewMonth", CalendarDays],
          ["list", "calViewList", List],
        ] as const
      ).map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          className={view === id ? "active" : ""}
          aria-pressed={view === id}
          onClick={() => onView(id)}
        >
          <Icon size={14} />
          {t(label)}
        </button>
      ))}
    </div>
  );
}

const filterLabels: [keyof DateFilter, MessageKey][] = [
  ["births", "calShowBirths"],
  ["weddings", "calShowWeddings"],
  ["deaths", "calShowDeaths"],
  ["deceased", "calShowDeceased"],
  ["divorced", "calShowDivorced"],
];

export function FilterBar({
  filter,
  onChange,
}: {
  filter: DateFilter;
  onChange: (filter: DateFilter) => void;
}) {
  return (
    <fieldset className="calendar-filters">
      <legend>{t("calFilters")}</legend>
      {filterLabels.map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={filter[key]}
            onChange={(e) => onChange({ ...filter, [key]: e.target.checked })}
          />
          {t(label)}
        </label>
      ))}
    </fieldset>
  );
}

export function MonthNavigator({
  shown,
  onStep,
  onShow,
  onToday,
  canJump,
  onJump,
}: {
  shown: ShownMonth;
  onStep: (delta: number) => void;
  onShow: (year: number, month: number) => void;
  onToday: () => void;
  canJump: boolean;
  onJump: () => void;
}) {
  return (
    <div className="calendar-nav">
      <button type="button" aria-label={t("calPrev")} onClick={() => onStep(-1)}>
        <ChevronLeft size={15} />
      </button>
      <select
        aria-label={t("calMonth")}
        value={shown.month}
        onChange={(e) => onShow(shown.year, Number(e.target.value))}
      >
        {Array.from({ length: 12 }, (_, i) => (
          <option key={i} value={i + 1}>
            {formatDay(isoDay(2001, i + 1, 1), { month: "long" })}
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
            onShow(year, shown.month);
          else e.target.value = String(shown.year);
        }}
      />
      <button type="button" aria-label={t("calNext")} onClick={() => onStep(1)}>
        <ChevronRight size={15} />
      </button>
      <button type="button" onClick={onToday}>
        {t("calToday")}
      </button>
      <button type="button" disabled={!canJump} onClick={onJump}>
        <SkipForward size={13} /> {t("calNextDate")}
      </button>
    </div>
  );
}

export function CalendarEntry({
  occurrence,
  detailed = false,
  onOpen,
}: {
  occurrence: Occurrence;
  detailed?: boolean;
  onOpen: (item: FamilyDate) => void;
}) {
  const { item } = occurrence;
  const Icon = kinds[item.kind].icon;
  const label = occurrenceLabel(occurrence);
  return (
    <button
      type="button"
      className={`calendar-entry ${item.kind}${item.divorced ? " divorced" : ""}`}
      title={`${dateTitle(item)} — ${label}`}
      onClick={() => onOpen(item)}
    >
      <Icon size={11} aria-hidden />
      <span>
        <strong>{dateTitle(item)}</strong>
        {detailed && (
          <small>
            {[
              label,
              dateLabel(item.date),
              item.divorced ? t("calStatusDivorced") : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        )}
      </span>
    </button>
  );
}

export function MonthGrid({
  shown,
  occurrences,
  today,
  marked,
  markedRef,
  onOpen,
}: {
  shown: ShownMonth;
  occurrences: Occurrence[];
  today: string;
  marked: string;
  markedRef?: Ref<HTMLDivElement>;
  onOpen: (item: FamilyDate) => void;
}) {
  // German weeks start on Monday, the other three languages on Sunday.
  const weekStart = getLocale() === "de" ? 1 : 0;
  return (
    <div className="calendar-grid">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={`weekday-${i}`} className="calendar-weekday">
          {/* 2023-01-01 was a Sunday. */}
          {formatDay(isoDay(2023, 1, 1 + weekStart + i), { weekday: "short" })}
        </div>
      ))}
      {monthCells(shown.year, shown.month, weekStart).map((day, i) => {
        const iso = day ? isoDay(shown.year, shown.month, day) : "";
        return (
          <div
            key={i}
            ref={iso && iso === marked ? markedRef : undefined}
            className={`calendar-day${day ? "" : " outside"}${
              iso === today ? " today" : ""
            }${iso && iso === marked ? " marked" : ""}`}
          >
            {day && <span className="calendar-number">{day}</span>}
            {occurrences
              .filter((occurrence) => occurrence.day === day)
              .map((occurrence) => (
                <CalendarEntry
                  key={`${occurrence.item.kind}-${occurrence.item.id}`}
                  occurrence={occurrence}
                  onOpen={onOpen}
                />
              ))}
          </div>
        );
      })}
    </div>
  );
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

/** One row per person. Each of the three date checkboxes shows or hides its columns. */
export function OverviewTable({
  rows,
  filter,
  today,
  onOpen,
}: {
  rows: PersonRow[];
  filter: DateFilter;
  today: string;
  onOpen: (item: FamilyDate) => void;
}) {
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
  // Several marriages share one row; each keeps its own line in these columns.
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
              <button type="button" onClick={() => onOpen(row.person)}>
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
                      <button type="button" onClick={() => onOpen(wedding)}>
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
}

/** The explanation inside the export dialog. */
export function ExportInfo({
  count,
  skipped,
}: {
  count: number;
  skipped: number;
}) {
  return (
    <>
      <p>{t("calExportBody", { count })}</p>
      {skipped > 0 && <p>{t("calExportSkipped", { count: skipped })}</p>}
      <p>{t("calExportFilters")}</p>
      <ul className="calendar-import-help">
        <li>{t("calExportGoogle")}</li>
        <li>{t("calExportOutlook")}</li>
      </ul>
      <p>{t("calExportTip")}</p>
      <p className="hint">{t("calExportPrivacy")}</p>
    </>
  );
}
