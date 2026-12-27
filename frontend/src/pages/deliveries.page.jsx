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
import useCurrentTime from '../hooks/current-time.hook';
import useOffers from '../hooks/offers.hook';
import useRestaurants from '../hooks/restaurants.hook';
import useRiderLocation from '../hooks/rider-location.hook';
import { acceptOffer, rejectOffer } from '../services/rider.service';
import useAuthStore from '../stores/auth.store';
import useOrderStore from '../stores/order.store';
import { getDistanceKm } from '../utils/distance';
import { formatDistance, formatItems, formatPrice } from '../utils/format';
import { isFinished } from '../utils/order-status';

const SECOND_MS = 1000;

const DeliveriesPage = () => {
  const rider = useAuthStore((state) => state.user);
  const { orders, error } = useOrderStore();
  const { restaurants } = useRestaurants();
  const [isOnline, setIsOnline] = useState(false);
  const locationError = useRiderLocation(rider.id, isOnline);
  const currentOrders = orders?.filter((order) => !isFinished(order)) ?? [];

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-5 pb-8">
      <header className="flex items-center justify-between py-4">
        <h1 className="text-xl font-semibold">Deliveries</h1>
        <Link to="/account" aria-label="Account" className="-mr-2.5 flex size-11 items-center justify-center">
          <Icon name="user" />
        </Link>
      </header>
      <main className="flex flex-col gap-7">
        <div>
          <Button variant={isOnline ? 'soft' : 'primary'} onClick={() => setIsOnline(!isOnline)} className="w-full">
            {isOnline ? 'Go offline' : 'Go online'}
          </Button>
          <p className="mt-2 text-sm text-muted">
            {isOnline ? 'Your location is shared, so customers can follow you.' : 'Go online to share your location and get orders.'}
          </p>
          <ErrorMessage error={locationError ?? error} />
        </div>
        <Offers riderId={rider.id} restaurants={restaurants} isWaiting={isOnline && !currentOrders.length} />
        {!orders && !error && <LoadingMessage>Loading your deliveries…</LoadingMessage>}
        {currentOrders.map((order) => (
          <CurrentDelivery key={order.id} order={order} restaurant={findRestaurant(restaurants, order)} />
        ))}
      </main>
    </div>
  );
};

function Offers({ riderId, restaurants, isWaiting }) {
  const { offers, error, removeOffer } = useOffers(riderId);

  return (
    <section aria-live="polite" className="empty:hidden">
      <ErrorMessage error={error} />
      {isWaiting && !offers.length && <p className="text-muted">Looking for orders near you. Offers appear here by themselves.</p>}
      {offers.length > 0 && <h2 className="text-xl font-semibold">New offer</h2>}
      <ul className="divide-y divide-line">
        {offers.map((offer) => (
          <Offer
            key={offer.offer_id}
            offer={offer}
            riderId={riderId}
            restaurant={findRestaurant(restaurants, offer.order)}
            onRemove={removeOffer}
          />
        ))}
      </ul>
    </section>
  );
}

function Offer({ offer: { offer_id: offerId, expires_at: expiresAt, order }, riderId, restaurant, onRemove }) {
  const saveOrder = useOrderStore((state) => state.saveOrder);
  const now = useCurrentTime(SECOND_MS);
  const secondsLeft = Math.max(0, Math.ceil((new Date(expiresAt) - now) / SECOND_MS));

  const { run: accept, isPending: isAccepting, error: acceptError } = useAction(async () => {
    saveOrder(await acceptOffer(riderId, offerId));
    onRemove(offerId);
  });
  const { run: decline, isPending: isDeclining, error: declineError } = useAction(async () => {
    await rejectOffer(riderId, offerId);
    onRemove(offerId);
  });
  const isPending = isAccepting || isDeclining;

  return (
    <li className="py-4">
      <div className="flex items-center gap-3">
        <DishImage name={order.items[0].name} className="w-12" />
        <div className="flex-1">
          <p className="font-semibold">{restaurant?.name}</p>
          <p className="text-sm text-muted">
            {restaurant && `${formatDistance(getDistanceKm(restaurant, order))} trip, `}order {formatPrice(order.total)}
          </p>
        </div>
        <span className="font-semibold tabular-nums">{secondsLeft} s left</span>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="small" onClick={accept} disabled={isPending} className="flex-1">Accept</Button>
        <Button size="small" variant="soft" onClick={decline} disabled={isPending} className="flex-1">Decline</Button>
      </div>
      <ErrorMessage error={acceptError ?? declineError} />
    </li>
  );
}

function CurrentDelivery({ order, restaurant }) {
  const isPickedUp = order.status === 'PICKED_UP';
  const restaurantName = restaurant?.name ?? 'the restaurant';

  return (
    <section>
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

function findRestaurant(restaurants, { restaurantId }) {
  return restaurants?.find(({ id }) => id === restaurantId);
}

function getArrivalText({ etaMinutes }) {
  return etaMinutes === null
    ? 'Go online so the customer can follow you.'
    : `About ${Math.max(1, etaMinutes)} min to the customer`;
}

export default DeliveriesPage;
