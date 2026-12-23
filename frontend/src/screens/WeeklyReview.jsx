import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import PageHeader from "../components/PageHeader";
import Markdown from "../components/Markdown";

const CAT_COLOR = {
  academic: "#8b8ff2", work: "#7c7ff0", finance: "#e0a94e",
  health: "#5bbe93", personal: "#ef8f6b", admin: "#9a95c0",
};

function localDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A SoftHour-style "close the week" ritual, run by the Coach:
 *  what went well, what slipped, and what's next — computed from your plan. */
function Bucket({ title, icon, tone, items, empty, renderMeta }) {
  return (
    <section className="bg-surface-container-low border border-outline-variant/40 rounded-2xl p-unit-lg">
      <h3 className={`text-label-md uppercase tracking-widest font-bold mb-unit-md flex items-center gap-2 ${tone}`}>
        <span className="material-symbols-outlined text-base">{icon}</span>
        {title} · {items.length}
      </h3>
      {items.length === 0 ? (
        <p className="text-on-surface-variant text-body-sm">{empty}</p>
      ) : (
        <div className="flex flex-col gap-unit-sm">
          {items.slice(0, 6).map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-3 border-l-[3px] bg-surface-container rounded-lg px-unit-md py-unit-sm"
              style={{ borderLeftColor: CAT_COLOR[t.category] || "#c0c1ff" }}
            >
              <div className="min-w-0 flex-1">
                <div className="text-on-surface font-medium text-body-sm truncate">{t.title}</div>
                <div className="text-label-md text-on-surface-variant capitalize">{renderMeta(t)}</div>
              </div>
            </div>
          ))}
          {items.length > 6 && (
            <p className="text-label-md text-on-surface-variant pl-1">+{items.length - 6} more</p>
          )}
        </div>
      )}
    </section>
  );
}

export default function WeeklyReview() {
  const { user, promptSignIn } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [habits, setHabits] = useState([]);
  const [take, setTake] = useState("");
  const [takeLoading, setTakeLoading] = useState(false);

  useEffect(() => {
    api.tasks().then(({ tasks }) => setTasks(tasks || [])).catch(() => {});
    api.habits().then(({ habits }) => setHabits(habits || [])).catch(() => {});
  }, []);

  const now = new Date();
  const in7d = new Date(now.getTime() + 7 * 24 * 36e5);
  const byPriority = (a, b) => (a.priority ?? 5) - (b.priority ?? 5);

  const wins = tasks.filter((t) => t.status === "done");
  const slipped = tasks
    .filter((t) => t.status !== "done" && t.deadline && new Date(t.deadline) < now)
    .sort(byPriority);
  const next = tasks
    .filter((t) => t.status !== "done" && t.deadline && new Date(t.deadline) >= now && new Date(t.deadline) <= in7d)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  const todayStr = localDate();
  const streaksHeld = habits.filter((h) => (h.checks || []).includes(todayStr)).length;

  const fmt = (d) =>
    d ? new Date(d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "";

  const getTake = useCallback(async () => {
    if (!user) { promptSignIn(); return; }
    setTakeLoading(true);
    const prompt =
      `Give me a short, encouraging weekly review. This week I completed ${wins.length} task(s), ` +
      `have ${slipped.length} overdue, ${next.length} due in the next 7 days, and held ${streaksHeld} habit streak(s) today. ` +
      `${slipped.length ? `Overdue: ${slipped.slice(0, 4).map((t) => t.title).join(", ")}. ` : ""}` +
      `${next.length ? `Coming up: ${next.slice(0, 4).map((t) => t.title).join(", ")}. ` : ""}` +
      `In 3-4 sentences: celebrate a win, be honest about what slipped, and name ONE focus for next week.`;
    try {
      const { reply } = await api.chat(prompt, []);
      setTake(reply);
    } catch {
      setTake("Couldn't reach the Coach right now — try again in a moment.");
    } finally {
      setTakeLoading(false);
    }
  }, [user, promptSignIn, wins.length, slipped.length, next.length, streaksHeld, next, slipped]);

  return (
    <main className="p-unit-lg md:p-margin-desktop pb-24 max-w-5xl mx-auto">
      <PageHeader
        eyebrow="Weekly review"
        title="Close your week"
        subtitle="What went well, what slipped, and what's next."
        action={
          <button
            onClick={getTake}
            disabled={takeLoading}
            className="shrink-0 bg-primary text-on-primary-fixed font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 hover:scale-102 active:scale-95 transition-transform disabled:opacity-50"
          >
            <span className={`material-symbols-outlined text-base ${takeLoading ? "animate-spin" : ""}`}>
              {takeLoading ? "progress_activity" : "auto_awesome"}
            </span>
            <span className="hidden sm:inline">{takeLoading ? "Thinking…" : "Coach's take"}</span>
          </button>
        }
      />

      {/* Snapshot numbers */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-unit-sm mb-gutter">
        {[
          { n: wins.length, l: "Completed", icon: "task_alt", tone: "text-primary" },
          { n: slipped.length, l: "Slipped", icon: "warning", tone: "text-error" },
          { n: next.length, l: "Due next 7 days", icon: "calendar_month", tone: "text-warning-amber" },
          { n: streaksHeld, l: "Streaks held", icon: "local_fire_department", tone: "text-tertiary" },
        ].map((s) => (
          <div key={s.l} className="bg-surface-container-low border border-outline-variant/40 rounded-2xl p-unit-md flex items-center gap-3">
            <span className={`material-symbols-outlined text-xl ${s.tone}`}>{s.icon}</span>
            <div>
              <div className="text-headline-md font-bold text-on-surface leading-none">{s.n}</div>
              <div className="text-label-md text-on-surface-variant mt-0.5">{s.l}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Coach narrative */}
      {take && (
        <section className="mb-gutter bg-surface-container-low border border-primary/20 rounded-2xl p-unit-lg animate-fade-in-up">
          <h3 className="text-label-md uppercase tracking-widest text-primary font-bold mb-unit-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-base">smart_toy</span>
            Coach's take
          </h3>
          <div className="text-on-surface text-body-md leading-relaxed">
            <Markdown>{take}</Markdown>
          </div>
        </section>
      )}

      {/* Three buckets */}
      <div className="grid md:grid-cols-3 gap-gutter">
        <Bucket
          title="Wins"
          icon="emoji_events"
          tone="text-primary"
          items={wins}
          empty="Nothing finished yet — a fresh week to change that."
          renderMeta={(t) => `${t.category} · done`}
        />
        <Bucket
          title="Slipped"
          icon="history"
          tone="text-error"
          items={slipped}
          empty="Nothing overdue. Clean slate."
          renderMeta={(t) => `${t.category} · was due ${fmt(t.deadline)}`}
        />
        <Bucket
          title="Next 7 days"
          icon="arrow_forward"
          tone="text-warning-amber"
          items={next}
          empty="Nothing scheduled yet."
          renderMeta={(t) => `${t.category} · ${fmt(t.deadline)}`}
        />
      </div>

      {tasks.length === 0 && (
        <div className="mt-gutter border border-outline-variant/40 rounded-2xl p-unit-xl text-center text-on-surface-variant">
          Nothing to review yet.{" "}
          <Link to="/braindump" className="text-primary font-bold">Brain-dump your tasks</Link> to begin.
        </div>
      )}
    </main>
  );
}
