import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import PageHeader from "../components/PageHeader";

// Local-time YYYY-MM-DD (NOT UTC) so "today" matches the user's actual day.
function localDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/** Forgiving streak: walk back from today over the check history, spending one
 *  banked "grace day" per missed day. You bank one grace for every 7 days you've
 *  ever shown up — so a single slip never wipes the whole streak. */
function forgivingStreak(checks) {
  const set = new Set(checks || []);
  const total = set.size;
  const banked = Math.floor(total / 7);
  let remaining = banked;
  let streak = 0;
  const d = new Date();
  let first = true;
  for (let i = 0; i < 400; i++) {
    const ds = localDate(d);
    if (set.has(ds)) {
      streak++;
    } else if (first) {
      // today isn't ticked yet — neutral, don't break or spend a grace
    } else if (remaining > 0) {
      remaining--; // spend a banked grace day to bridge the gap
    } else {
      break;
    }
    first = false;
    d.setDate(d.getDate() - 1);
  }
  return { streak, banked, remaining };
}

const PRESET_HABITS = [
  { name: "Deep work (2h)", icon: "work", color: "#8083ff" },
  { name: "Exercise", icon: "fitness_center", color: "#7ee0a0" },
  { name: "Read 30 min", icon: "menu_book", color: "#ffb783" },
  { name: "No social media", icon: "block", color: "#F59E0B" },
  { name: "Journal", icon: "edit_note", color: "#c0c1ff" },
  { name: "Sleep by 11pm", icon: "bedtime", color: "#908fa0" },
];

