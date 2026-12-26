import { Navigate, useLocation } from 'react-router';
import useAuthStore from '../stores/auth.store';
import { getHomePath } from '../utils/role';
import DishImage from './dish-image.component';
import LeafPanel from './leaf-panel.component';

const AuthLayout = ({ title, message, children }) => {
  const user = useAuthStore((state) => state.user);
  const { state } = useLocation();

  if (user) {
    return <Navigate to={state?.from ?? getHomePath(user.role)} replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <LeafPanel vein="middle" className="h-68 shrink-0 md:h-auto md:w-1/2">
        <DishImage
          name="Thali"
          className="absolute top-1/2 left-1/2 w-60 -translate-x-1/2 -translate-y-1/2 md:w-4/5 md:max-w-120"
        />
      </LeafPanel>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-6 py-7 md:justify-center">
        <div>
          <h1 className="text-3xl/10 font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{message}</p>
        </div>
        {children}
      </main>
    </div>
  );
};

export default AuthLayout;
