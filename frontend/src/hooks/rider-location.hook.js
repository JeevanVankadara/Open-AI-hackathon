import { useEffect, useState } from 'react';
import { sendLocation } from '../services/rider.service';

const SEND_MS = 5000;

// Sends the rider's position every few seconds while they are online.
const useRiderLocation = (riderId, isSharing) => {
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isSharing) {
      return undefined;
    }

    let location = null;

    const send = async () => {
      try {
        await sendLocation(riderId, location);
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
      () => setError(new Error('Allow location access in your browser to get orders.')),
      { enableHighAccuracy: true },
    );
    const timer = setInterval(() => location && send(), SEND_MS);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      clearInterval(timer);
      setError(null);
    };
  }, [riderId, isSharing]);

  return error;
};

export default useRiderLocation;
