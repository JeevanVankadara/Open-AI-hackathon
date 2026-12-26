import { Link } from 'react-router';
import { getTravelMinutes } from '../utils/distance';
import { formatDistance } from '../utils/format';
import DishPanel from './dish-panel.component';

const MAX_DISHES = 3;

const RestaurantCard = ({ restaurant: { id, name, dishes, distanceKm } }) => {
  const hasDistance = distanceKm !== null;

  return (
    <Link to={`/restaurants/${id}`} className="block rounded-2xl">
      <DishPanel name={dishes[0]} className="h-38 md:h-46" imageClassName="w-52 md:w-58" />
      <h3 className="mt-3 flex items-baseline justify-between gap-4 text-lg font-semibold">
        <span>{name}</span>
        {hasDistance && <span className="shrink-0 text-base">{getTravelMinutes(distanceKm)} min</span>}
      </h3>
      <p className="flex justify-between gap-4 text-sm text-muted">
        <span>{dishes.slice(0, MAX_DISHES).join(', ') || 'No dishes yet'}</span>
        {hasDistance && <span className="shrink-0">{formatDistance(distanceKm)}</span>}
      </p>
    </Link>
  );
};

export default RestaurantCard;
