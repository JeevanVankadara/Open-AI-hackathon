import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const EMPTY_CART = { restaurant: null, items: [], idempotencyKey: null };

// Every change makes a new idempotency key, so only a repeat of the same order reuses one.
const useCartStore = create(persist(
  (set) => ({
    ...EMPTY_CART,
    addItem: ({ id: restaurantId, name: restaurantName }, { id, name, pricePaise }) => set((cart) => {
      const isSameRestaurant = cart.restaurant?.id === restaurantId;
      return {
        restaurant: { id: restaurantId, name: restaurantName },
        items: [...(isSameRestaurant ? cart.items : []), { id, name, pricePaise, quantity: 1 }],
        idempotencyKey: crypto.randomUUID(),
      };
    }),
    setQuantity: (id, quantity) => set((cart) => {
      const items = cart.items
        .map((item) => (item.id === id ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0);
      return items.length ? { items, idempotencyKey: crypto.randomUUID() } : EMPTY_CART;
    }),
    // Uses the latest prices and removes dishes that have sold out.
    matchMenu: (restaurantId, menuItems) => set((cart) => {
      if (cart.restaurant?.id !== restaurantId) {
        return cart;
      }

      const items = cart.items.flatMap((item) => {
        const menuItem = menuItems.find(({ id, isAvailable }) => id === item.id && isAvailable);
        return menuItem ? [{ ...item, pricePaise: menuItem.pricePaise }] : [];
      });
      return items.length ? { items } : EMPTY_CART;
    }),
    renewKey: () => set({ idempotencyKey: crypto.randomUUID() }),
    clearCart: () => set(EMPTY_CART),
  }),
  { name: 'tomato-live-cart' },
));

export default useCartStore;
