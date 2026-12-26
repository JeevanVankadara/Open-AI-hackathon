import { Link } from 'react-router';
import AppHeader from '../components/app-header.component';
import DishImage from '../components/dish-image.component';
import { ErrorMessage, LoadingMessage } from '../components/message.component';
import PageTitle from '../components/page-title.component';
import TabBar from '../components/tab-bar.component';
import useRestaurants from '../hooks/restaurants.hook';
import useOrderStore from '../stores/order.store';
import { getButtonStyle } from '../utils/button-style';
import { formatDate, formatItems, formatPrice } from '../utils/format';
import { getOrderSummary, isFinished } from '../utils/order-status';

const OrdersPage = () => {
  const { orders, error } = useOrderStore();
  const currentOrders = orders?.filter((order) => !isFinished(order)) ?? [];
  const pastOrders = orders?.filter(isFinished) ?? [];

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-xl px-5 pb-8">
        <PageTitle>Your orders</PageTitle>
        <ErrorMessage error={error} />
        {!orders && !error && <LoadingMessage>Loading your orders…</LoadingMessage>}
        {orders?.length === 0 && (
          <div className="flex flex-col items-start gap-5 py-8">
            <p className="text-muted">You have not ordered anything yet.</p>
            <Link to="/" className={getButtonStyle()}>Find something to eat</Link>
          </div>
        )}
        {currentOrders.length > 0 && <OrderList title="On the go" orders={currentOrders} />}
        {pastOrders.length > 0 && <OrderList title="Past orders" orders={pastOrders} />}
      </main>
      <TabBar />
    </div>
  );
};

function OrderList({ title, orders }) {
  const { restaurants } = useRestaurants();
  const getRestaurantName = (id) => restaurants?.find((restaurant) => restaurant.id === id)?.name ?? 'Your order';

  return (
    <section className="mt-3 mb-6">
      <h2 className="font-semibold text-muted">{title}</h2>
      <ul className="divide-y divide-line border-b border-line">
        {orders.map((order) => (
          <li key={order.id}>
            <Link to={`/orders/${order.id}`} className="flex items-center gap-4 py-4">
              <DishImage name={order.items[0].name} className="w-16" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{getRestaurantName(order.restaurantId)}</span>
                <span className="block truncate text-sm text-muted">{formatItems(order.items)}</span>
                <span className="block text-sm text-muted">{formatDate(order.createdAt)}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold">{formatPrice(order.totalPaise)}</span>
                <span className="block text-sm text-leaf">{getOrderSummary(order).title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default OrdersPage;
