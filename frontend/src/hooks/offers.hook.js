import { useEffect, useState } from 'react';
import { getOffers } from '../services/rider.service';

const REFRESH_MS = 3000;

// Looks for new offers every few seconds, because each offer is open for only 30 seconds.
const useOffers = (riderId) => {
  const [offers, setOffers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true;

    const refresh = async () => {
      try {
        const newOffers = await getOffers(riderId);
        if (isCurrent) {
          setOffers(newOffers);
          setError(null);
        }
      } catch (refreshError) {
        if (isCurrent) {
          setError(refreshError);
        }
      }
    };

    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [riderId]);

  const removeOffer = (id) => setOffers((currentOffers) => currentOffers.filter((offer) => offer.offer_id !== id));

  return { offers, error, removeOffer };
};

export default useOffers;
