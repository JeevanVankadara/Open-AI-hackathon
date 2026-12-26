import { callApi } from './api.service';

const getMenuItems = async (restaurantId) => {
  const { menuItems } = await callApi(`/restaurants/${restaurantId}/menu`);
  return menuItems;
};

const createMenuItem = async (restaurantId, { name, pricePaise }) => {
  const { menuItem } = await callApi(`/restaurants/${restaurantId}/menu`, {
    method: 'POST',
    body: { name, pricePaise },
  });
  return menuItem;
};

const updateMenuItem = async (restaurantId, itemId, changes) => {
  const { menuItem } = await callApi(`/restaurants/${restaurantId}/menu/${itemId}`, {
    method: 'PATCH',
    body: changes,
  });
  return menuItem;
};

export { createMenuItem, getMenuItems, updateMenuItem };
