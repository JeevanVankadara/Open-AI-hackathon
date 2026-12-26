import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import useCartStore from './cart.store';

const useLocationStore = create(persist(
  (set) => ({
    location: null,
    // A new address makes it a different order, so it needs a new idempotency key.
    setLocation: ({ label, latitude, longitude }) => {
      set({ location: { label, latitude, longitude } });
      useCartStore.getState().renewKey();
    },
    clearLocation: () => set({ location: null }),
  }),
  { name: 'tomato-live-location' },
));

export default useLocationStore;
