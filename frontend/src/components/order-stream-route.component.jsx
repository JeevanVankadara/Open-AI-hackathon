import { Outlet } from 'react-router';
import useOrderStream from '../hooks/order-stream.hook';

const OrderStreamRoute = () => {
  useOrderStream();
  return <Outlet />;
};

export default OrderStreamRoute;
