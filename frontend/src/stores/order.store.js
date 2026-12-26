import { create } from 'zustand';

// Holds the orders from the live connection. They are null until the first update arrives.
const useOrderStore = create((set) => ({
  orders: null,
  error: null,
  setOrders: (orders) => set({ orders, error: null }),
  saveOrder: (order) => set(({ orders }) => {
    const savedOrders = orders ?? [];
    const isSaved = savedOrders.some(({ id }) => id === order.id);
    return {
      orders: isSaved
        ? savedOrders.map((savedOrder) => (savedOrder.id === order.id ? order : savedOrder))
        : [order, ...savedOrders],
    };
  }),
  setError: (error) => set({ error }),
  clearOrders: () => set({ orders: null, error: null }),
}));

export default useOrderStore;
