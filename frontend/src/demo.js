// Preview data shown to signed-out visitors so they can explore a populated app.
// The moment a guest tries to act (save a task, check a habit, chat, draft…),
// the UI prompts them to sign in instead — see api.js (guest reads return this
// data; guest writes trigger the sign-in prompt) and auth.jsx.

const H = 36e5; // one hour in milliseconds
const iso = (hoursFromNow) => new Date(Date.now() + hoursFromNow * H).toISOString();
const dateStr = (daysAgo = 0) => {
  const d = new Date(Date.now() - daysAgo * 24 * H);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
};

export function demoTasks() {
  return [
    { id: "demo1", title: "Finish DBMS assignment", deadline: iso(20), priority: 1, effort_minutes: 120, category: "academic", status: "todo", notes: "Chapters 4–5 problem set" },
    { id: "demo2", title: "Pay hostel mess fee", deadline: iso(6), priority: 2, effort_minutes: 15, category: "finance", status: "todo" },
    { id: "demo3", title: "Prep internship interview", deadline: iso(46), priority: 1, effort_minutes: 180, category: "work", status: "todo", notes: "DSA + system-design basics" },
    { id: "demo4", title: "Submit scholarship form", deadline: iso(-5), priority: 2, effort_minutes: 30, category: "admin", status: "todo" },
    { id: "demo5", title: "Call mom", deadline: iso(72), priority: 3, effort_minutes: 20, category: "personal", status: "todo" },
    { id: "demo6", title: "Read 2 chapters of OS", deadline: null, priority: 4, effort_minutes: 90, category: "academic", status: "todo" },
    { id: "demo7", title: "Submit lab record", deadline: iso(-30), priority: 3, effort_minutes: 45, category: "academic", status: "done" },
  ];
}

export function demoSuggest() {
  return {
    suggestions: [
      { type: "overdue", icon: "error", color: "error", title: "Overdue: Submit scholarship form", body: "This task is past its deadline. Decide: do it now, reschedule, or drop it.", task_id: "demo4" },
      { type: "at_risk", icon: "warning", color: "warning", title: "At risk: Finish DBMS assignment", body: "Only ~20h left but ~120 min of work needed.", task_id: "demo1" },
      { type: "progress", icon: "trending_up", color: "secondary", title: "14% complete this session", body: "1 of 7 tasks done. Keep the momentum!", task_id: null },
    ],
    ai_tip: "Start with the DBMS assignment — it's your highest-priority item and the clock is ticking. Give it one focused 25-minute block before touching anything else.",
  };
}

export function demoHabits() {
  return [
    { id: "dh1", name: "Deep work (2h)", icon: "work", color: "#8083ff", checks: [dateStr(0), dateStr(1), dateStr(2), dateStr(3)], streak: 4 },
    { id: "dh2", name: "Exercise", icon: "fitness_center", color: "#7ee0a0", checks: [dateStr(2), dateStr(3)], streak: 0 },
    { id: "dh3", name: "Read 30 min", icon: "menu_book", color: "#ffb783", checks: [dateStr(0), dateStr(1)], streak: 2 },
  ];
}

export function demoRealityCheck() {
  const mk = (id, title, category, eff, pri, deadline, reason) => ({
    id, title, category, effort_minutes: eff, priority: pri, deadline, reason,
  });
  return {
    verdict: "tight",
    headline: "2 tasks won't fit in time — ~2.5h of work has nowhere to go.",
    hours_needed: 7.5, hours_available: 5, hours_scheduled: 5, hours_at_risk: 2.5,
    horizon_days: 7,
    summary: "It's tight — about 5h of work fits but ~2.5h is at risk. Guard your focus time and move on the top items now.",
    buckets: {
      do_now: [
        mk("demo2", "Pay hostel mess fee", "finance", 15, 2, iso(6), "~15 min, due in 6h. It fits your time — get it done."),
        mk("demo1", "Finish DBMS assignment", "academic", 120, 1, iso(20), "~120 min, due in 20h. It fits your time — get it done."),
        mk("demo5", "Call mom", "personal", 20, 3, iso(72), "~20 min, due in 3d. It fits your time — get it done."),
      ],
      defer: [
        mk("demo3", "Prep internship interview", "work", 180, 1, iso(46), "P1 and won't fit before it's due (in 2d). Too important to drop — buy time with an extension."),
      ],
      drop: [
        mk("demo4", "Submit scholarship form", "admin", 30, 2, iso(-5), "P2, over capacity. Delegate it, simplify it, or let it go."),
      ],
    },
    ai: false,
  };
}
