import { useEffect } from 'react';
import useRestaurantStore from '../stores/restaurant.store';

const useRestaurants = () => {
  const { restaurants, error, loadRestaurants } = useRestaurantStore();

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  return { restaurants, error, loadRestaurants };
};

export default useRestaurants;
