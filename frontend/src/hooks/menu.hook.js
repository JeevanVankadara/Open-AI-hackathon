import { useCallback } from 'react';
import { getMenuItems } from '../services/menu.service';
import useRequest from './request.hook';

const useMenu = (restaurantId) => {
  const request = useCallback(() => getMenuItems(restaurantId), [restaurantId]);
  const { data: menuItems, error, load: loadMenu, setData: setMenuItems } = useRequest(request);

  const saveMenuItem = (savedItem) => setMenuItems((items) => [
    ...items.filter(({ id }) => id !== savedItem.id),
    savedItem,
  ].sort((first, second) => first.name.localeCompare(second.name)));

  return { menuItems, error, loadMenu, saveMenuItem };
};

export default useMenu;
