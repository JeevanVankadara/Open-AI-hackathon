import { callApi } from './api.service';

const getRestaurants = async () => {
  const { restaurants } = await callApi('/restaurants');
  return restaurants;
};

// Returns null when the account has not created its restaurant yet.
const getOwnRestaurant = async () => {
  try {
    const { restaurant } = await callApi('/restaurants/mine');
    return restaurant;
  } catch (error) {
    if (error.code === 'RESTAURANT_NOT_FOUND') {
      return null;
    }
    throw error;
  }
};

const createRestaurant = async ({ name, latitude, longitude }) => {
  const { restaurant } = await callApi('/restaurants', { method: 'POST', body: { name, latitude, longitude } });
  return restaurant;
};

export { createRestaurant, getOwnRestaurant, getRestaurants };
