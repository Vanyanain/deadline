import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../api";
import { useAuth } from "../auth";
import TiltCard from "../components/TiltCard";
import KickstartModal from "../components/KickstartModal";
import UnblockModal from "../components/UnblockModal";
import PageHeader from "../components/PageHeader";
import MoodPicker, { getTodayMood } from "../components/MoodPicker";

// Softened, cosmos-friendly category hues (cooler + less clashy over the galaxy).
const CAT_COLOR = {
  academic: "#8b8ff2",
  work: "#7c7ff0",
  finance: "#e0a94e",
  health: "#5bbe93",
  personal: "#ef8f6b",
  admin: "#9a95c0",
};

const PRI_LABEL = { 1: "P1", 2: "P2", 3: "P3", 4: "P4", 5: "P5" };
const PRI_COLOR = {
  1: "bg-error/20 text-error",
  2: "bg-warning-amber/20 text-warning-amber",
  3: "bg-primary/20 text-primary",
  4: "bg-outline/20 text-outline",
  5: "bg-outline/10 text-outline",
};

function fmtDeadline(d) {
  if (!d) return "No deadline";
  try {
    const dt = new Date(d);
    const hrs = (dt - new Date()) / 36e5;
    if (hrs < 0) return "Overdue";
    if (hrs < 3) return `Due in ${Math.round(hrs * 60)}min`;
    if (hrs < 24) return `Due in ${Math.round(hrs)}h`;
    const days = Math.round(hrs / 24);
    if (days === 1) return "Due tomorrow";
    return `Due ${dt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  } catch {
    return d;
  }
}

function deadlineClass(d) {
  if (!d) return "text-on-surface-variant";
  try {
    const hrs = (new Date(d) - new Date()) / 36e5;
    if (hrs < 0) return "text-error font-bold";
    if (hrs < 24) return "text-warning-amber font-bold";
    return "text-on-surface-variant";
  } catch {
    return "text-on-surface-variant";
  }
}

function EditModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task.title || "",
    priority: task.priority || 3,
    effort_minutes: task.effort_minutes || 60,
    deadline: task.deadline ? task.deadline.slice(0, 16) : "",
    category: task.category || "personal",
    notes: task.notes || "",
  });

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-surface-container border border-outline-variant/40 rounded-2xl p-unit-lg w-full max-w-lg space-y-unit-md shadow-2xl animate-fade-in-up">
        <div className="flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md font-bold text-on-surface">Edit task</h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <input
          className="w-full bg-surface-container-high rounded-xl px-4 py-3 text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/50"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Task title"
        />

        <div className="grid grid-cols-2 gap-unit-sm">
          <div>
            <label className="text-label-md text-on-surface-variant block mb-1">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => set("priority", Number(e.target.value))}
              className="w-full bg-surface-container-high rounded-xl px-3 py-2 text-on-surface focus:outline-none"
            >
              {[1, 2, 3, 4, 5].map((p) => (
                <option key={p} value={p}>
                  P{p} {p === 1 ? "(Urgent)" : p === 5 ? "(Low)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-label-md text-on-surface-variant block mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className="w-full bg-surface-container-high rounded-xl px-3 py-2 text-on-surface focus:outline-none"
            >
              {["academic", "work", "finance", "health", "personal", "admin"].map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-unit-sm">
          <div>
            <label className="text-label-md text-on-surface-variant block mb-1">Deadline</label>
            <input
              type="datetime-local"
              value={form.deadline}
              onChange={(e) => set("deadline", e.target.value)}
              className="w-full bg-surface-container-high rounded-xl px-3 py-2 text-on-surface focus:outline-none"
            />
          </div>
          <div>
            <label className="text-label-md text-on-surface-variant block mb-1">Effort (min)</label>
            <input
              type="number"
              min={5}
              value={form.effort_minutes}
              onChange={(e) => set("effort_minutes", Number(e.target.value))}
              className="w-full bg-surface-container-high rounded-xl px-3 py-2 text-on-surface focus:outline-none"
            />
          </div>
        </div>

        <textarea
          rows={2}
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Notes (optional)"
          className="w-full bg-surface-container-high rounded-xl px-4 py-3 text-on-surface placeholder:text-outline resize-none focus:outline-none"
        />

        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high">
            Cancel
          </button>
          <button
            onClick={() => onSave({ ...form, deadline: form.deadline ? new Date(form.deadline).toISOString() : null })}
            className="px-5 py-2 bg-primary text-on-primary-fixed rounded-xl font-bold hover:bg-primary/90"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// Compact, cohesive filter ribbon — still click-to-filter, but reads as one control.
const RIBBON_TONE = {
  primary: "text-primary",
  error: "text-error",
  amber: "text-warning-amber",
  tertiary: "text-tertiary",
};
function FilterRibbon({ items, filter, onToggle }) {
  return (
    <section className="grid grid-cols-2 sm:flex sm:flex-wrap gap-unit-sm mb-gutter">
      {items.map((s) => {
        const active = filter === s.key;
        return (
          <button
            key={s.key}
            onClick={() => onToggle(s.key)}
            className={`flex items-center gap-2.5 rounded-xl px-unit-md py-unit-sm border transition-colors text-left ${
              active
                ? "bg-primary/10 border-primary/50"
                : "bg-surface-container-low border-outline-variant/30 hover:border-primary/40"
            }`}
          >
            <span className={`material-symbols-outlined text-xl shrink-0 ${RIBBON_TONE[s.tone]}`}>{s.icon}</span>
            <span className="text-headline-md font-bold text-on-surface leading-none">{s.value}</span>
            <span className="text-label-md text-on-surface-variant whitespace-nowrap">{s.label}</span>
            {active && <span className="material-symbols-outlined text-sm text-primary ml-auto sm:ml-1">close</span>}
          </button>
        );
      })}
    </section>
  );
}

export default function Today() {
  const { user, promptSignIn } = useAuth();
  const openKickstart = (t) => (user ? setKickstartTask(t) : promptSignIn());
  const openUnblock = (t) => (user ? setUnblockTask(t) : promptSignIn());
  const [tasks, setTasks] = useState([]);
  const [err, setErr] = useState("");
  const [editTask, setEditTask] = useState(null);
  const [kickstartTask, setKickstartTask] = useState(null);
  const [unblockTask, setUnblockTask] = useState(null);
  const [why, setWhy] = useState(null);
  const [whyLoading, setWhyLoading] = useState(false);
  const [suggest, setSuggest] = useState(null);
  const [filter, setFilter] = useState(null); // null | today | overdue | week | done
  const [expandedId, setExpandedId] = useState(null); // row whose action strip is open
  const [mood, setMood] = useState(getTodayMood);

  const loadTasks = useCallback(() => {
    api.tasks().then(({ tasks }) => setTasks(tasks || [])).catch(() => setErr("Couldn't load tasks."));
  }, []);

  useEffect(() => {
    loadTasks();
    api.suggest().then(setSuggest).catch(() => {});
  }, [loadTasks]);

  // Retune when the command-bar mood changes.
  useEffect(() => {
    const h = (e) => setMood(e.detail?.mood ?? getTodayMood());
    window.addEventListener("mood-change", h);
    return () => window.removeEventListener("mood-change", h);
  }, []);

  async function toggleDone(t) {
    if (!user) { promptSignIn(); return; }
    const next = t.status === "done" ? "todo" : "done";
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, status: next } : x)));
    try {
      await api.updateTask(t.id, { status: next });
    } catch {
      loadTasks();
    }
  }

  async function deleteTask(id) {
    if (!user) { promptSignIn(); return; }
    setTasks((ts) => ts.filter((x) => x.id !== id));
    try {
      await api.deleteTask(id);
    } catch {
      loadTasks();
    }
  }

  async function saveEdit(updates) {
    if (!user) { setEditTask(null); promptSignIn(); return; }
    setEditTask(null);
    try {
      await api.updateTask(editTask.id, updates);
      loadTasks();
    } catch {
      setErr("Couldn't save changes.");
    }
  }

  async function loadWhy(task) {
    if (why) {
      setWhy(null);
      return;
    }
    if (!user) { promptSignIn(); return; }
    setWhyLoading(true);
    try {
      const r = await api.whyNow(task.id);
      setWhy(r.reasoning);
    } catch {
      setWhy("Couldn't load reasoning right now.");
    } finally {
      setWhyLoading(false);
    }
  }

  const active = tasks.filter((t) => t.status !== "done");
  const done = tasks.filter((t) => t.status === "done");
  // ---- live dashboard stats + click-to-filter ----
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const in7d = new Date(now.getTime() + 7 * 24 * 36e5);

  const FILTER_TEST = {
    today: (t) => t.status !== "done" && t.deadline && new Date(t.deadline) <= endOfToday,
    overdue: (t) => t.status !== "done" && t.deadline && new Date(t.deadline) < now,
    week: (t) => t.status !== "done" && t.deadline && new Date(t.deadline) <= in7d,
    done: (t) => t.status === "done",
  };
  const FILTER_LABEL = { today: "Due today", overdue: "Overdue", week: "Due this week", done: "Completed" };

  const dueToday = tasks.filter(FILTER_TEST.today).length;
  const overdue = tasks.filter(FILTER_TEST.overdue).length;
  const dueWeek = tasks.filter(FILTER_TEST.week).length;
  const completionRate = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0;

  const byPriority = (a, b) => (a.priority ?? 5) - (b.priority ?? 5);
  const sorted = [...active].sort(byPriority);
  const filteredList = filter ? tasks.filter(FILTER_TEST[filter]).sort(byPriority) : null;
  const hero = filter ? null : sorted[0];
  const rest = filter ? filteredList : sorted.slice(1);
  const toggleFilter = (f) => setFilter((cur) => (cur === f ? null : f));

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = (user?.name || "").split(" ")[0];
  const dateStr = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const contextLine =
    active.length === 0
      ? "Your plate is clear. Time to plan ahead."
      : `${active.length} open task${active.length > 1 ? "s" : ""}${overdue > 0 ? ` · ${overdue} overdue` : ""}`;

  const moodNote =
    mood && mood <= 2
      ? "Running low today — one small win is enough. Start with just this one."
      : mood === 5
      ? "High energy today — a great moment for one deep-work block."
      : null;

  return (
    <main className="p-unit-lg md:p-margin-desktop pb-24">
      {editTask && (
        <EditModal task={editTask} onClose={() => setEditTask(null)} onSave={saveEdit} />
      )}
      <AnimatePresence>
        {kickstartTask && (
          <KickstartModal
            key="kickstart"
            task={kickstartTask}
            onClose={() => setKickstartTask(null)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {unblockTask && (
          <UnblockModal key="unblock" task={unblockTask} onClose={() => setUnblockTask(null)} />
        )}
      </AnimatePresence>

      {/* ① Command bar — greeting + date, mood, one primary action */}
      <PageHeader
        eyebrow={dateStr}
        title={greeting}
        accent={firstName || null}
        subtitle={contextLine}
        extra={<MoodPicker />}
        action={
          <Link
            to="/braindump"
            className="shrink-0 bg-primary text-on-primary-fixed font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:scale-102 active:scale-95 transition-transform shadow-lg shadow-primary/20"
          >
            <span className="material-symbols-outlined text-xl">add</span>
            <span className="hidden sm:inline">New task</span>
          </Link>
        }
      />

      {/* Status ribbon — click to filter */}
      <FilterRibbon
        filter={filter}
        onToggle={toggleFilter}
        items={[
          { key: "today", label: "Due today", value: dueToday, icon: "today", tone: "primary" },
          { key: "overdue", label: "Overdue", value: overdue, icon: "warning", tone: "error" },
          { key: "week", label: "This week", value: dueWeek, icon: "calendar_month", tone: "amber" },
          { key: "done", label: "Done", value: `${completionRate}%`, icon: "task_alt", tone: "tertiary" },
        ]}
      />

      {err && <p className="text-error mb-unit-md">{err}</p>}

      {/* AI tip */}
      {suggest?.ai_tip && (
        <div className="mb-gutter bg-surface-container-low border border-primary/20 rounded-2xl p-unit-md flex items-start gap-3">
          <span className="material-symbols-outlined text-primary shrink-0 mt-0.5">auto_awesome</span>
          <p className="text-on-surface-variant text-body-md">{suggest.ai_tip}</p>
        </div>
      )}

      {/* At-risk banners */}
      {suggest?.suggestions?.filter((s) => s.type === "at_risk" || s.type === "overdue").map((s) => (
        <div
          key={s.task_id}
          className={`mb-unit-sm rounded-xl px-unit-md py-unit-sm flex items-center gap-3 ${
            s.type === "overdue"
              ? "bg-error/10 border border-error/30 text-error"
              : "bg-warning-amber/10 border border-warning-amber/30 text-warning-amber"
          }`}
        >
          <span className="material-symbols-outlined">{s.icon}</span>
          <div>
            <span className="font-bold">{s.title}</span>
            <span className="ml-2 opacity-70">{s.body}</span>
          </div>
        </div>
      ))}

      {/* ② Focus stage — the one home for task actions (pinned footer dock) */}
      {hero && (
        <TiltCard
          max={5}
          className="animate-fade-in bg-gradient-to-br from-primary/15 to-surface-container-low border border-primary/20 rounded-2xl mb-gutter relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-72 h-72 bg-primary/10 rounded-full blur-[100px] -mr-24 -mt-24 pointer-events-none animate-pulse-slow" />
          <div className="relative p-unit-lg">
            <div className="flex items-start justify-between">
              <span className="text-label-md uppercase tracking-widest text-primary font-bold">
                Active priority
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleDone(hero)}
                  className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center hover:bg-primary/30 transition-colors"
                  title="Mark done"
                >
                  <span className="material-symbols-outlined text-base">check</span>
                </button>
                <button
                  onClick={() => (user ? setEditTask(hero) : promptSignIn())}
                  className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center hover:bg-surface-container-highest transition-colors"
                  title="Edit"
                >
                  <span className="material-symbols-outlined text-base">edit</span>
                </button>
              </div>
            </div>
            <h2 className="font-headline-lg text-headline-lg font-bold text-on-surface mt-2">
              {hero.title}
            </h2>
            {hero.notes && (
              <p className="text-on-surface-variant text-body-md mt-1 opacity-70">{hero.notes}</p>
            )}
            <div className="flex flex-wrap items-center gap-4 mt-4 text-on-surface-variant text-body-md">
              <span className={`flex items-center gap-1 ${deadlineClass(hero.deadline)}`}>
                <span className="material-symbols-outlined text-base">schedule</span>
                {fmtDeadline(hero.deadline)}
              </span>
              <span
                className="px-2 py-0.5 rounded-md text-xs font-bold capitalize"
                style={{
                  background: (CAT_COLOR[hero.category] || "#c0c1ff") + "22",
                  color: CAT_COLOR[hero.category] || "#c0c1ff",
                }}
              >
                {hero.category}
              </span>
              <span className={`px-2 py-0.5 rounded-md text-xs font-bold ${PRI_COLOR[hero.priority] || PRI_COLOR[3]}`}>
                {PRI_LABEL[hero.priority] || "P3"}
              </span>
            </div>

            {moodNote && (
              <div className="mt-4 flex items-start gap-2 text-on-surface-variant text-body-sm bg-surface-container-low/70 border border-outline-variant/30 rounded-xl px-unit-md py-unit-sm">
                <span className="material-symbols-outlined text-primary text-base shrink-0 mt-0.5">favorite</span>
                <span>{moodNote}</span>
              </div>
            )}

            {why && (
              <div className="mt-3 text-on-surface-variant text-body-md bg-surface-container-low border border-primary/20 rounded-xl p-unit-md flex gap-2 animate-fade-in-up">
                <span className="material-symbols-outlined text-primary text-base shrink-0 mt-0.5">
                  lightbulb
                </span>
                <span>{why}</span>
              </div>
            )}
          </div>

          {/* Pinned Focus dock — Kickstart / Why / Unblock always live here */}
          <div className="relative flex flex-wrap items-center gap-2 px-unit-lg py-unit-md border-t border-primary/20 bg-surface-container-low/60 backdrop-blur-sm">
            <span className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold mr-1">
              Focus
            </span>
            <button
              onClick={() => openKickstart(hero)}
              className="bg-primary text-on-primary-fixed font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:scale-102 active:scale-95 transition-transform shadow-lg shadow-primary/20"
            >
              <span className="material-symbols-outlined text-base">bolt</span>
              Kickstart
            </button>
            <button
              onClick={() => loadWhy(hero)}
              disabled={whyLoading}
              className="px-4 py-2.5 rounded-xl text-primary border border-primary/30 hover:bg-primary/10 font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-base">
                {whyLoading ? "progress_activity" : "psychology"}
              </span>
              {why ? "Hide" : "Why now?"}
            </button>
            <button
              onClick={() => openUnblock(hero)}
              className="px-4 py-2.5 rounded-xl text-on-surface-variant border border-outline-variant/50 hover:bg-surface-container-high hover:text-on-surface font-bold flex items-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-base">lock_open</span>
              Unblock
            </button>
            {hero.effort_minutes != null && (
              <span className="ml-auto flex items-center gap-1 text-label-md text-on-surface-variant">
                <span className="material-symbols-outlined text-base">timer</span>~{hero.effort_minutes} min
              </span>
            )}
          </div>
        </TiltCard>
      )}

      <div className="flex items-center justify-between mb-unit-md">
        <h3 className="text-label-md uppercase tracking-widest text-on-surface-variant font-bold flex items-center gap-2">
          {filter ? `${FILTER_LABEL[filter]} · ${rest.length}` : "Up next"}
        </h3>
        {filter && (
          <button
            onClick={() => setFilter(null)}
            className="text-label-md text-primary font-bold flex items-center gap-1 hover:opacity-80"
          >
            <span className="material-symbols-outlined text-base">close</span> Clear filter
          </button>
        )}
      </div>
      <motion.div layout className="flex flex-col gap-unit-sm">
        <AnimatePresence initial={false}>
        {rest.map((t) => {
          const open = expandedId === t.id;
          return (
          <motion.article
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
            whileHover={{ y: -3 }}
            className="bg-surface-container-low border border-outline-variant/30 border-l-[3px] rounded-xl px-unit-md py-unit-md flex flex-col"
            style={{ borderLeftColor: CAT_COLOR[t.category] || "#c0c1ff" }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  onClick={() => toggleDone(t)}
                  className="shrink-0 w-5 h-5 rounded border-2 border-outline-variant/50 flex items-center justify-center hover:border-primary transition-colors"
                >
                  {t.status === "done" && (
                    <span className="material-symbols-outlined text-sm text-primary">check</span>
                  )}
                </button>
                <div className="min-w-0">
                  <div className="font-medium text-on-surface truncate">{t.title}</div>
                  <div className="text-label-md text-on-surface-variant mt-0.5 capitalize">
                    {t.category} · ~{t.effort_minutes ?? "?"} min
                    {t.notes && <span className="ml-2 opacity-50 truncate"> · {t.notes}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                <span className={`text-label-md whitespace-nowrap ${deadlineClass(t.deadline)}`}>
                  {fmtDeadline(t.deadline)}
                </span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${PRI_COLOR[t.priority] || PRI_COLOR[3]}`}>
                  {PRI_LABEL[t.priority] || "P3"}
                </span>
                <button
                  onClick={() => setExpandedId(open ? null : t.id)}
                  aria-label={open ? "Hide actions" : "Show actions"}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-all ${
                    open ? "bg-surface-container-high text-primary" : ""
                  }`}
                >
                  <span className={`material-symbols-outlined text-lg transition-transform ${open ? "rotate-90" : ""}`}>
                    chevron_right
                  </span>
                </button>
              </div>
            </div>

            {open && (
              <div className="mt-unit-sm pt-unit-sm border-t border-outline-variant/20 flex flex-wrap gap-2 animate-fade-in">
                <button
                  onClick={() => openKickstart(t)}
                  className="flex items-center gap-1.5 text-label-md font-bold px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">bolt</span> Kickstart
                </button>
                <button
                  onClick={() => openUnblock(t)}
                  className="flex items-center gap-1.5 text-label-md font-bold px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">lock_open</span> I'm stuck
                </button>
                <button
                  onClick={() => (user ? setEditTask(t) : promptSignIn())}
                  className="flex items-center gap-1.5 text-label-md font-bold px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">edit</span> Edit
                </button>
                <button
                  onClick={() => deleteTask(t.id)}
                  className="flex items-center gap-1.5 text-label-md font-bold px-3 py-1.5 rounded-lg bg-error/10 text-error hover:bg-error/20 transition-colors ml-auto"
                >
                  <span className="material-symbols-outlined text-sm">delete</span> Delete
                </button>
              </div>
            )}
          </motion.article>
          );
        })}
        </AnimatePresence>

        {(filter ? rest.length === 0 : sorted.length === 0) && !err && (
          <div className="border border-outline-variant/40 rounded-2xl p-unit-xl text-center text-on-surface-variant">
            {filter ? (
              `No tasks ${FILTER_LABEL[filter].toLowerCase()}.`
            ) : (
              <>
                Nothing planned yet.{" "}
                <Link to="/braindump" className="text-primary font-bold">
                  Brain-dump your tasks
                </Link>{" "}
                to begin.
              </>
            )}
          </div>
        )}
      </motion.div>

      {!filter && done.length > 0 && (
        <section className="mt-gutter">
          <h3 className="text-label-md uppercase tracking-widest text-on-surface-variant font-bold mb-unit-md">
            Completed ({done.length})
          </h3>
          <div className="flex flex-col gap-unit-sm">
            {done.map((t) => (
              <div
                key={t.id}
                className="bg-surface-container-lowest rounded-xl px-unit-md py-unit-sm flex items-center justify-between opacity-50"
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleDone(t)}
                    className="w-5 h-5 rounded border-2 border-primary/50 bg-primary/20 flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-sm text-primary">check</span>
                  </button>
                  <span className="line-through text-on-surface-variant text-body-md">{t.title}</span>
                </div>
                <button
                  onClick={() => deleteTask(t.id)}
                  className="text-error/50 hover:text-error transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
