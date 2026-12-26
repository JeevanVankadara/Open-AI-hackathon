import { useEffect, useState } from 'react';
import { getAvailableOrders } from '../services/order.service';

const REFRESH_MS = 10_000;

const useAvailableOrders = () => {
  const [availableOrders, setAvailableOrders] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true;

    const refresh = async () => {
      try {
        const orders = await getAvailableOrders();
        if (isCurrent) {
          setAvailableOrders(orders);
          setError(null);
        }
      } catch (refreshError) {
        if (isCurrent) {
          setError(refreshError);
        }
      }
    };

    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, []);

  const removeOrder = (id) => setAvailableOrders((orders) => orders?.filter((order) => order.id !== id));

  return { availableOrders, error, removeOrder };
};

export default useAvailableOrders;
