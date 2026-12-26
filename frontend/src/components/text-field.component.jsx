import { useId } from 'react';

const TextField = ({ label, error, className = '', ...props }) => {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <label htmlFor={id} className="font-semibold">{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="mt-2 block h-13 w-full rounded-xl border border-edge bg-white px-4 aria-invalid:border-chilli"
        {...props}
      />
      {error && <p id={errorId} className="mt-2 text-sm text-chilli">{error}</p>}
    </div>
  );
};

export default TextField;
