import { useEffect, useMemo, useState } from "react";
import type { Training } from "./types/training";
import DataBackup from "./components/DataBackup";
import "./App.scss";

type Page = "home" | "analytics" | "history" | "settings";
type Period = "month" | "year" | "all";
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => dateKey(new Date());
const totalKcal = (items: Training[]) =>
  items.reduce((sum, t) => sum + (Number(t.calories) || 0), 0);
const sorted = (items: Training[]) =>
  [...items].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
const countBy = (items: Training[], key: "performer" | "program") =>
  Object.entries(
    items.reduce<Record<string, number>>((acc, t) => {
      const name = t[key] || "未設定";
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

const formatWorkoutDate = (dateString: string) => {
  if (!dateString) {
    return { date: '--/--', weekday: '---' };
  }

  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  const weekdays = [
    'SUN', 'MON', 'TUE', 'WED',
    'THU', 'FRI', 'SAT'
  ];


  return {
    date: `${month}/${day}`,
    weekday: weekdays[date.getDay()],
  };
};

const programStartTimes = [
  "06:50",
  "08:15",
  "09:50",
  "11:25",
  "12:50",
  "14:15",
  "15:40",
  "17:05",
  "18:30",
  "19:55",
  "21:20",
];

function App() {
  const [trainings, setTrainings] = useState<Training[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem("trainings") || "[]");
      return Array.isArray(data)
        ? data.map((t: Training) => ({
          ...t,
          date: t.date || "",
          performer: t.performer || "",
          program: t.program || "",
          calories: Number(t.calories) || 0,
        }))
        : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    localStorage.setItem("trainings", JSON.stringify(trainings));
  }, [trainings]);
  const [page, setPage] = useState<Page>("home");
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [period, setPeriod] = useState<Period>("month");
  const [selectedCalorieDate, setSelectedCalorieDate] =
    useState<string | null>(null);
  const [analysisTab, setAnalysisTab] = useState<"calories" | "performers">(
    "performers",
  );
  const [detailTab, setDetailTab] = useState<"programs" | "history">(
    "programs",
  );
  const [expanded, setExpanded] = useState(false);
  const [selectedPerformer, setSelectedPerformer] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [date, setDate] = useState(today());
  const [performer, setPerformer] = useState("");
  const [program, setProgram] = useState("");
  const [startTime, setStartTime] = useState("");
  const [calories, setCalories] = useState("");
  const [query, setQuery] = useState("");
  const [historyPerformer, setHistoryPerformer] = useState("all");
  const [historyLimit, setHistoryLimit] = useState(5);
  const [historyMode, setHistoryMode] = useState<"month" | "year" | "all">("month");
  const [historyPeriod, setHistoryPeriod] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [openCaloriePerformer, setOpenCaloriePerformer] =
    useState<string | null>(null);
  const monthKey = dateKey(month).slice(0, 7);
  const monthItems = useMemo(
    () => trainings.filter((t) => t.date.startsWith(monthKey)),
    [trainings, monthKey],
  );
  const periodItems = useMemo(
    () =>
      trainings.filter(
        (t) =>
          period === "all" ||
          (period === "month"
            ? t.date.startsWith(monthKey)
            : t.date.startsWith(String(month.getFullYear()))),
      ),
    [trainings, period, monthKey, month],
  );
  const calorieChartData = useMemo(() => {
    const totals: Record<string, number> = {};

    periodItems.forEach((t) => {
      const key =
        period === "month"
          ? t.date
          : t.date.slice(0, 7);

      if (!key) return;

      totals[key] =
        (totals[key] || 0) + Number(t.calories || 0);
    });

    return Object.entries(totals)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, calories]) => ({
        date,
        label:
          period === "month"
            ? date.slice(5).replace("-", ".")
            : period === "year"
              ? `${Number(date.slice(5))}月`
              : date.replace("-", "."),
        calories,
      }));
  }, [periodItems, period]);

  const maxChartCalories = Math.max(
    1,
    ...calorieChartData.map((item) => item.calories)
  );
  const ranking = countBy(periodItems, "performer");
  const activePerformer = ranking.some(([name]) => name === selectedPerformer)
    ? selectedPerformer
    : ranking[0]?.[0] || "";
  const personItems = periodItems.filter(
    (t) => t.performer === activePerformer,
  );
  const programCounts = countBy(personItems, "program");
  const recent = sorted(trainings).slice(0, 3);
  const history = sorted(trainings).filter((t) => {
    const matchesPerformer =
      historyPerformer === "all" ||
      t.performer === historyPerformer;

    const matchesSearch = `${t.date} ${t.performer} ${t.program}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());

    const year = historyPeriod.getFullYear();
    const month = String(historyPeriod.getMonth() + 1).padStart(2, "0");

    const matchesPeriod =
      historyMode === "all"
        ? true
        : historyMode === "month"
          ? t.date.startsWith(`${year}-${month}`)
          : t.date.startsWith(`${year}-`);

    return matchesPerformer && matchesSearch && matchesPeriod;
  });
  const performers = [
    ...new Set(trainings.map((t) => t.performer).filter(Boolean)),
  ].sort();
  const dayItems = selectedDate
    ? sorted(trainings.filter((t) => t.date === selectedDate))
    : [];
  const firstWeekday = new Date(
    month.getFullYear(),
    month.getMonth(),
    1,
  ).getDay();
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const cells = Array.from(
    { length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 },
    (_, i) => {
      const n = i - firstWeekday + 1;
      return n >= 1 && n <= daysInMonth ? n : null;
    },
  );
  const switchMonth = (offset: number) =>
    setMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1),
    );
  const openAdd = (initialDate = today()) => {
    setEditingId(null);
    setDate(initialDate);
    setPerformer("");
    setProgram("");
    setStartTime("");
    setCalories("");
    setSelectedDate(null);
    setFormOpen(true);
  };
  const openEdit = (t: Training) => {
    setEditingId(t.id);
    setDate(t.date);
    setPerformer(t.performer);
    setProgram(t.program);
    setStartTime(t.startTime ?? "");
    setCalories(String(t.calories));
    setSelectedDate(null);
    setFormOpen(true);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const kcal = calories.trim() === "" ? 0 : Number(calories);
    if (
      !date ||
      !performer.trim() ||
      !program.trim() ||
      !Number.isFinite(kcal) ||
      kcal < 0
    ) {
      alert("入力内容を確認してください");
      return;
    }
    if (editingId !== null) {
      setTrainings((prev) =>
        prev.map((t) =>
          t.id === editingId
            ? {
              ...t,
              date,
              performer: performer.trim(),
              program: program.trim(),
              startTime,
              calories: kcal,
            }
            : t,
        ),
      );
    } else {
      setTrainings((prev) => [
        ...prev,
        {
          id: Math.max(Date.now(), ...prev.map((t) => t.id + 1), 0),
          date,
          performer: performer.trim(),
          program: program.trim(),
          startTime,
          calories: kcal,
        },
      ]);
    }
    setFormOpen(false);
  };
  const remove = (t: Training) => {
    if (
      window.confirm(`${t.date} ${t.performer} / ${t.program} を削除しますか？`)
    ) {
      setTrainings((prev) => prev.filter((x) => x.id !== t.id));
    }
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFormOpen(false);
        setSelectedDate(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    document.body.style.overflow = formOpen || selectedDate ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [formOpen, selectedDate]);
  const renderRecord = (
    t: Training,
    actions = false,
    hidePerformer = false,
    hideDate = false
  ) => (
    <article className="fl-record" key={t.id}>
      {!hideDate && (
        <div className="fl-record-date">
          <strong
            className={
              formatWorkoutDate(t.date).weekday === "SUN"
                ? "is-sunday"
                : formatWorkoutDate(t.date).weekday === "SAT"
                  ? "is-saturday"
                  : ""
            }
          >
            {formatWorkoutDate(t.date).date}
          </strong>
          <span
            className={
              formatWorkoutDate(t.date).weekday === "SUN"
                ? "is-sunday"
                : formatWorkoutDate(t.date).weekday === "SAT"
                  ? "is-saturday"
                  : ""
            }
          >
            {formatWorkoutDate(t.date).weekday}
          </span>
        </div>
      )}

      <div className="fl-record-body">
        {hidePerformer ? (
          <strong>
            {t.program || "未設定"}
            {t.startTime && ` / ${t.startTime}`}
          </strong>
        ) : (
          <>
            <strong>{t.performer || '未設定'}</strong>
            <span>
              {t.program || "未設定"}
              {t.startTime && ` / ${t.startTime}`}
            </span>
          </>
        )}
      </div>

      <strong className="fl-record-kcal">
        {t.calories.toLocaleString()} <small>kcal</small>
      </strong>

      {actions && (
        <div className="fl-record-actions">
          <button type="button" onClick={() => openEdit(t)}>
            編集
          </button>
          <button type="button" onClick={() => remove(t)}>
            削除
          </button>
        </div>
      )}
    </article>
  );
  const go = (p: Page) => {
    setPage(p);
    window.scrollTo(0, 0);
  };
  const getFrequentItems = (items: string[]) => {
    const counts = new Map<string, number>();

    items.forEach((item) => {
      const name = item.trim();
      if (!name) return;

      counts.set(name, (counts.get(name) || 0) + 1);
    });

    return [...counts.keys()].sort(
      (a, b) => (counts.get(b) || 0) - (counts.get(a) || 0)
    );
  };

  const frequentPerformers = getFrequentItems(
    trainings.map((t) => t.performer)
  );

  const frequentPrograms = getFrequentItems(
    trainings.map((t) => t.program)
  );

  const changeHistoryPeriod = (direction: number) => {
    setHistoryPeriod((prev) => {
      if (historyMode === "month") {
        return new Date(
          prev.getFullYear(),
          prev.getMonth() + direction,
          1
        );
      }

      return new Date(prev.getFullYear() + direction, 0, 1);
    });

    setHistoryLimit(10);
  };

  const performerCalories = Object.values(
    periodItems.reduce<
      Record<string, { name: string; total: number; count: number }>
    >((acc, training) => {
      const name = training.performer.trim();

      if (!name) return acc;

      if (!acc[name]) {
        acc[name] = {
          name,
          total: 0,
          count: 0,
        };
      }

      acc[name].total += training.calories;
      acc[name].count += 1;

      return acc;
    }, {})
  ).sort((a, b) => b.total - a.total);

  const performerProgramCalories = periodItems.reduce<
    Record<
      string,
      Record<string, { name: string; total: number; count: number }>
    >
  >((acc, training) => {
    const performer = training.performer.trim();
    const program = training.program.trim();

    if (!performer || !program) return acc;

    if (!acc[performer]) {
      acc[performer] = {};
    }

    if (!acc[performer][program]) {
      acc[performer][program] = {
        name: program,
        total: 0,
        count: 0,
      };
    }

    acc[performer][program].total += training.calories;
    acc[performer][program].count += 1;

    return acc;
  }, {});

  return (
    <div className="fl-app">
      <header className="fl-header">
        <button className="fl-brand" type="button" onClick={() => go("home")}>
          <span>MY BOXING JOURNAL</span>
          <strong>
            B-FITLOG<span>.</span>
          </strong>
        </button>
        <button
          className="fl-icon-button"
          type="button"
          aria-label="設定"
          onClick={() => go("settings")}
        >
          <i className="fa-solid fa-gear"></i>
        </button>
      </header>
      <main className="fl-main">
        {page === "home" && (
          <section className="fl-page">
            <div className="fl-month-switch">
              <button aria-label="前の月" onClick={() => switchMonth(-1)}>
                ‹
              </button>
              <strong>
                {month.getFullYear()}/{String(month.getMonth() + 1).padStart(2, "0")}
              </strong>
              <button aria-label="次の月" onClick={() => switchMonth(1)}>
                ›
              </button>
            </div>
            <div className="fl-stats">
              <div className="fl-stat fl-stat-count">
                <span><span className="material-symbols-outlined">sports_mma</span>WORKOUTS</span>
                <strong>
                  {monthItems.length}
                  <small> 回</small>
                </strong>
              </div>
              <div className="fl-stat fl-stat-accent">
                <span><i className="fa-solid fa-fire"></i>CALORIES</span>
                <strong>
                  {totalKcal(monthItems).toLocaleString()}
                  <small> kcal</small>
                </strong>
              </div>
            </div>
            <section className="fl-card fl-calendar">
              <div className="fl-weekdays">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(
                  (day, index) => (
                    <span
                      key={day}
                      className={
                        index === 0
                          ? 'is-sunday'
                          : index === 6
                            ? 'is-saturday'
                            : ''
                      }
                    >
                      {day}
                    </span>
                  )
                )}
              </div>
              <div className="fl-days">
                {cells.map((day, i) => {
                  const key = day
                    ? `${monthKey}-${String(day).padStart(2, "0")}`
                    : "";
                  const count = day
                    ? trainings.filter((t) => t.date === key).length
                    : 0;
                  return day ? (
                    <button
                      key={i}
                      className={`fl-day
                        ${key === today() ? "is-today" : ""}
                        ${i % 7 === 0 ? "is-sunday" : ""}
                        ${i % 7 === 6 ? "is-saturday" : ""}
                      `}
                      type="button"
                      onClick={() => setSelectedDate(key)}
                    >
                      <span>{day}</span>
                      <span className="fl-day-dots">
                        {count > 0 && <i />}
                        {count > 1 && <i />}
                      </span>
                    </button>
                  ) : (
                    <span key={i} />
                  );
                })}
              </div>
            </section>
            <div className="fl-section-head">
              <h2>RECENT WORKOUTS</h2>
              <button type="button" onClick={() => go("history")}>
                VIEW ALL →
              </button>
            </div>
            {recent.length ? (
              recent.map((t) => (
                <button
                  className="fl-record-button"
                  key={t.id}
                  type="button"
                  onClick={() => openEdit(t)}
                >
                  {renderRecord(t)}
                </button>
              ))
            ) : (
              <p className="fl-empty">
                まだ記録がありません。＋から追加しよう！
              </p>
            )}
          </section>
        )}
        {page === "analytics" && (
          <section className="fl-page">
            <h1 className="fl-page-title">ANALYTICS</h1>
            <div className="fl-segment">
              {(["month", "year", "all"] as const).map((p, i) => (
                <button
                  key={p}
                  type="button"
                  className={period === p ? "active" : ""}
                  onClick={() => setPeriod(p)}
                >
                  {["月間", "年間", "全期間"][i]}
                </button>
              ))}
            </div>
            {period !== "all" && (
              <div className="fl-month-switch fl-compact">
                <button
                  onClick={() => switchMonth(period === "year" ? -12 : -1)}
                >
                  ‹
                </button>
                <strong>
                  {period === "year"
                    ? month.getFullYear()
                    : `${month.getFullYear()}/${String(
                      month.getMonth() + 1
                    ).padStart(2, "0")}`}
                </strong>
                <button onClick={() => switchMonth(period === "year" ? 12 : 1)}>
                  ›
                </button>
              </div>
            )}
            <div className="fl-segment fl-main-tabs">
              <button
                className={analysisTab === "calories" ? "active" : ""}
                onClick={() => setAnalysisTab("calories")}
              >
                <i className="fa-solid fa-fire"></i> CALORIES
              </button>
              <button
                className={analysisTab === "performers" ? "active" : ""}
                onClick={() => setAnalysisTab("performers")}
              >
                <i className="fa-solid fa-user"></i> PERFORMERS
              </button>
            </div>
            {analysisTab === "calories" ? (
              <section className="fl-card fl-calorie-analysis">
                <div className="fl-calorie-summary">
                  <div className="fl-calorie-label">
                    <span><i className="fa-solid fa-fire"></i>TOTAL CALORIES</span>
                  </div>

                  <div className="fl-calorie-total">
                    <strong>{totalKcal(periodItems).toLocaleString()}</strong>
                    <span>kcal</span>
                  </div>

                  <div className="fl-calorie-stats">
                    <div className="fl-calorie-workouts">
                      <span>WORKOUTS</span>
                      <strong>{periodItems.length}
                        <small> 回</small>
                      </strong>
                    </div>

                    <div className="fl-calorie-average">
                      <span>AVERAGE</span>
                      <strong>
                        {periodItems.length > 0
                          ? Math.round(
                            totalKcal(periodItems) / periodItems.length
                          ).toLocaleString()
                          : "0"}
                        <small> kcal</small>
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="fl-calorie-chart">
                  <h3>
                    {period === "month"
                      ? "DAILY CALORIES"
                      : "MONTHLY CALORIES"}
                  </h3>

                  {calorieChartData.length > 0 ? (
                    <>
                      <div className="fl-calorie-selected">
                        {(() => {
                          const selected =
                            calorieChartData.find(
                              (item) => item.date === selectedCalorieDate
                            ) ?? calorieChartData[calorieChartData.length - 1];

                          return (
                            <>
                              <span>{selected.label.replace(/\./g, "/")}</span>
                              <strong>
                                {selected.calories.toLocaleString()}
                                <small> kcal</small>
                              </strong>
                            </>
                          );
                        })()}
                      </div>

                      <div className={`fl-calorie-bars ${period === "all" ? "is-all" : ""}`}>
                        {calorieChartData.map((item) => {
                          const activeDate = calorieChartData.some(
                            (data) => data.date === selectedCalorieDate
                          )
                            ? selectedCalorieDate
                            : calorieChartData[calorieChartData.length - 1].date;

                          const isActive = item.date === activeDate;

                          return (
                            <div className="fl-calorie-bar-item" key={item.date}>
                              <button
                                type="button"
                                className={`fl-calorie-bar-column ${isActive ? "is-active" : ""
                                  }`}
                                onClick={() => setSelectedCalorieDate(item.date)}
                                aria-label={`${item.label} ${item.calories} kcal`}
                              >
                                <span
                                  className="fl-calorie-bar-fill"
                                  style={{
                                    height: `${(item.calories / maxChartCalories) * 100
                                      }%`,
                                  }}
                                />
                              </button>

                              <span className="fl-calorie-bar-date">
                                {item.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <p className="fl-empty">
                      この期間の記録はありません
                    </p>
                  )}
                </div>

                <div className="fl-performer-calories">
                  <h3>PERFORMER CALORIES</h3>

                  {performerCalories.length > 0 ? (
                    performerCalories.map((item) => {
                      const isOpen = openCaloriePerformer === item.name;

                      const programs = Object.values(
                        performerProgramCalories[item.name] ?? {}
                      ).sort(
                        (a, b) =>
                          b.total / b.count - a.total / a.count
                      );

                      return (
                        <div className="fl-performer-calorie-item" key={item.name}>
                          <button
                            type="button"
                            className="fl-performer-calorie-toggle"
                            aria-expanded={isOpen}
                            onClick={() =>
                              setOpenCaloriePerformer(isOpen ? null : item.name)
                            }
                          >
                            <span className="fl-performer-calorie-name">
                              <i className="fa-solid fa-user"></i>
                              {item.name}
                            </span>

                            <span className="fl-performer-calorie-stats">
                              <span>
                                <span>TOTAL</span>
                                <strong>
                                  {item.total.toLocaleString()}
                                  <small> kcal</small>
                                </strong>
                              </span>

                              <span>
                                <span>AVG</span>
                                <strong>
                                  {Math.round(item.total / item.count).toLocaleString()}
                                  <small> kcal</small>
                                </strong>
                              </span>
                            </span>

                            <i
                              className={`fa-solid fa-chevron-${isOpen ? "up" : "down"} fl-performer-calorie-arrow`}
                            ></i>
                          </button>

                          {isOpen && (
                            <div className="fl-performer-programs">
                              <h4>PROGRAM AVERAGE</h4>

                              {programs.map((program) => (
                                <div className="fl-performer-program-row" key={program.name}>
                                  <div>
                                    <strong>{program.name}</strong>
                                    <span>{program.count} 回参加</span>
                                  </div>

                                  <div className="fl-performer-program-average">
                                    <strong>
                                      {Math.round(
                                        program.total / program.count
                                      ).toLocaleString()}
                                    </strong>
                                    <small> kcal</small>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="fl-empty">この期間の記録はありません</p>
                  )}
                </div>
              </section>
            ) : (
              <>
                <section className="fl-card">
                  <h2><i className="fa-solid fa-crown"></i>RANKING</h2>
                  {(expanded ? ranking : ranking.slice(0, 5)).map(
                    ([name, count], i) => (
                      <button
                        key={name}
                        className={`fl-ranking-item ${activePerformer === name ? "selected" : ""}`}
                        onClick={() => {
                          setSelectedPerformer(name);
                          setDetailTab("programs");
                        }}
                      >
                        <span className="fl-rank">{i + 1}</span>
                        <span className="fl-ranking-body">
                          <span>
                            <strong>{name}</strong>
                            <b>{count} 回</b>
                          </span>
                          <span className="fl-bar">
                            <span
                              style={{
                                width: `${(count / (ranking[0]?.[1] || 1)) * 100}%`,
                              }}
                            />
                          </span>
                        </span>
                      </button>
                    ),
                  )}
                  {ranking.length > 5 && (
                    <button
                      className="fl-outline"
                      onClick={() => setExpanded((v) => !v)}
                    >
                      {expanded ? "閉じる ↑" : "すべて見る ↓"}
                    </button>
                  )}
                  {!ranking.length && (
                    <p className="fl-empty">この期間の記録はありません</p>
                  )}
                </section>
                {!!activePerformer && (
                  <section className="fl-card">
                    <div className="fl-section-head">
                      <div>
                        <span className="fl-overline">SELECTED PERFORMER</span>
                        <h2>{activePerformer}</h2>
                      </div>
                      <strong>{personItems.length} 回</strong>
                    </div>
                    <div className="fl-segment">
                      <button
                        className={detailTab === "programs" ? "active" : ""}
                        onClick={() => setDetailTab("programs")}
                      >
                        プログラム内訳
                      </button>
                      <button
                        className={detailTab === "history" ? "active" : ""}
                        onClick={() => setDetailTab("history")}
                      >
                        参加履歴
                      </button>
                    </div>
                    {detailTab === "programs"
                      ? programCounts.map(([name, count]) => (
                        <div className="fl-bar-row" key={name}>
                          <div>
                            <strong>{name}</strong>
                            <b>{count} 回</b>
                          </div>
                          <div className="fl-bar">
                            <span
                              style={{
                                width: `${(count / (programCounts[0]?.[1] || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))
                      : sorted(personItems).map((t) => (
                        <button
                          className="fl-record-button"
                          key={t.id}
                          onClick={() => openEdit(t)}
                        >
                          {renderRecord(t, false, true)}
                        </button>
                      ))}
                  </section>
                )}
              </>
            )}
          </section>
        )}
        {page === "history" && (
          <section className="fl-page">
            <div className="fl-section-head">
              <h1 className="fl-page-title">HISTORY</h1>
              <button onClick={() => go("home")}>← HOME</button>
            </div>
            <div className="fl-card fl-filters">
              <input
                className="fl-search-input"
                type="search"
                placeholder="日付・パフォーマー・プログラムで検索"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHistoryLimit(10);
                }}
              />
              <select
                value={historyPerformer}
                onChange={(e) => {
                  setHistoryPerformer(e.target.value);
                  setHistoryLimit(10);
                }}
              >
                <option value="all">すべてのパフォーマー</option>
                {performers.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="fl-history-period">
              <div className="fl-segment">
                {(["month", "year", "all"] as const).map((p, i) => (
                  <button
                    key={p}
                    type="button"
                    className={historyMode === p ? "active" : ""}
                    onClick={() => {
                      setHistoryMode(p);
                      setHistoryLimit(10);
                    }}
                  >
                    {["月間", "年間", "全期間"][i]}
                  </button>
                ))}
              </div>

              {historyMode !== "all" && (
                <div className="fl-month-switch fl-compact">
                  <button
                    type="button"
                    aria-label="前の期間"
                    onClick={() => changeHistoryPeriod(-1)}
                  >
                    ‹
                  </button>

                  <strong>
                    {historyMode === "month"
                      ? `${historyPeriod.getFullYear()}/${String(
                        historyPeriod.getMonth() + 1
                      ).padStart(2, "0")}`
                      : historyPeriod.getFullYear()}
                  </strong>

                  <button
                    type="button"
                    aria-label="次の期間"
                    onClick={() => changeHistoryPeriod(1)}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
            <p className="fl-hint">{history.length}件の記録</p>
            {history
              .slice(0, historyLimit)
              .map((t) => renderRecord(t, true))}

            {history.length > historyLimit && (
              <button
                type="button"
                className="fl-more-btn"
                onClick={() => setHistoryLimit((prev) => prev + 10)}
              >
                もっと見る
              </button>
            )}
            {!history.length && (
              <p className="fl-empty">該当する記録はありません</p>
            )}
          </section>
        )}
        {page === "settings" && (
          <section className="fl-page">
            <h1 className="fl-page-title">SETTINGS</h1>

            <section className="fl-card fl-settings-card">
              <div className="fl-settings-heading">
                <span className="fl-settings-icon"><i className="fa-solid fa-database"></i></span>
                <h2>データのバックアップ・復元</h2>
              </div>

              <p className="fl-settings-description">
                大切なトレーニング記録をファイルに保存したり、
                以前のデータを復元できます。
              </p>

              <DataBackup trainings={trainings} onImport={setTrainings} />

              <div className="fl-settings-notice">
                <span className="fl-settings-notice-icon">ⓘ</span>
                <p>
                  記録が消えないよう、定期的にバックアップを保存してください。
                </p>
              </div>
            </section>
          </section>
        )}
      </main>
      <nav className="fl-bottom-nav" aria-label="メインナビゲーション">
        <button
          className={page === "home" ? "active" : ""}
          onClick={() => go("home")}
        >
          <span><i className="fa-solid fa-house"></i></span>
          <small>HOME</small>
        </button>
        <button
          className="fl-add"
          aria-label="記録を追加"
          onClick={() => openAdd()}
        >
          ＋
        </button>
        <button
          className={page === "analytics" ? "active" : ""}
          onClick={() => go("analytics")}
        >
          <span><i className="fa-solid fa-chart-simple"></i></span>
          <small>ANALYTICS</small>
        </button>
      </nav>
      {selectedDate && (
        <div
          className="fl-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedDate(null);
          }}
        >
          <section
            className="fl-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="日付の記録"
          >
            <div className="fl-sheet-handle" />
            <div className="fl-section-head">
              <h2>{selectedDate.replace(/-/g, "/")}</h2>
              <button className="out-btn" aria-label="閉じる" onClick={() => setSelectedDate(null)}>
                ✕
              </button>
            </div>
            {dayItems.length ? (
              dayItems.map((t) => renderRecord(t, true, false, true))
            ) : (
              <p className="fl-empty">この日の記録はありません</p>
            )}
            <button
              className="fl-primary"
              onClick={() => openAdd(selectedDate)}
            >
              ＋ この日に記録する
            </button>
          </section>
        </div>
      )}
      {formOpen && (
        <div
          className="fl-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <section
            className="fl-modal"
            role="dialog"
            aria-modal="true"
            aria-label="トレーニング記録"
          >
            <div className="fl-section-head">
              {/* <h2>
                {editingId === null ? "トレーニングを記録" : "記録を編集"}
              </h2> */}
              <button className="out-btn" aria-label="閉じる" onClick={() => setFormOpen(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={save} className="fl-form">
              <label>
                日付
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                パフォーマー
                <input
                  required
                  value={performer}
                  onChange={(e) => setPerformer(e.target.value)}
                  autoComplete="off"
                />

                {performer.trim() !== "" && (
                  <div className="fl-autocomplete">
                    {performers
                      .filter(
                        (p) =>
                          p.toLowerCase().startsWith(performer.trim().toLowerCase()) &&
                          p.toLowerCase() !== performer.trim().toLowerCase()
                      )
                      .slice(0, 5)
                      .map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPerformer(p)}
                        >
                          {p}
                        </button>
                      ))}
                  </div>
                )}

                <div className="fl-suggestions">
                  {frequentPerformers.slice(0, 5).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={performer === p ? "is-active" : ""}
                      onClick={() => setPerformer(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </label>
              <label>
                プログラム
                <input
                  required
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  autoComplete="off"
                />

                {program.trim() !== "" && (
                  <div className="fl-autocomplete">
                    {[...new Set(trainings.map((t) => t.program).filter(Boolean))]
                      .filter(
                        (p) =>
                          p.toLowerCase().startsWith(program.trim().toLowerCase()) &&
                          p.toLowerCase() !== program.trim().toLowerCase()
                      )
                      .slice(0, 5)
                      .map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setProgram(p)}
                        >
                          {p}
                        </button>
                      ))}
                  </div>
                )}

                <div className="fl-suggestions">
                  {frequentPrograms.slice(0, 5).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={program === p ? "is-active" : ""}
                      onClick={() => setProgram(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </label>
              <div className="fl-form-time">
                <span>開始時刻</span>

                <div className="fl-suggestions">
                  {programStartTimes.map((time) => (
                    <button
                      key={time}
                      type="button"
                      className={startTime === time ? "is-active" : ""}
                      onClick={() =>
                        setStartTime(startTime === time ? "" : time)
                      }
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
              <label>
                消費カロリー（kcal）
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                />
              </label>
              <button className="fl-primary" type="submit">
                {editingId === null ? "記録を追加" : "変更を保存"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
export default App;
