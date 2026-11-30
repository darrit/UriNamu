import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarPlus, Search } from "lucide-react";
import {
  allDates,
  dateTitle,
  familyDates,
  filterDates,
  hasDay,
  isoDay,
  monthOccurrences,
  nextEventDay,
  personRows,
  type DateFilter,
  type DateSort,
  type FamilyDate,
} from "./calendar";
import {
  CalendarEntry,
  ExportInfo,
  FilterBar,
  MonthGrid,
  MonthNavigator,
  OverviewTable,
  ViewTabs,
  formatDay,
  kinds,
  type CalendarView,
} from "./calendarViews";
import type { Family } from "./domain";
import { dateLabel } from "./dates";
import { shown as translated, t } from "./i18n";
import { buildIcs } from "./ics";
import { exportFileName, saveIcsFile } from "./saveFile";
import { desktop } from "./storage";
import { Modal } from "./Modal";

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
  const [view, setView] = useState<CalendarView>("month");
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
      onError(`${t("calExportFailed")} ${translated(String(error))}`);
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
        <ViewTabs view={view} onView={setView} />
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
      <FilterBar filter={filter} onChange={setFilter} />

      {view === "month" ? (
        <>
          <MonthNavigator
            shown={shown}
            onStep={step}
            onShow={showMonth}
            onToday={() => showMonth(now.getFullYear(), now.getMonth() + 1)}
            canJump={!!next}
            onJump={jumpToNext}
          />
          <MonthGrid
            shown={shown}
            occurrences={occurrences}
            today={today}
            marked={marked}
            markedRef={markedCell}
            onOpen={onOpen}
          />
          <div className="calendar-agenda">
            {occurrences.length ? (
              occurrences.map((occurrence) => (
                <div key={`${occurrence.item.kind}-${occurrence.item.id}`}>
                  <time>
                    {formatDay(isoDay(shown.year, shown.month, occurrence.day), {
                      day: "numeric",
                      month: "short",
                    })}
                  </time>
                  <CalendarEntry
                    occurrence={occurrence}
                    detailed
                    onOpen={onOpen}
                  />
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
          <OverviewTable
            rows={personRows(items, filter, query, sort)}
            filter={filter}
            today={today}
            onOpen={onOpen}
          />
        </div>
      )}

      {exporting && (
        <Modal
          title={t("calExportTitle")}
          onClose={() => {
            if (!saving) setExporting(false);
          }}
        >
          <ExportInfo
            count={exportable}
            skipped={selected.length - exportable}
          />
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
