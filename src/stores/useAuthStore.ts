import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AuthMode = 'signed-in' | 'guest' | null;

interface AuthState {
  mode: AuthMode;
  name: string | null;
  email: string | null;
  signIn: (email: string, name?: string) => void;
  signUp: (name: string, email: string) => void;
  continueAsGuest: () => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      mode: null,
      name: null,
      email: null,

      signIn: (email, name) =>
        set({
          mode: 'signed-in',
          email,
          name: name ?? email.split('@')[0] ?? 'Friend',
        }),

      signUp: (name, email) =>
        set({
          mode: 'signed-in',
          email,
          name: name || email.split('@')[0] || 'Friend',
        }),

      continueAsGuest: () =>
        set({ mode: 'guest', name: 'Guest', email: null }),

      signOut: () => set({ mode: null, name: null, email: null }),
    }),
    { name: 'grocery-buddy-auth' }
  )
);
