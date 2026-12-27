import { getDistanceKm, getTravelMinutes } from '../utils/distance';
import { formatMinutesAgo, formatOrderCode } from '../utils/format';
import DishImage from './dish-image.component';
import Icon from './icon.component';
import StatusButton from './status-button.component';

const KitchenOrder = ({ order, restaurant, now }) => {
  const { id, status, isPaid, items, createdAt } = order;

  return (
    <article className="rounded-2xl bg-white p-4">
      <h3 className="flex justify-between gap-4 font-semibold">
        Order {formatOrderCode(id)}
        <span className="text-sm/6 font-normal text-muted">{formatMinutesAgo(createdAt, now)}</span>
      </h3>
      <ul className="mt-2 mb-3">
        {items.map(({ menuItemId, name, quantity }) => (
          <li key={menuItemId} className="flex items-center gap-3 py-1">
            <DishImage name={name} className="w-10" />
            <span><span className="font-semibold">{quantity}</span> {name}</span>
          </li>
        ))}
      </ul>
      {status === 'PLACED' && (
        <div className="flex flex-col gap-1">
          {isPaid
            ? <StatusButton orderId={id} status="ACCEPTED" size="small">Accept</StatusButton>
            : <p className="py-2 font-semibold">Waiting for payment</p>}
          <StatusButton
            orderId={id}
            status="CANCELLED"
            question="Decline this order? The customer will see it as cancelled."
            variant="danger"
            size="small"
          >
            Decline
          </StatusButton>
        </div>
      )}
      {status === 'ACCEPTED' && (
        <StatusButton orderId={id} status="READY" variant="soft" size="small">Mark as ready</StatusButton>
      )}
      {status === 'READY' && (
        <p className="flex items-center gap-2 font-semibold"><Icon name="bike" />{getRiderMessage(order, restaurant)}</p>
      )}
    </article>
  );
};

function getRiderMessage({ riderId, riderLocation }, restaurant) {
  if (!riderId) {
    return 'Finding a rider';
  }

  return riderLocation
    ? `Rider is ${getTravelMinutes(getDistanceKm(riderLocation, restaurant))} min away`
    : 'Rider is on the way';
}

export default KitchenOrder;
