import { useState } from 'react';
import { Link } from 'react-router';
import Button from '../components/button.component';
import DishImage from '../components/dish-image.component';
import Icon from '../components/icon.component';
import LeafPanel from '../components/leaf-panel.component';
import LiveMap from '../components/live-map.component';
import { ErrorMessage, LoadingMessage } from '../components/message.component';
import StatusButton from '../components/status-button.component';
import useAction from '../hooks/action.hook';
import useAvailableOrders from '../hooks/available-orders.hook';
import useRestaurants from '../hooks/restaurants.hook';
import useRiderLocation from '../hooks/rider-location.hook';
import { claimOrder } from '../services/order.service';
import useOrderStore from '../stores/order.store';
import { getDistanceKm } from '../utils/distance';
import { formatDistance, formatItems, formatPrice } from '../utils/format';
import { isFinished } from '../utils/order-status';

const DeliveriesPage = () => {
  const { orders, error } = useOrderStore();
  const { restaurants } = useRestaurants();
  const currentOrder = orders?.find((order) => !isFinished(order));

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-5 pb-8">
      <header className="flex items-center justify-between py-4">
        <h1 className="text-xl font-semibold">Deliveries</h1>
        <Link to="/account" aria-label="Account" className="-mr-2.5 flex size-11 items-center justify-center">
          <Icon name="user" />
        </Link>
      </header>
      <main>
        <ErrorMessage error={error} />
        {!orders && !error && <LoadingMessage>Loading your deliveries…</LoadingMessage>}
        {currentOrder && (
          <CurrentDelivery key={currentOrder.id} order={currentOrder} restaurant={findRestaurant(restaurants, currentOrder)} />
        )}
        {orders && <AvailableOrders restaurants={restaurants} isBusy={Boolean(currentOrder)} />}
      </main>
    </div>
  );
};

function CurrentDelivery({ order, restaurant }) {
  const [isSharing, setIsSharing] = useState(false);
  const locationError = useRiderLocation(order.id, isSharing);
  const isPickedUp = order.status === 'PICKED_UP';
  const restaurantName = restaurant?.name ?? 'the restaurant';

  return (
    <section className="mb-7">
      <LeafPanel className="rounded-2xl">
        <div className="p-5 text-white">
          <p>Your delivery now</p>
          <h2 className="mt-1 text-3xl/10 font-semibold tracking-tight">
            {isPickedUp ? 'Go to the customer' : `Collect from ${restaurantName}`}
          </h2>
          <p className="mt-2">{getArrivalText(order)}</p>
          <p className="mt-5 border-t border-vein pt-4">{formatItems(order.items)}<br />From {restaurantName}</p>
          <div className="mt-5">
            <StatusButton orderId={order.id} status={isPickedUp ? 'DELIVERED' : 'PICKED_UP'} variant="light">
              {isPickedUp ? 'Mark as delivered' : 'Mark as picked up'}
            </StatusButton>
          </div>
        </div>
      </LeafPanel>
      <Button variant="soft" aria-pressed={isSharing} onClick={() => setIsSharing(!isSharing)} className="mt-3 w-full">
        {isSharing ? 'Stop sharing my location' : 'Share my live location'}
      </Button>
      <ErrorMessage error={locationError} />
      <LiveMap
        restaurant={restaurant}
        customer={order}
        rider={order.riderLocation}
        isPickedUp={isPickedUp}
        className="mt-3 h-64 overflow-hidden rounded-2xl"
      />
    </section>
  );
}

function AvailableOrders({ restaurants, isBusy }) {
  const { availableOrders, error, removeOrder } = useAvailableOrders();

  return (
    <section>
      <h2 className="text-xl font-semibold">{isBusy ? 'Next up' : 'Ready to collect'}</h2>
      {isBusy && <p className="mt-1 text-muted">Finish this delivery to take another.</p>}
      <ErrorMessage error={error} />
      {!availableOrders && !error && <LoadingMessage>Looking for orders…</LoadingMessage>}
      {availableOrders?.length === 0 && (
        <p className="py-4 text-muted">No food is waiting. New orders appear here by themselves.</p>
      )}
      <ul className="mt-1 divide-y divide-line">
        {availableOrders?.map((order) => (
          <AvailableOrder
            key={order.id}
            order={order}
            restaurant={findRestaurant(restaurants, order)}
            isBusy={isBusy}
            onRemove={removeOrder}
          />
        ))}
      </ul>
    </section>
  );
}

function AvailableOrder({ order, restaurant, isBusy, onRemove }) {
  const saveOrder = useOrderStore((state) => state.saveOrder);
  const { run: claim, isPending, error } = useAction(async () => {
    saveOrder(await claimOrder(order.id));
    onRemove(order.id);
  });

  return (
    <li className="py-4">
      <div className="flex items-center gap-3">
        <DishImage name={order.items[0].name} className="w-12" />
        <div className="flex-1">
          <p className="font-semibold">{restaurant?.name}</p>
          <p className="text-sm text-muted">
            {restaurant && `${formatDistance(getDistanceKm(restaurant, order))} trip, `}order {formatPrice(order.totalPaise)}
          </p>
        </div>
        <Button variant="soft" size="small" onClick={claim} disabled={isBusy || isPending}>Take it</Button>
      </div>
      <ErrorMessage error={error} />
    </li>
  );
}

function findRestaurant(restaurants, { restaurantId }) {
  return restaurants?.find(({ id }) => id === restaurantId);
}

function getArrivalText({ etaMinutes }) {
  return etaMinutes === null
    ? 'Share your location so the customer can follow you.'
    : `About ${Math.max(1, etaMinutes)} min to the customer`;
}

export default DeliveriesPage;
