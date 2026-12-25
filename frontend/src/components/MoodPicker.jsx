import { useState } from "react";

/** One-tap daily mood/energy check-in that lives in the command bar.
 *  Persists per-day in localStorage and fires a `mood-change` window event so
 *  other surfaces (the Coach, Today's load) can retune to how you feel.
 *  Desktop shows all 5 faces inline (discoverable); mobile uses a compact
 *  pill that opens the same faces. */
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

function saveMood(key, setMood, after) {
  try {
    localStorage.setItem(todayKey(), String(key));
  } catch {}
  setMood(key);
  after?.();
  window.dispatchEvent(new CustomEvent("mood-change", { detail: { mood: key } }));
}

function Faces({ mood, onPick, size = "w-8 h-8", icon = "text-2xl" }) {
  return MOODS.map((m) => (
    <button
      key={m.key}
      onClick={() => onPick(m)}
      title={m.label}
      aria-label={`Mood: ${m.label}`}
      className={`${size} rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 ${
        mood === m.key ? "bg-primary/15 ring-1 ring-primary/40" : "hover:bg-surface-container-highest"
      }`}
    >
      <span
        className={`material-symbols-outlined ${icon} leading-none`}
        style={{ color: m.color, opacity: mood && mood !== m.key ? 0.55 : 1 }}
      >
        {m.icon}
      </span>
    </button>
  ));
}

export default function MoodPicker() {
  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState(getTodayMood);
  const current = MOODS.find((m) => m.key === mood);

  return (
    <>
      {/* Desktop: faces inline so the check-in is obvious at a glance */}
      <div
        className="hidden lg:flex items-center gap-1.5 shrink-0 rounded-full bg-surface-container-high/50 border border-outline-variant/40 pl-3 pr-1.5 py-1"
        title="How are you today?"
      >
        <span className="text-label-md text-on-surface-variant whitespace-nowrap mr-0.5">
          {current ? "Today" : "How's today?"}
        </span>
        <div className="flex items-center gap-0.5">
          <Faces mood={mood} onPick={(m) => saveMood(m.key, setMood)} size="w-8 h-8" icon="text-2xl" />
        </div>
      </div>

      {/* Mobile / tablet: compact pill that opens the faces */}
      <div className="relative shrink-0 lg:hidden">
        <button
          onClick={() => setOpen((o) => !o)}
          title="How are you today?"
          className="flex items-center gap-1.5 rounded-full bg-surface-container-high/70 border border-outline-variant/40 px-3 py-2 text-on-surface-variant hover:text-on-surface hover:border-primary/40 transition-colors"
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
          <span className="material-symbols-outlined text-base leading-none opacity-70">expand_more</span>
        </button>

        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
            <div className="absolute right-0 mt-2 z-50 glass-card rounded-2xl p-2 flex gap-1 shadow-xl animate-fade-in-up">
              <Faces
                mood={mood}
                onPick={(m) => saveMood(m.key, setMood, () => setOpen(false))}
                size="w-11 h-11"
                icon="text-2xl"
              />
            </div>
          </>
        )}
      </div>
    </>
  );
}
