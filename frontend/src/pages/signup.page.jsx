import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import AuthLayout from '../components/auth-layout.component';
import Button from '../components/button.component';
import { ErrorMessage } from '../components/message.component';
import TextField from '../components/text-field.component';
import useAction from '../hooks/action.hook';
import { signUp } from '../services/auth.service';
import useAuthStore from '../stores/auth.store';

const ROLES = [
  { role: 'CUSTOMER', label: 'Order' },
  { role: 'RESTAURANT', label: 'Cook' },
  { role: 'RIDER', label: 'Deliver' },
];

const SignupPage = () => {
  const { state } = useLocation();
  const saveLogin = useAuthStore((store) => store.saveLogin);
  const [role, setRole] = useState('CUSTOMER');
  const { run: createAccount, isPending, error } = useAction(async (details) => {
    saveLogin(await signUp({ ...details, role }));
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    createAccount(Object.fromEntries(new FormData(event.currentTarget)));
  };

  const getFieldError = (field) => (error?.field === field ? error.message : undefined);

  return (
    <AuthLayout title="Join Tomato Live" message="Choose what you want to do here.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <RolePicker role={role} onChange={setRole} />
        <TextField label="Name" name="name" autoComplete="name" maxLength={100} required error={getFieldError('name')} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required error={getFieldError('email')} />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={20}
          required
          error={getFieldError('password')}
        />
        {!error?.field && <ErrorMessage error={error} />}
        <Button type="submit" disabled={isPending}>{isPending ? 'Creating account' : 'Create account'}</Button>
      </form>
      <p className="text-center text-muted">
        Have an account? <Link to="/login" state={state} className="font-semibold text-ink">Log in</Link>
      </p>
    </AuthLayout>
  );
};

function RolePicker({ role: selectedRole, onChange }) {
  return (
    <fieldset className="flex gap-2">
      <legend className="sr-only">Account type</legend>
      {ROLES.map(({ role, label }) => (
        <label
          key={role}
          className="flex min-h-13 flex-1 cursor-pointer items-center justify-center rounded-xl border border-edge font-semibold has-checked:border-2 has-checked:border-leaf has-checked:bg-sprout has-focus-visible:outline-3 has-focus-visible:outline-ink"
        >
          <input
            type="radio"
            name="role"
            value={role}
            checked={role === selectedRole}
            onChange={() => onChange(role)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

export default SignupPage;
