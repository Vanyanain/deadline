import { useState } from "react";

/** One-tap daily mood/energy check-in that lives in the command bar.
 *  Persists per-day in localStorage and fires a `mood-change` window event so
 *  other surfaces (the Coach, Today's load) can retune to how you feel. */
export const MOODS = [
  { key: 1, icon: "sentiment_very_dissatisfied", label: "Rough", color: "#ef8f6b" },
  { key: 2, icon: "sentiment_dissatisfied", label: "Low", color: "#e0a94e" },
  { key: 3, icon: "sentiment_neutral", label: "Okay", color: "#9a95c0" },
  { key: 4, icon: "sentiment_satisfied", label: "Good", color: "#5bbe93" },
  { key: 5, icon: "sentiment_very_satisfied", label: "Great", color: "#4fd6a8" },
];

const todayKey = () => `deadline_mood_${new Date().toISOString().slice(0, 10)}`;

export function getTodayMood() {
  try {
    const v = Number(localStorage.getItem(todayKey()));
    return v >= 1 && v <= 5 ? v : null;
  } catch {
    return null;
  }
}

export default function MoodPicker() {
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState(getTodayMood);
  const current = MOODS.find((m) => m.key === mood);

  function pick(m) {
    try {
      localStorage.setItem(todayKey(), String(m.key));
    } catch {}
    setMood(m.key);
    setOpen(false);
    window.dispatchEvent(new CustomEvent("mood-change", { detail: { mood: m.key } }));
  }

  return (
    <div className="relative shrink-0">
      <button
        onClick={() => setOpen((o) => !o)}
        title="How are you today?"
        className="flex items-center gap-2 rounded-full bg-surface-container-high/70 border border-outline-variant/40 px-3 py-2 text-on-surface-variant hover:text-on-surface hover:border-primary/40 transition-colors"
      >
        <span
          className="material-symbols-outlined text-xl leading-none"
          style={current ? { color: current.color } : undefined}
        >
          {current ? current.icon : "mood"}
        </span>
        <span className="text-label-md font-medium hidden sm:inline">
          {current ? current.label : "How's today?"}
        </span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 mt-2 z-50 glass-card rounded-2xl p-2 flex gap-1 shadow-xl animate-fade-in-up">
            {MOODS.map((m) => (
              <button
                key={m.key}
                onClick={() => pick(m)}
                title={m.label}
                aria-label={m.label}
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all hover:scale-110 active:scale-95 ${
                  mood === m.key ? "bg-primary/15 ring-1 ring-primary/40" : "hover:bg-surface-container-high"
                }`}
              >
                <span className="material-symbols-outlined text-2xl" style={{ color: m.color }}>
                  {m.icon}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
