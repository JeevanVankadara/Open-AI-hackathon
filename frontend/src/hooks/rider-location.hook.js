import { useEffect, useState } from 'react';
import { sendRiderLocation } from '../services/order.service';

const SEND_MS = 5000;

// Sends the rider's position every few seconds while sharing is on.
const useRiderLocation = (orderId, isSharing) => {
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId || !isSharing) {
      return undefined;
    }

    let location = null;

    const send = async () => {
      try {
        await sendRiderLocation(orderId, location);
        setError(null);
      } catch (sendError) {
        setError(sendError);
      }
    };

    const saveLocation = ({ coords: { latitude, longitude } }) => {
      const isFirstLocation = !location;
      location = { latitude, longitude };
      if (isFirstLocation) {
        send();
      }
    };

    const watchId = navigator.geolocation.watchPosition(
      saveLocation,
      () => setError(new Error('Allow location access in your browser to share where you are.')),
      { enableHighAccuracy: true },
    );
    const timer = setInterval(() => location && send(), SEND_MS);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      clearInterval(timer);
      setError(null);
    };
  }, [orderId, isSharing]);

  return error;
};

export default useRiderLocation;
