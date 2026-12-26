import { useEffect, useState } from 'react';

const UPDATE_MS = 15_000;

const useCurrentTime = () => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), UPDATE_MS);
    return () => clearInterval(timer);
  }, []);

  return now;
};

export default useCurrentTime;
