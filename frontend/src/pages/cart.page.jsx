import { Link, useNavigate } from 'react-router';
import AppHeader from '../components/app-header.component';
import Button from '../components/button.component';
import DishImage from '../components/dish-image.component';
import Icon from '../components/icon.component';
import LeafPanel from '../components/leaf-panel.component';
import { ErrorMessage } from '../components/message.component';
import PageTitle from '../components/page-title.component';
import QuantityControl from '../components/quantity-control.component';
import useAction from '../hooks/action.hook';
import useRestaurants from '../hooks/restaurants.hook';
import { getMenuItems } from '../services/menu.service';
import { placeOrder } from '../services/order.service';
import useAuthStore from '../stores/auth.store';
import useCartStore from '../stores/cart.store';
import useLocationStore from '../stores/location.store';
import { getButtonStyle } from '../utils/button-style';
import { getCartTotal } from '../utils/cart';
import { getDistanceKm, getTravelMinutes } from '../utils/distance';
import { formatPrice } from '../utils/format';

const CartPage = () => {
  const { restaurant, items } = useCartStore();
  const menuPath = restaurant ? `/restaurants/${restaurant.id}` : '/';

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-5">
        <PageTitle backTo={menuPath}>Your cart</PageTitle>
        {items.length ? <CartDetails menuPath={menuPath} /> : <EmptyCart />}
      </main>
    </div>
  );
};

function EmptyCart() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 pb-20 text-center">
      <DishImage className="w-44" />
      <p className="text-muted">Your cart is empty.</p>
      <Link to="/" className={getButtonStyle()}>Find something to eat</Link>
    </div>
  );
}

function CartDetails({ menuPath }) {
  const { restaurant, items, setQuantity } = useCartStore();

  return (
    <>
      <p className="text-muted">From {restaurant.name}</p>
      <ul className="mt-2 divide-y divide-line border-b border-line">
        {items.map(({ id, name, pricePaise, quantity }) => (
          <li key={id} className="flex items-center gap-3 py-3">
            <DishImage name={name} className="w-16" />
            <div className="flex-1">
              <p className="font-semibold">{name}</p>
              <p className="text-muted">{formatPrice(pricePaise * quantity)}</p>
            </div>
            <QuantityControl name={name} quantity={quantity} onChange={(value) => setQuantity(id, value)} />
          </li>
        ))}
      </ul>
      <Link to={menuPath} className="flex min-h-13 items-center gap-2 self-start font-semibold text-leaf">
        <Icon name="plus" className="size-5" />
        Add more dishes
      </Link>
      <DeliveryPanel restaurantId={restaurant.id} />
      <p className="mt-auto flex justify-between pt-8 pb-4 text-xl font-semibold">
        <span>Total</span>
        <span>{formatPrice(getCartTotal(items))}</span>
      </p>
      <PlaceOrder />
    </>
  );
}

function DeliveryPanel({ restaurantId }) {
  const location = useLocationStore((state) => state.location);
  const { restaurants } = useRestaurants();
  const restaurant = restaurants?.find(({ id }) => id === restaurantId);

  return (
    <LeafPanel className="mt-5 rounded-2xl">
      <div className="flex items-start justify-between gap-4 p-5 text-white">
        <div>
          <h2 className="text-xl font-semibold">Deliver to</h2>
          <p className="mt-1">{location?.label ?? 'No address chosen'}</p>
          {location && restaurant && (
            <p className="mt-3 font-semibold">About {getTravelMinutes(getDistanceKm(restaurant, location))} min of riding</p>
          )}
        </div>
        <Link to="/location" state={{ from: '/cart' }} className={getButtonStyle('light', 'small')}>
          {location ? 'Change' : 'Choose'}
        </Link>
      </div>
    </LeafPanel>
  );
}

function PlaceOrder() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const location = useLocationStore((state) => state.location);
  const { restaurant, items, idempotencyKey, matchMenu, clearCart } = useCartStore();

  const { run: order, isPending, error } = useAction(async () => {
    try {
      const { id } = await placeOrder({
        restaurantId: restaurant.id,
        latitude: location.latitude,
        longitude: location.longitude,
        items: items.map(({ id: menuItemId, quantity }) => ({ menuItemId, quantity })),
        idempotencyKey,
      });
      await navigate(`/orders/${id}`, { replace: true });
      clearCart();
    } catch (orderError) {
      if (orderError.code === 'ITEMS_UNAVAILABLE') {
        matchMenu(restaurant.id, await getMenuItems(restaurant.id));
      }
      throw orderError;
    }
  });

  if (!user) {
    return <Link to="/login" state={{ from: '/cart' }} className={getButtonStyle()}>Log in to order</Link>;
  }

  if (!location) {
    return <Link to="/location" state={{ from: '/cart' }} className={getButtonStyle()}>Choose your address</Link>;
  }

  return (
    <div className="flex flex-col gap-3">
      <ErrorMessage error={error} />
      <Button onClick={order} disabled={isPending}>{isPending ? 'Placing order' : 'Place order'}</Button>
    </div>
  );
}

export default CartPage;
