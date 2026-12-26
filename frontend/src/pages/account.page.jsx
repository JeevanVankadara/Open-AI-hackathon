import { Navigate } from 'react-router';
import AppHeader from '../components/app-header.component';
import Button from '../components/button.component';
import PageTitle from '../components/page-title.component';
import TabBar from '../components/tab-bar.component';
import useAuthStore from '../stores/auth.store';
import useCartStore from '../stores/cart.store';
import useLocationStore from '../stores/location.store';
import { getHomePath } from '../utils/role';

const ROLE_NAMES = { CUSTOMER: 'Customer', RESTAURANT: 'Restaurant', RIDER: 'Rider', ADMIN: 'Admin' };

const AccountPage = () => {
  const { user, logOut } = useAuthStore();
  const clearCart = useCartStore((state) => state.clearCart);
  const clearLocation = useLocationStore((state) => state.clearLocation);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const isCustomer = user.role === 'CUSTOMER';

  // The next person on this device should not see this person's cart or address.
  const handleLogOut = () => {
    clearCart();
    clearLocation();
    logOut();
  };

  return (
    <div className="flex min-h-dvh flex-col">
      {isCustomer && <AppHeader />}
      <main className="mx-auto w-full max-w-xl px-5 pb-8">
        <PageTitle backTo={isCustomer ? undefined : getHomePath(user.role)}>Your account</PageTitle>
        <dl className="divide-y divide-line border-y border-line">
          <Detail label="Name">{user.name}</Detail>
          <Detail label="Email">{user.email}</Detail>
          <Detail label="Account type">{ROLE_NAMES[user.role]}</Detail>
        </dl>
        <Button variant="soft" onClick={handleLogOut} className="mt-8 w-full">Log out</Button>
      </main>
      {isCustomer && <TabBar />}
    </div>
  );
};

function Detail({ label, children }) {
  return (
    <div className="py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  );
}

export default AccountPage;
