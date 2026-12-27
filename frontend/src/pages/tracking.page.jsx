import { useParams } from 'react-router';
import AppHeader from '../components/app-header.component';
import DishImage from '../components/dish-image.component';
import LiveMap from '../components/live-map.component';
import { ErrorMessage, LoadingMessage } from '../components/message.component';
import OrderProgress from '../components/order-progress.component';
import PageTitle from '../components/page-title.component';
import PayButton from '../components/pay-button.component';
import StatusButton from '../components/status-button.component';
import TabBar from '../components/tab-bar.component';
import useRestaurants from '../hooks/restaurants.hook';
import useOrderStore from '../stores/order.store';
import { formatItems, formatPrice } from '../utils/format';
import { getOrderSummary } from '../utils/order-status';

const TrackingPage = () => {
  const { id } = useParams();
  const { orders, error } = useOrderStore();
  const order = orders?.find((item) => item.id === id);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl">
        <div className="px-5">
          <PageTitle backTo="/orders">Your order</PageTitle>
          <ErrorMessage error={error} />
          {!orders && !error && <LoadingMessage>Loading your order…</LoadingMessage>}
          {orders && !order && <p className="py-8 text-muted">This order was not found.</p>}
        </div>
        {order && <OrderDetails order={order} />}
      </main>
      <TabBar />
    </div>
  );
};

function OrderDetails({ order }) {
  const { restaurants } = useRestaurants();
  const restaurant = restaurants?.find(({ id }) => id === order.restaurantId);
  const { title, message } = getOrderSummary(order);

  return (
    <div className="md:grid md:grid-cols-[3fr_2fr] md:gap-8 md:px-5">
      <LiveMap
        restaurant={restaurant}
        customer={order}
        rider={order.riderLocation}
        isPickedUp={order.status === 'PICKED_UP'}
        className="h-93 overflow-hidden md:h-130 md:rounded-2xl"
      />
      <div className="flex flex-col gap-4 px-5 py-6 md:px-0 md:py-2">
        <div aria-live="polite">
          <h2 className="text-3xl/10 font-semibold tracking-tight">{title}</h2>
          <p className="mt-1 text-muted">{message}</p>
        </div>
        {order.status !== 'CANCELLED' && <OrderProgress order={order} />}
        <div className="flex items-center gap-3 border-t border-line pt-4">
          <DishImage name={order.items[0].name} className="w-18" />
          <div className="flex-1">
            <p className="font-semibold">{restaurant?.name}</p>
            <p className="text-sm text-muted">{formatItems(order.items)}</p>
          </div>
          <span className="font-semibold">{formatPrice(order.total)}</span>
        </div>
        {order.status === 'PLACED' && !order.isPaid && <PayButton order={order} />}
        {order.status === 'PLACED' && (
          <StatusButton orderId={order.id} status="CANCELLED" question="Cancel this order?" variant="danger">
            Cancel order
          </StatusButton>
        )}
      </div>
    </div>
  );
}

export default TrackingPage;
