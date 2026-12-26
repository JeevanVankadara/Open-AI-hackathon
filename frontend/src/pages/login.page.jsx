import { Link, useLocation } from 'react-router';
import AuthLayout from '../components/auth-layout.component';
import Button from '../components/button.component';
import { ErrorMessage } from '../components/message.component';
import TextField from '../components/text-field.component';
import useAction from '../hooks/action.hook';
import { logIn } from '../services/auth.service';
import useAuthStore from '../stores/auth.store';

const LoginPage = () => {
  const { state } = useLocation();
  const saveLogin = useAuthStore((store) => store.saveLogin);
  const { run, isPending, error } = useAction(async (details) => {
    saveLogin(await logIn(details));
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    run(Object.fromEntries(new FormData(event.currentTarget)));
  };

  return (
    <AuthLayout title="Welcome back" message="Log in to order, cook or deliver.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" maxLength={20} required />
        <ErrorMessage error={error} />
        <Button type="submit" disabled={isPending}>{isPending ? 'Logging in' : 'Log in'}</Button>
      </form>
      <p className="text-center text-muted">
        New here? <Link to="/signup" state={state} className="font-semibold text-ink">Create an account</Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
