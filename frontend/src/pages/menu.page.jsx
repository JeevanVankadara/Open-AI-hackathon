import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import AppHeader from '../components/app-header.component';
import CartBar from '../components/cart-bar.component';
import DishImage from '../components/dish-image.component';
import DishPanel from '../components/dish-panel.component';
import Icon from '../components/icon.component';
import LeafPanel from '../components/leaf-panel.component';
import { ErrorMessage, LoadingMessage } from '../components/message.component';
import QuantityControl from '../components/quantity-control.component';
import useMenu from '../hooks/menu.hook';
import useRestaurants from '../hooks/restaurants.hook';
import useCartStore from '../stores/cart.store';
import useLocationStore from '../stores/location.store';
import { getDistanceKm, getTravelMinutes } from '../utils/distance';
import { formatDistance, formatPrice } from '../utils/format';

const MenuPage = () => {
  const { id } = useParams();
  const { restaurants } = useRestaurants();
  const { menuItems, error, loadMenu } = useMenu(id);
  const location = useLocationStore((state) => state.location);
  const matchMenu = useCartStore((state) => state.matchMenu);
  const restaurant = restaurants?.find((item) => item.id === id);

  useEffect(() => {
    if (menuItems) {
      matchMenu(id, menuItems);
    }
  }, [id, menuItems, matchMenu]);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <LeafPanel vein="middle" className="h-37 shrink-0 md:h-46">
        <DishImage name={restaurant?.dishes[0]} className="absolute -top-5 -right-6 w-52 md:right-10 md:w-64" />
        <Link
          to="/"
          aria-label="Back to restaurants"
          className="absolute top-4 left-4 flex size-11 items-center justify-center rounded-xl bg-white md:left-10"
        >
          <Icon name="back" />
        </Link>
      </LeafPanel>
      <main className="flex-1 px-5 py-4 md:px-10 md:py-6">
        <h1 className="text-3xl/9 font-semibold tracking-tight">{restaurant?.name ?? 'Menu'}</h1>
        {restaurant && location && <p className="mt-1 text-muted">{getTripSummary(restaurant, location)}</p>}
        <ErrorMessage error={error} onRetry={loadMenu} />
        {!menuItems && !error && <LoadingMessage>Loading the menu…</LoadingMessage>}
        {menuItems?.length === 0 && <p className="py-8 text-muted">This restaurant has not added any dishes yet.</p>}
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-3 md:gap-x-6 md:gap-y-6 lg:grid-cols-4">
          {restaurant && menuItems?.map((menuItem) => (
            <MenuCard key={menuItem.id} menuItem={menuItem} restaurant={restaurant} />
          ))}
        </ul>
      </main>
      <div className="sticky bottom-0 z-10 bg-white px-5 empty:hidden md:px-10"><div className="py-3 empty:hidden"><CartBar /></div></div>
    </div>
  );
};

function MenuCard({ menuItem, restaurant }) {
  const { id, name, pricePaise, isAvailable } = menuItem;
  const { restaurant: cartRestaurant, items, addItem, setQuantity } = useCartStore();
  const quantity = items.find((item) => item.id === id)?.quantity;

  const handleAdd = () => {
    const isOtherRestaurant = cartRestaurant && cartRestaurant.id !== restaurant.id;
    if (!isOtherRestaurant || window.confirm(`Your cart has food from ${cartRestaurant.name}. Start a new cart?`)) {
      addItem(restaurant, menuItem);
    }
  };

  return (
    <li>
      <DishPanel
        name={name}
        className={`h-28 md:h-40 ${isAvailable ? '' : 'opacity-55 grayscale'}`}
        imageClassName="w-34 md:w-48"
      />
      <h2 className="mt-2 font-semibold">{name}</h2>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <span className={isAvailable ? '' : 'text-muted'}>{isAvailable ? formatPrice(pricePaise) : 'Sold out'}</span>
        {isAvailable && quantity && (
          <QuantityControl name={name} quantity={quantity} onChange={(value) => setQuantity(id, value)} />
        )}
        {isAvailable && !quantity && (
          <button
            type="button"
            aria-label={`Add ${name}`}
            onClick={handleAdd}
            className="flex size-11 items-center justify-center rounded-xl bg-sprout text-leaf hover:bg-line"
          >
            <Icon name="plus" />
          </button>
        )}
      </div>
    </li>
  );
}

function getTripSummary(restaurant, location) {
  const distanceKm = getDistanceKm(restaurant, location);
  return `${getTravelMinutes(distanceKm)} min, ${formatDistance(distanceKm)} away`;
}

export default MenuPage;
