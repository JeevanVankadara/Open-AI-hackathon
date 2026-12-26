import { useEffect } from 'react';
import { followOrders } from '../services/order.service';
import useOrderStore from '../stores/order.store';

// Keeps the order store up to date while the component is on screen.
const useOrderStream = () => {
  const { setOrders, saveOrder, setError, clearOrders } = useOrderStore();

  useEffect(() => {
    const controller = new AbortController();
    followOrders({ signal: controller.signal, onOrders: setOrders, onOrder: saveOrder }).catch(setError);

    return () => {
      controller.abort();
      clearOrders();
    };
  }, [setOrders, saveOrder, setError, clearOrders]);
};

export default useOrderStream;