function Ring({ pct, color = "#c0c1ff", checked = false }) {
  const r = 28, c = 2 * Math.PI * r;
  return (
    <svg width="72" height="72" viewBox="0 0 72 72">
      <circle cx="36" cy="36" r={r} fill="none" stroke="rgb(var(--surface-variant))" strokeWidth="6" />
      <circle
        cx="36" cy="36" r={r}
        fill="none"
        stroke={checked ? color : color + "80"}
        strokeWidth="6"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        strokeLinecap="round"
        transform="rotate(-90 36 36)"
        style={{ transition: "stroke-dashoffset 0.6s ease" }}
      />
      {checked && (
        <text x="36" y="41" textAnchor="middle" fill={color} fontSize="16" fontWeight="700">
          ✓
        </text>
      )}
    </svg>
  );
}

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("check_circle");
  const [newColor, setNewColor] = useState("#c0c1ff");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const { user, promptSignIn } = useAuth();

  const todayStr = localDate();

  async function loadHabits() {
    try {
      const { habits } = await api.habits();
      setHabits(habits || []);
    } catch {
      setErr("Couldn't load habits.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadHabits(); }, []);

  async function checkHabit(id) {
    if (!user) { promptSignIn(); return; }
    try {
      const { habit } = await api.checkHabit(id, todayStr);
      setHabits((hs) => hs.map((h) => (h.id === id ? { ...h, ...habit } : h)));
    } catch {
      setErr("Couldn't check habit.");
    }
  }

  async function deleteHabit(id) {
    if (!user) { promptSignIn(); return; }
    setHabits((hs) => hs.filter((h) => h.id !== id));
    try { await api.deleteHabit(id); } catch {}
  }

  async function addHabit(preset = null) {
    if (!user) { promptSignIn(); return; }
    const name = preset ? preset.name : newName.trim();
    if (!name) return;
    const icon = preset ? preset.icon : newIcon;
    const color = preset ? preset.color : newColor;
    try {
      const { habit } = await api.createHabit({ name, icon, color });
      setHabits((hs) => [...hs, { ...habit, streak: 0 }]);
      setNewName("");
      setShowCreate(false);
    } catch {
      setErr("Couldn't create habit.");
    }
  }

  if (loading) {
    return (
      <main className="p-unit-lg md:p-margin-desktop pb-24 flex items-center justify-center min-h-[60vh]">
        <span className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </main>
    );
  }

  const checkedToday = habits.filter((h) => h.checks?.includes(todayStr)).length;
  const pctToday = habits.length ? checkedToday / habits.length : 0;

  // ---- Levels (XP = all-time completions) + best forgiving streak + trophies ----
  const totalChecks = habits.reduce((n, h) => n + (h.checks?.length || 0), 0);
  const level = Math.floor(totalChecks / 7) + 1;
  const intoLevel = totalChecks % 7;
  const toNext = 7 - intoLevel;
  const bestStreak = habits.reduce((m, h) => Math.max(m, forgivingStreak(h.checks).streak), 0);

  const TROPHIES = [
    { id: "first", label: "First step", icon: "footprint", got: totalChecks >= 1 },
    { id: "week", label: "7-day streak", icon: "local_fire_department", got: bestStreak >= 7 },
    { id: "perfect", label: "Perfect day", icon: "stars", got: habits.length > 0 && pctToday === 1 },
    { id: "lvl5", label: "Level 5", icon: "military_tech", got: level >= 5 },
    { id: "month", label: "30-day streak", icon: "workspace_premium", got: bestStreak >= 30 },
  ];
  const trophiesGot = TROPHIES.filter((t) => t.got).length;

  return (
    <main className="p-unit-lg md:p-margin-desktop pb-24">
      <PageHeader
        eyebrow="Goals & habits"
        title="Build your streaks"
        subtitle={`${checkedToday} of ${habits.length || 0} done today · ${bestStreak}-day best streak`}
        extra={
          <div className="shrink-0 flex items-center gap-2 rounded-full bg-surface-container-high/70 border border-outline-variant/40 px-3 py-2">
            <span className="material-symbols-outlined text-xl text-primary">military_tech</span>
            <span className="text-label-md font-bold text-on-surface">Lv {level}</span>
          </div>
        }
        action={
          <button
            onClick={() => (user ? setShowCreate((s) => !s) : promptSignIn())}
            className="shrink-0 bg-primary text-on-primary-fixed font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:scale-102 active:scale-95 transition-transform"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span className="hidden sm:inline">Add habit</span>
          </button>
        }
      />

      {err && <p className="text-error mb-unit-md text-body-md">{err}</p>}

      {/* Momentum — today's progress, level, and trophies */}
      {habits.length > 0 && (
        <section className="mb-gutter bg-surface-container-low border border-outline-variant/40 rounded-2xl p-unit-lg">
          <div className="grid md:grid-cols-2 gap-unit-lg">
            {/* Today's progress */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-label-md uppercase tracking-widest text-on-surface-variant font-bold">
                  Today's progress
                </h3>
                <span className="text-primary font-bold text-headline-md">
                  {checkedToday}/{habits.length}
                </span>
              </div>
              <div className="w-full bg-surface-variant rounded-full h-3 overflow-hidden">
                <div
                  className="bg-primary h-3 rounded-full transition-all duration-700"
                  style={{ width: `${pctToday * 100}%` }}
                />
              </div>
              {pctToday === 1 && (
                <p className="text-primary font-bold text-body-md mt-2">🎯 Perfect day! All habits done.</p>
              )}
            </div>

            {/* Level progress */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-label-md uppercase tracking-widest text-on-surface-variant font-bold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base text-primary">military_tech</span>
                  Level {level}
                </h3>
                <span className="text-label-md text-on-surface-variant">
                  {toNext} to level up
                </span>
              </div>
              <div className="w-full bg-surface-variant rounded-full h-3 overflow-hidden">
                <div
                  className="bg-tertiary h-3 rounded-full transition-all duration-700"
                  style={{ width: `${(intoLevel / 7) * 100}%` }}
                />
              </div>
              <p className="text-label-md text-on-surface-variant mt-2">
                {totalChecks} lifetime completions
              </p>
            </div>
          </div>

          {/* Trophies */}
          <div className="mt-unit-lg pt-unit-md border-t border-outline-variant/30">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-label-md uppercase tracking-widest text-on-surface-variant font-bold">
                Trophies
              </h3>
              <span className="text-label-md text-on-surface-variant">{trophiesGot}/{TROPHIES.length}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TROPHIES.map((t) => (
                <div
                  key={t.id}
                  title={t.label}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-label-md transition-colors ${
                    t.got
                      ? "bg-primary/10 border-primary/40 text-on-surface"
                      : "border-outline-variant/30 text-on-surface-variant/50"
                  }`}
                >
                  <span className={`material-symbols-outlined text-base ${t.got ? "text-primary" : ""}`}>
                    {t.got ? t.icon : "lock"}
                  </span>
                  {t.label}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Create form */}
      {showCreate && (
        <section className="mb-gutter bg-surface-container-low border border-primary/20 rounded-2xl p-unit-lg space-y-unit-md">
          <h3 className="text-label-md uppercase tracking-widest text-on-surface-variant font-bold">
            New habit
          </h3>

          <div className="flex gap-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Habit name…"
              className="flex-1 bg-surface-container-high rounded-xl px-4 py-3 text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/50"
              onKeyDown={(e) => e.key === "Enter" && addHabit()}
            />
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              className="w-12 h-12 rounded-xl cursor-pointer border border-outline-variant/30 bg-transparent"
              title="Choose color"
            />
            <button
              onClick={() => addHabit()}
              disabled={!newName.trim()}
              className="bg-primary text-on-primary-fixed font-bold px-4 py-2 rounded-xl disabled:opacity-50"
            >
              Add
            </button>
          </div>

          <div>
            <p className="text-label-md text-on-surface-variant mb-2">Or pick a preset:</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {PRESET_HABITS.filter(
                (p) => !habits.find((h) => h.name === p.name)
              ).map((p) => (
                <button
                  key={p.name}
                  onClick={() => addHabit(p)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-outline-variant/30 text-on-surface-variant text-label-md hover:bg-surface-container-high transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-base" style={{ color: p.color }}>
                    {p.icon}
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Habit cards */}
      {habits.length === 0 ? (
        <div className="border border-outline-variant/40 rounded-2xl p-unit-xl text-center text-on-surface-variant">
          <span className="material-symbols-outlined text-4xl text-primary/40 block mb-2">
            target
          </span>
          <p>No habits yet. Add one to start building streaks.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
          {habits.map((h) => {
            const checked = h.checks?.includes(todayStr) || false;
            const { streak, remaining } = forgivingStreak(h.checks);
            const totalDays = h.checks?.length || 0;
            const pct = Math.min(1, streak / 30);

            return (
              <div
                key={h.id}
                className={`bg-surface-container-low border rounded-2xl p-unit-lg relative group transition-all duration-300 ${
                  checked ? "border-primary/30" : "border-outline-variant/40"
                }`}
              >
                <button
                  onClick={() => deleteHabit(h.id)}
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 text-error/50 hover:text-error transition-all"
                  title="Delete habit"
                >
                  <span className="material-symbols-outlined text-base">delete</span>
                </button>

                <div className="flex items-center gap-unit-md mb-unit-md">
                  <div className="relative">
                    <Ring pct={pct} color={h.color || "#c0c1ff"} checked={checked} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span
                        className="material-symbols-outlined text-xl"
                        style={{ color: h.color || "#c0c1ff" }}
                      >
                        {h.icon || "check_circle"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-on-surface">{h.name}</div>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="material-symbols-outlined text-base text-warning-amber">
                        local_fire_department
                      </span>
                      <span className="font-bold text-warning-amber">{streak}</span>
                      <span className="text-label-md text-on-surface-variant">day streak</span>
                    </div>
                    {/* Streak shields — banked grace days that forgive a miss */}
                    <div className="flex items-center gap-1 mt-0.5" title={`${remaining} grace day${remaining === 1 ? "" : "s"} banked — a missed day won't break your streak`}>
                      {remaining > 0 ? (
                        <>
                          {Array.from({ length: Math.min(remaining, 4) }, (_, i) => (
                            <span key={i} className="material-symbols-outlined text-[13px] text-tertiary">
                              shield
                            </span>
                          ))}
                          <span className="text-[11px] text-on-surface-variant ml-0.5">
                            {remaining} skip{remaining === 1 ? "" : "s"} banked
                          </span>
                        </>
                      ) : (
                        <span className="text-[11px] text-on-surface-variant/60">{totalDays} total days</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => !checked && checkHabit(h.id)}
                  disabled={checked}
                  className={`w-full py-2.5 rounded-xl font-bold text-body-md transition-all active:scale-95 flex items-center justify-center gap-2 ${
                    checked
                      ? "bg-primary/10 text-primary cursor-default"
                      : "bg-surface-container-high hover:bg-surface-container-highest text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    {checked ? "check_circle" : "radio_button_unchecked"}
                  </span>
                  {checked ? "Done today!" : "Mark done"}
                </button>

                {/* Last 7 days mini-calendar */}
                <div className="flex gap-1 mt-unit-sm justify-center">
                  {Array.from({ length: 7 }, (_, i) => {
                    const d = new Date();
                    d.setDate(d.getDate() - 6 + i);
                    const ds = localDate(d);
                    const done = h.checks?.includes(ds) || false;
                    const isT = ds === todayStr;
                    return (
                      <div
                        key={i}
                        title={ds}
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold transition-all ${
                          done
                            ? "border-2"
                            : "bg-surface-container-high text-on-surface-variant/40"
                        } ${isT ? "ring-1 ring-primary/50" : ""}`}
                        style={
                          done
                            ? {
                                background: (h.color || "#c0c1ff") + "30",
                                borderColor: h.color || "#c0c1ff",
                                color: h.color || "#c0c1ff",
                              }
                            : {}
                        }
                      >
                        {d.getDate()}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
