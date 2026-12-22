import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

/** Shown when a signed-out visitor tries to DO something (save a task, check a
 *  habit, chat with the coach, draft a message…). Browsing the app is free; the
 *  moment it would touch their data, we ask them to sign in. Opened via the auth
 *  context (api.js fires it through setAuthRequiredHandler on any guest write). */
export default function SignInPrompt() {
  const { signInPrompt, closeSignInPrompt } = useAuth();
  const navigate = useNavigate();
  if (!signInPrompt) return null;

  const go = (mode) => {
    closeSignInPrompt();
    navigate("/login", { state: { mode } });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={closeSignInPrompt}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-surface-container border border-outline-variant/40 rounded-2xl p-unit-lg w-full max-w-md shadow-2xl animate-fade-in-up text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center mx-auto mb-unit-md">
          <span className="material-symbols-outlined text-primary text-3xl">lock</span>
        </div>
        <h3 className="font-headline-md text-headline-md font-bold text-on-surface">
          Sign in to continue
        </h3>
        <p className="text-on-surface-variant font-body-md mt-2">
          You've been exploring in preview mode. Create a free account to save your
          tasks, track habits, and let the AI coach work with your real plan.
        </p>

        <div className="flex flex-col gap-2 mt-unit-lg">
          <button
            onClick={() => go("signup")}
            className="w-full bg-primary text-on-primary-fixed font-bold px-5 py-3 rounded-xl hover:scale-[1.02] active:scale-95 transition-transform flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-base">rocket_launch</span>
            Create free account
          </button>
          <button
            onClick={() => go("signin")}
            className="w-full bg-surface-container-high text-on-surface font-bold px-5 py-3 rounded-xl hover:bg-surface-container-highest transition-colors"
          >
            I already have an account
          </button>
          <button
            onClick={closeSignInPrompt}
            className="w-full text-on-surface-variant font-medium px-5 py-2 rounded-xl hover:text-on-surface transition-colors text-label-md"
          >
            Keep exploring
          </button>
        </div>
      </div>
    </div>
  );
}
