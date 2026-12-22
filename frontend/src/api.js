import { demoTasks, demoSuggest, demoHabits, demoRealityCheck } from "./demo";

// In dev, Vite proxies /api/* → localhost:8080, so we use relative URLs.
// In production, set VITE_API_URL to the deployed backend URL.
const API = import.meta.env.VITE_API_URL || "";

const TOKEN_KEY = "deadline_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Called when a request comes back 401 — lets the app boot us to /login.
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Called when a signed-out visitor tries to perform a write/action — the app
// shows a "sign in to continue" prompt instead of calling the backend.
let onAuthRequired = () => {};
export function setAuthRequiredHandler(fn) {
  onAuthRequired = fn;
}

// Preview mode: no token = a guest browsing. Reads return demo data so the app
// looks alive; writes are blocked and trigger the sign-in prompt.
const isGuest = () => !tokenStore.get();
function guestBlock() {
  onAuthRequired();
  return Promise.reject(Object.assign(new Error("AUTH_REQUIRED"), { authRequired: true }));
}

async function req(path, opts = {}) {
  const token = tokenStore.get();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(opts.headers || {}),
  };
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  if (res.status === 401) {
    tokenStore.clear();
    onUnauthorized();
    throw new Error("401");
  }
  if (!res.ok) {
    let detail = `${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {}
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  // ---- auth ----
  register: (email, password, name, securityQuestion, securityAnswer) =>
    req("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
        name,
        security_question: securityQuestion,
        security_answer: securityAnswer,
      }),
    }),
  login: (email, password) =>
    req("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  securityQuestion: (email) =>
    req("/api/auth/security-question", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (email, answer, newPassword) =>
    req("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, answer, new_password: newPassword }),
    }),
  googleLogin: (credential) =>
    req("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    }),
  googleLoginToken: (access_token) =>
    req("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ access_token }),
    }),
  authConfig: () => req("/api/auth/config"),
  me: () => req("/api/auth/me"),
  updateProfile: (updates) =>
    isGuest() ? guestBlock()
      : req("/api/auth/profile", { method: "PATCH", body: JSON.stringify(updates) }),

  // ---- brain-dump / tasks ----
  // Reads: guests get demo data (so the app looks alive in preview mode).
  // Writes/actions: guests are blocked and prompted to sign in.
  braindump: (text) =>
    isGuest() ? guestBlock()
      : req("/api/braindump", { method: "POST", body: JSON.stringify({ text }) }),

  tasks: () => (isGuest() ? Promise.resolve({ tasks: demoTasks() }) : req("/api/tasks")),
  createTask: (data) =>
    isGuest() ? guestBlock()
      : req("/api/tasks", { method: "POST", body: JSON.stringify(data) }),
  updateTask: (id, updates) =>
    isGuest() ? guestBlock()
      : req(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(updates) }),
  deleteTask: (id) => (isGuest() ? guestBlock() : req(`/api/tasks/${id}`, { method: "DELETE" })),
  kickstart: (id, kind, fresh = false) =>
    isGuest() ? guestBlock()
      : req(`/api/tasks/${id}/kickstart`, { method: "POST", body: JSON.stringify({ kind, fresh }) }),
  whyNow: (id) => (isGuest() ? guestBlock() : req(`/api/tasks/${id}/why`)),
  unblock: (id, block) =>
    isGuest() ? guestBlock()
      : req(`/api/tasks/${id}/unblock`, { method: "POST", body: JSON.stringify({ block }) }),
  realityCheck: () => (isGuest() ? Promise.resolve(demoRealityCheck()) : req("/api/reality-check")),

  approvals: () => (isGuest() ? Promise.resolve({ approvals: [] }) : req("/api/approvals")),
  resolve: (id, decision) =>
    isGuest() ? guestBlock()
      : req(`/api/approvals/${id}`, { method: "POST", body: JSON.stringify({ decision }) }),

  chat: (message, history = []) =>
    isGuest() ? guestBlock()
      : req("/api/chat", { method: "POST", body: JSON.stringify({ message, history }) }),

  suggest: () => (isGuest() ? Promise.resolve(demoSuggest()) : req("/api/suggest")),

  habits: () => (isGuest() ? Promise.resolve({ habits: demoHabits() }) : req("/api/habits")),
  createHabit: (data) =>
    isGuest() ? guestBlock()
      : req("/api/habits", { method: "POST", body: JSON.stringify(data) }),
  checkHabit: (id, date) =>
    isGuest() ? guestBlock()
      : req(`/api/habits/${id}/check`, { method: "POST", body: JSON.stringify({ date }) }),
  deleteHabit: (id) => (isGuest() ? guestBlock() : req(`/api/habits/${id}`, { method: "DELETE" })),

  tick: () => (isGuest() ? guestBlock() : req("/tick", { method: "POST" })),
};
