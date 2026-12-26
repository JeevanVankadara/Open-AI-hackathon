const PAISE_PER_RUPEE = 100;
const MAX_PRICE_PAISE = 1_000_000;
const MS_PER_MINUTE = 60_000;

const rupeeFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger',
});

const kilometreFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const formatPrice = (paise) => rupeeFormat.format(paise / PAISE_PER_RUPEE);

const formatDistance = (distanceKm) => `${kilometreFormat.format(distanceKm)} km`;

const formatDate = (date) => dateFormat.format(new Date(date));

const formatMinutesAgo = (date, now) => {
  const minutes = Math.max(0, Math.floor((now - new Date(date)) / MS_PER_MINUTE));
  return minutes ? `${minutes} min ago` : 'Just now';
};

const formatItems = (items) => items.map(({ name, quantity }) => `${quantity} ${name}`).join(', ');

const formatItemCount = (count) => `${count} ${count === 1 ? 'item' : 'items'}`;

const formatOrderCode = (id) => id.slice(0, 4).toUpperCase();

const parsePrice = (rupees) => {
  const paise = Math.round(Number(rupees) * PAISE_PER_RUPEE);
  if (!(paise >= 1 && paise <= MAX_PRICE_PAISE)) {
    throw new Error(`Enter a price up to ${formatPrice(MAX_PRICE_PAISE)}, such as 120 or 99.50.`);
  }
  return paise;
};

export {
  formatDate,
  formatDistance,
  formatItemCount,
  formatItems,
  formatMinutesAgo,
  formatOrderCode,
  formatPrice,
  parsePrice,
};
