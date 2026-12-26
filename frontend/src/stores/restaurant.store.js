import { create } from 'zustand';
import { getRestaurants } from '../services/restaurant.service';

const useRestaurantStore = create((set) => ({
  restaurants: null,
  error: null,
  loadRestaurants: async () => {
    try {
      set({ restaurants: await getRestaurants(), error: null });
    } catch (error) {
      set({ error });
    }
  },
}));

export default useRestaurantStore;
