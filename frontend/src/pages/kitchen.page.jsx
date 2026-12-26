import { Link } from 'react-router';
import KitchenMenu from '../components/kitchen-menu.component';
import KitchenOrder from '../components/kitchen-order.component';
import { ErrorMessage, LoadingMessage } from '../components/message.component';
import RestaurantForm from '../components/restaurant-form.component';
import useCurrentTime from '../hooks/current-time.hook';
import useOrderStream from '../hooks/order-stream.hook';
import useRequest from '../hooks/request.hook';
import { getOwnRestaurant } from '../services/restaurant.service';
import useOrderStore from '../stores/order.store';

const COLUMNS = [
  { title: 'New', status: 'PLACED', emptyMessage: 'New orders appear here.' },
  { title: 'Cooking', status: 'ACCEPTED', emptyMessage: 'Nothing on the stove.' },
  { title: 'Ready', status: 'READY', emptyMessage: 'Nothing to collect.' },
];

const KitchenPage = () => {
  const {
    data: restaurant, error, load: loadRestaurant, setData: setRestaurant,
  } = useRequest(getOwnRestaurant);

  return (
    <div className="min-h-dvh bg-ground">
      <header className="flex items-center justify-between gap-4 bg-white px-5 py-3 md:px-8">
        <p className="text-xl font-semibold">{restaurant?.name ?? 'Tomato Live'}</p>
        <Link to="/account" className="py-2.5">Account</Link>
      </header>
      {restaurant === undefined && (
        <div className="px-5 py-6 md:px-8">
          {error ? <ErrorMessage error={error} onRetry={loadRestaurant} /> : <LoadingMessage>Opening your kitchen…</LoadingMessage>}
        </div>
      )}
      {restaurant === null && <RestaurantForm onCreate={setRestaurant} />}
      {restaurant && <Kitchen restaurant={restaurant} />}
    </div>
  );
};

function Kitchen({ restaurant }) {
  useOrderStream();
  const { orders, error } = useOrderStore();
  const now = useCurrentTime();

  return (
    <div className="grid items-start gap-6 px-5 py-6 md:px-8 lg:grid-cols-[3fr_1fr]">
      <main>
        <h1 className="sr-only">Orders</h1>
        <ErrorMessage error={error} />
        {!orders && !error && <LoadingMessage>Loading orders…</LoadingMessage>}
        {orders && (
          <div className="grid items-start gap-5 md:grid-cols-3">
            {COLUMNS.map((column) => (
              <OrderColumn
                key={column.status}
                {...column}
                orders={orders.filter(({ status }) => status === column.status).reverse()}
                restaurant={restaurant}
                now={now}
              />
            ))}
          </div>
        )}
      </main>
      <KitchenMenu restaurantId={restaurant.id} />
    </div>
  );
}

function OrderColumn({ title, emptyMessage, orders, restaurant, now }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}, {orders.length}</h2>
      {!orders.length && <p className="text-muted">{emptyMessage}</p>}
      {orders.map((order) => <KitchenOrder key={order.id} order={order} restaurant={restaurant} now={now} />)}
    </section>
  );
}

export default KitchenPage;
