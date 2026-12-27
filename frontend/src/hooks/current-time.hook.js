import { useEffect, useState } from 'react';

const UPDATE_MS = 15_000;

const useCurrentTime = (updateMs = UPDATE_MS) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), updateMs);
    return () => clearInterval(timer);
  }, [updateMs]);

  return now;
};

export default useCurrentTime;
