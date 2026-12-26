import Button from './button.component';

const LoadingMessage = ({ children = 'Loading…' }) => (
  <p role="status" className="py-8 text-muted">{children}</p>
);

const ErrorMessage = ({ error, onRetry }) => error && (
  <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-chilli">
    <p>{error.message}</p>
    {onRetry && <Button variant="soft" size="small" onClick={onRetry}>Try again</Button>}
  </div>
);

export { ErrorMessage, LoadingMessage };
