import { Navigate, Outlet, useLocation } from 'react-router';
import useAuthStore from '../stores/auth.store';
import { getHomePath } from '../utils/role';

// Sends people to the pages made for their account role.
const RoleRoute = ({ role, allowsGuests = false }) => {
  const user = useAuthStore((state) => state.user);
  const { pathname } = useLocation();

  if (!user) {
    return allowsGuests ? <Outlet /> : <Navigate to="/login" state={{ from: pathname }} replace />;
  }

  return user.role === role ? <Outlet /> : <Navigate to={getHomePath(user.role)} replace />;
};

export default RoleRoute;
