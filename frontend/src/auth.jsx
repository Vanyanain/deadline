import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, tokenStore, setUnauthorizedHandler, setAuthRequiredHandler } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Signed-out visitors can browse in preview mode; this opens when they try to
  // act (api.js fires it via setAuthRequiredHandler on any guest write).
  const [signInPrompt, setSignInPrompt] = useState(false);
  const promptSignIn = useCallback(() => setSignInPrompt(true), []);
  const closeSignInPrompt = useCallback(() => setSignInPrompt(false), []);

  // Boot: if we have a token, resolve the current user.
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    setAuthRequiredHandler(() => setSignInPrompt(true));
    const token = tokenStore.get();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user } = await api.login(email, password);
    tokenStore.set(token);
    setUser(user);
    return user;
  }, []);

  const register = useCallback(
    async (email, password, name, securityQuestion, securityAnswer) => {
      const { token, user } = await api.register(
        email, password, name, securityQuestion, securityAnswer
      );
      tokenStore.set(token);
      setUser(user);
      return user;
    },
    []
  );

  const loginWithGoogle = useCallback(async (credential) => {
    const { token, user } = await api.googleLogin(credential);
    tokenStore.set(token);
    setUser(user);
    return user;
  }, []);

  const loginWithGoogleToken = useCallback(async (accessToken) => {
    const { token, user } = await api.googleLoginToken(accessToken);
    tokenStore.set(token);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Patch local user after a profile update without a refetch.
  const patchUser = useCallback((updates) => {
    setUser((u) => (u ? { ...u, ...updates } : u));
  }, []);

  // Gate an action behind auth: runs fn if signed in, else opens the prompt.
  // Guards clean UX at the trigger (api.js is the backstop for anything missed).
  const requireAuth = useCallback(
    (fn) => (...args) => {
      if (user) return fn?.(...args);
      setSignInPrompt(true);
      return undefined;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user, loading, login, register, loginWithGoogle, loginWithGoogleToken,
        logout, patchUser, requireAuth,
        signInPrompt, promptSignIn, closeSignInPrompt,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
