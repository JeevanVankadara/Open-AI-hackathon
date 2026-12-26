import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Keeps the user details and token in the browser, so a refresh does not log the user out.
const useAuthStore = create(persist(
  (set) => ({
    user: null,
    token: null,
    saveLogin: ({ user, token }) => set({ user, token }),
    logOut: () => set({ user: null, token: null }),
  }),
  { name: 'tomato-live-auth' },
));

export default useAuthStore;
