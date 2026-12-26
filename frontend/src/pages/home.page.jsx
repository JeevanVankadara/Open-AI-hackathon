import { useState } from 'react';
import { Link } from 'react-router';
import AppHeader from '../components/app-header.component';
import CartBar from '../components/cart-bar.component';
import DishFilter from '../components/dish-filter.component';
import DishImage from '../components/dish-image.component';
import Icon from '../components/icon.component';
import LeafPanel from '../components/leaf-panel.component';
import { ErrorMessage, LoadingMessage } from '../components/message.component';
import RestaurantCard from '../components/restaurant-card.component';
import SearchField from '../components/search-field.component';
import TabBar from '../components/tab-bar.component';
import useRestaurants from '../hooks/restaurants.hook';
import useLocationStore from '../stores/location.store';
import { getDishLabels, hasDishLabel } from '../utils/dish';
import { getDistanceKm } from '../utils/distance';

const HomePage = () => {
  const { restaurants, error, loadRestaurants } = useRestaurants();
  const location = useLocationStore((state) => state.location);
  const [search, setSearch] = useState('');
  const [dishLabel, setDishLabel] = useState(null);

  const dishes = getDishLabels((restaurants ?? []).flatMap((restaurant) => restaurant.dishes));
  const matches = sortByDistance(restaurants ?? [], location)
    .filter((restaurant) => matchesSearch(restaurant, search))
    .filter((restaurant) => !dishLabel || hasDishLabel(restaurant.dishes, dishLabel));

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader>
        <Link to="/location" className="flex min-h-11 w-full items-center gap-2 md:hidden">
          <Icon name="pin" className="size-6 text-leaf" />
          <span>
            <span className="block text-sm text-muted">Deliver to</span>
            <span className="block font-semibold">{location?.label ?? 'Choose your address'}</span>
          </span>
        </Link>
        <SearchField value={search} onChange={setSearch} className="w-full md:h-12 md:w-auto md:max-w-120 md:flex-1" />
      </AppHeader>
      <Hero location={location} />
      {dishes.length > 0 && <DishFilter dishes={dishes} selected={dishLabel} onSelect={setDishLabel} />}
      <main className="px-5 pt-5 pb-8 md:px-10">
        <h2 className="text-xl font-semibold">{location ? 'Near you' : 'Restaurants'}</h2>
        <ErrorMessage error={error} onRetry={loadRestaurants} />
        {!restaurants && !error && <LoadingMessage>Finding restaurants…</LoadingMessage>}
        {restaurants && !matches.length && (
          <p className="py-8 text-muted">
            {restaurants.length ? 'Nothing matches. Try another dish or restaurant.' : 'No restaurants have joined yet.'}
          </p>
        )}
        <ul className="mt-5 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((restaurant) => <li key={restaurant.id}><RestaurantCard restaurant={restaurant} /></li>)}
        </ul>
      </main>
      <div className="sticky bottom-20 z-10 mt-auto px-5 pb-3 md:hidden"><CartBar /></div>
      <TabBar />
    </div>
  );
};

function Hero({ location }) {
  return (
    <LeafPanel vein="low" className="hidden h-62 shrink-0 md:block">
      <div className="absolute -top-11 -right-5 flex gap-4">
        <DishImage name="Masala dosa" className="w-84" />
        <DishImage name="Biryani" className="hidden w-84 lg:block" />
      </div>
      <div className="relative max-w-96 px-10 py-11 text-white">
        <h1 className="text-5xl/14 font-semibold tracking-tight text-balance">What are you hungry for?</h1>
        <Link to="/location" className="mt-3 inline-block text-lg underline decoration-vein underline-offset-4">
          {location ? `Delivering to ${location.label}` : 'Choose your delivery address'}
        </Link>
      </div>
    </LeafPanel>
  );
}

function sortByDistance(restaurants, location) {
  const withDistance = restaurants.map((restaurant) => ({
    ...restaurant,
    distanceKm: location && getDistanceKm(restaurant, location),
  }));
  return location ? withDistance.sort((first, second) => first.distanceKm - second.distanceKm) : withDistance;
}

function matchesSearch({ name, dishes }, search) {
  const text = search.trim().toLowerCase();
  return [name, ...dishes].some((value) => value.toLowerCase().includes(text));
}

export default HomePage;
