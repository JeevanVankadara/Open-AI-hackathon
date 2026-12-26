const getCartCount = (items) => items.reduce((count, { quantity }) => count + quantity, 0);

const getCartTotal = (items) => items.reduce((total, { pricePaise, quantity }) => total + pricePaise * quantity, 0);

export { getCartCount, getCartTotal };
