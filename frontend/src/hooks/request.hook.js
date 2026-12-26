import { useCallback, useEffect, useState } from 'react';

// Loads data when the component appears. The data is undefined until it arrives.
const useRequest = (request) => {
  const [data, setData] = useState(undefined);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setData(await request());
      setError(null);
    } catch (requestError) {
      setError(requestError);
    }
  }, [request]);

  useEffect(() => {
    // The state only changes after the response arrives.
    // oxlint-disable-next-line react/set-state-in-effect
    load();
  }, [load]);

  return { data, error, load, setData };
};

export default useRequest;
