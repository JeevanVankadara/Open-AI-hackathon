import { useState } from 'react';

// Runs a request from a button or form, and tracks whether it is pending or failed.
const useAction = (action) => {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState(null);

  const run = async (...values) => {
    setIsPending(true);
    setError(null);
    try {
      await action(...values);
    } catch (actionError) {
      setError(actionError);
    } finally {
      setIsPending(false);
    }
  };

  return { run, isPending, error };
};

export default useAction;
