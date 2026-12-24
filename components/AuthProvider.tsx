"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const LOCAL_STORAGE_KEY = "visascope_travel_hub_v1";

export type AuthProviderKind = "firebase" | "supabase" | "none";
export type StorageMode = "firestore" | "supabase" | "local";

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

interface LocalHubState {
  savedPassports: string[];
  watchlist: string[];
}

interface SignUpResult {
  needsEmailConfirmation: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  authProvider: AuthProviderKind;
  googleAuthEnabled: boolean;
  firebaseConfigured: boolean;
  authLoading: boolean;
  storageMode: StorageMode;
  savedPassports: string[];
  watchlist: string[];
  authModalOpen: boolean;
  hubOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  openHub: () => void;
  closeHub: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<SignUpResult>;
  signOutUser: () => Promise<void>;
  toggleWatchlist: (iso3: string) => Promise<void>;
  addSavedPassport: (iso3: string) => Promise<void>;
  removeSavedPassport: (iso3: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeIsoList(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const code = item.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      out.push(code);
      if (out.length >= max) break;
    }
  }
  return out;
}

function readLocalHub(): LocalHubState {
  if (typeof window === "undefined") {
    return { savedPassports: [], watchlist: [] };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return { savedPassports: [], watchlist: [] };
    const parsed = JSON.parse(raw) as Partial<LocalHubState>;
    return {
      savedPassports: sanitizeIsoList(parsed.savedPassports, 5),
      watchlist: sanitizeIsoList(parsed.watchlist, 200),
    };
  } catch {
    return { savedPassports: [], watchlist: [] };
  }
}

function writeLocalHub(state: LocalHubState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authProvider, setAuthProvider] = useState<AuthProviderKind>("none");
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedPassports, setSavedPassports] = useState<string[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);

  // Detect active auth provider and initialize session listener
  useEffect(() => {
    const local = readLocalHub();
    setSavedPassports(local.savedPassports);
    setWatchlist(local.watchlist);

    if (isFirebaseConfigured()) {
      setAuthProvider("firebase");
      setGoogleAuthEnabled(true);
      const auth = getFirebaseAuth();
      if (!auth) {
        setAuthLoading(false);
        return;
      }
      const unsub = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          setUser({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName,
          });
        } else {
          setUser(null);
        }
        setAuthLoading(false);
      });
      return () => unsub();
    }

    if (isSupabaseConfigured()) {
      setAuthProvider("supabase");
      const supabase = createBrowserSupabaseClient();
      let active = true;

      // Live-detect whether Google OAuth is enabled in Supabase Dashboard
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseKey) {
        void fetch(`${supabaseUrl}/auth/v1/settings`, {
          headers: { apikey: supabaseKey },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((settings: { external?: { google?: boolean } } | null) => {
            if (!active) return;
            setGoogleAuthEnabled(Boolean(settings?.external?.google));
          })
          .catch(() => {
            if (!active) return;
            setGoogleAuthEnabled(false);
          });
      }

      void supabase.auth.getUser().then(({ data }) => {
        if (!active) return;
        if (data.user) {
          setUser({
            uid: data.user.id,
            email: data.user.email ?? null,
            displayName:
              (data.user.user_metadata?.full_name as string | undefined) ??
              (data.user.user_metadata?.name as string | undefined) ??
              null,
          });
        } else {
          setUser(null);
        }
        setAuthLoading(false);
      });

      const { data: listener } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          if (!active) return;
          if (session?.user) {
            setUser({
              uid: session.user.id,
              email: session.user.email ?? null,
              displayName:
                (session.user.user_metadata?.full_name as string | undefined) ??
                (session.user.user_metadata?.name as string | undefined) ??
                null,
            });
          } else {
            setUser(null);
          }
          setAuthLoading(false);
        }
      );

      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    setAuthProvider("none");
    setAuthLoading(false);
  }, []);

  // Sync Firestore users/{uid} when using Firebase Auth
  useEffect(() => {
    if (!user || authProvider !== "firebase") return;
    const db = getFirebaseDb();
    if (!db) return;

    const userDocRef = doc(db, "users", user.uid);
    const unsub = onSnapshot(
      userDocRef,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const remotePassports = sanitizeIsoList(data.savedPassports, 5);
        const remoteWatchlist = sanitizeIsoList(data.watchlist, 200);
        setSavedPassports(remotePassports);
        setWatchlist(remoteWatchlist);
        writeLocalHub({
          savedPassports: remotePassports,
          watchlist: remoteWatchlist,
        });
      },
      (err) => {
        console.warn("[AuthProvider] Firestore snapshot error:", err);
      }
    );

    return () => unsub();
  }, [user, authProvider]);

  // Sync Supabase public.user_travel_hub when using Supabase Auth
  useEffect(() => {
    if (!user || authProvider !== "supabase") return;
    const supabase = createBrowserSupabaseClient();
    let active = true;

    async function loadOrSeedRemoteHub() {
      if (!user) return;
      const { data, error } = await supabase
        .from("user_travel_hub")
        .select("saved_passports, watchlist")
        .eq("user_id", user.uid)
        .maybeSingle();

      if (!active || error) {
        if (error) {
          console.warn("[AuthProvider] Supabase hub fetch error:", error.message);
        }
        return;
      }

      if (data) {
        const remotePassports = sanitizeIsoList(data.saved_passports, 5);
        const remoteWatchlist = sanitizeIsoList(data.watchlist, 200);
        setSavedPassports(remotePassports);
        setWatchlist(remoteWatchlist);
        writeLocalHub({
          savedPassports: remotePassports,
          watchlist: remoteWatchlist,
        });
      } else {
        // Seed remote row from any existing local saved passports / watchlist
        const local = readLocalHub();
        if (local.savedPassports.length > 0 || local.watchlist.length > 0) {
          const { error: upsertErr } = await supabase
            .from("user_travel_hub")
            .upsert(
              {
                user_id: user.uid,
                saved_passports: local.savedPassports,
                watchlist: local.watchlist,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "user_id" }
            );
          if (upsertErr) {
            console.warn(
              "[AuthProvider] Supabase hub seed error:",
              upsertErr.message
            );
          }
        }
      }
    }

    void loadOrSeedRemoteHub();
    return () => {
      active = false;
    };
  }, [user, authProvider]);

  const persistPartial = useCallback(
    async (patch: Partial<LocalHubState>) => {
      const nextPassports = patch.savedPassports ?? savedPassports;
      const nextWatchlist = patch.watchlist ?? watchlist;

      if (patch.savedPassports !== undefined) setSavedPassports(nextPassports);
      if (patch.watchlist !== undefined) setWatchlist(nextWatchlist);

      writeLocalHub({
        savedPassports: nextPassports,
        watchlist: nextWatchlist,
      });

      if (!user) return;

      if (authProvider === "firebase") {
        const db = getFirebaseDb();
        if (db) {
          const userDocRef = doc(db, "users", user.uid);
          const payload: Record<string, unknown> = {
            updatedAt: serverTimestamp(),
          };
          if (patch.savedPassports !== undefined) {
            payload.savedPassports = nextPassports;
          }
          if (patch.watchlist !== undefined) {
            payload.watchlist = nextWatchlist;
          }
          await setDoc(userDocRef, payload, { merge: true });
        }
        return;
      }

      if (authProvider === "supabase") {
        const supabase = createBrowserSupabaseClient();
        const { error } = await supabase.from("user_travel_hub").upsert(
          {
            user_id: user.uid,
            saved_passports: nextPassports,
            watchlist: nextWatchlist,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
        if (error) {
          console.warn("[AuthProvider] Supabase hub save error:", error.message);
        }
      }
    },
    [savedPassports, watchlist, user, authProvider]
  );

  const toggleWatchlist = useCallback(
    async (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) return;
      const exists = watchlist.includes(code);
      const next = exists
        ? watchlist.filter((item) => item !== code)
        : [code, ...watchlist].slice(0, 200);
      await persistPartial({ watchlist: next });
    },
    [watchlist, persistPartial]
  );

  const addSavedPassport = useCallback(
    async (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) return;
      if (savedPassports.includes(code)) return;
      const next = [...savedPassports, code].slice(0, 5);
      await persistPartial({ savedPassports: next });
    },
    [savedPassports, persistPartial]
  );

  const removeSavedPassport = useCallback(
    async (iso3: string) => {
      const code = iso3.trim().toUpperCase();
      const next = savedPassports.filter((item) => item !== code);
      await persistPartial({ savedPassports: next });
    },
    [savedPassports, persistPartial]
  );

  const signInWithGoogle = useCallback(async () => {
    if (authProvider === "firebase") {
      const auth = getFirebaseAuth();
      if (!auth) throw new Error("Firebase is not configured.");
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setAuthModalOpen(false);
      return;
    }

    if (authProvider === "supabase") {
      if (!googleAuthEnabled) {
        throw new Error(
          "Google sign-in is not enabled yet in Supabase. Enable Google under Authentication → Providers in your Supabase Dashboard."
        );
      }
      const supabase = createBrowserSupabaseClient();
      const nextPath = `${window.location.pathname}${window.location.search}`;
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          scopes: "openid email profile",
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        if (error.message.toLowerCase().includes("provider is not enabled")) {
          throw new Error(
            "Google sign-in is not enabled yet in Supabase. Enable Google under Authentication → Providers in your Supabase Dashboard."
          );
        }
        throw new Error(error.message);
      }
      return;
    }

    throw new Error("Authentication is not configured.");
  }, [authProvider, googleAuthEnabled]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (authProvider === "firebase") {
        const auth = getFirebaseAuth();
        if (!auth) throw new Error("Firebase is not configured.");
        await signInWithEmailAndPassword(auth, email, password);
        setAuthModalOpen(false);
        return;
      }

      if (authProvider === "supabase") {
        const supabase = createBrowserSupabaseClient();
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw new Error(error.message);
        setAuthModalOpen(false);
        return;
      }

      throw new Error("Authentication is not configured.");
    },
    [authProvider]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string): Promise<SignUpResult> => {
      if (authProvider === "firebase") {
        const auth = getFirebaseAuth();
        if (!auth) throw new Error("Firebase is not configured.");
        await createUserWithEmailAndPassword(auth, email, password);
        setAuthModalOpen(false);
        return { needsEmailConfirmation: false };
      }

      if (authProvider === "supabase") {
        const supabase = createBrowserSupabaseClient();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              typeof window !== "undefined" ? window.location.origin : undefined,
          },
        });
        if (error) throw new Error(error.message);
        if (data.session) {
          setAuthModalOpen(false);
          return { needsEmailConfirmation: false };
        }
        return { needsEmailConfirmation: true };
      }

      throw new Error("Authentication is not configured.");
    },
    [authProvider]
  );

  const signOutUser = useCallback(async () => {
    if (authProvider === "firebase") {
      const auth = getFirebaseAuth();
      if (auth) await firebaseSignOut(auth);
      return;
    }
    if (authProvider === "supabase") {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    }
  }, [authProvider]);

  const storageMode: StorageMode = !user
    ? "local"
    : authProvider === "firebase"
      ? "firestore"
      : authProvider === "supabase"
        ? "supabase"
        : "local";

  return (
    <AuthContext.Provider
      value={{
        user,
        authProvider,
        googleAuthEnabled,
        firebaseConfigured: authProvider === "firebase",
        authLoading,
        storageMode,
        savedPassports,
        watchlist,
        authModalOpen,
        hubOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        openHub: () => setHubOpen(true),
        closeHub: () => setHubOpen(false),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOutUser,
        toggleWatchlist,
        addSavedPassport,
        removeSavedPassport,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider />");
  }
  return ctx;
}
