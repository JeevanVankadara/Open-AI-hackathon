import { Link } from 'react-router';
import useAuthStore from '../stores/auth.store';
import useCartStore from '../stores/cart.store';
import { getButtonStyle } from '../utils/button-style';
import { getCartCount } from '../utils/cart';
import { formatItemCount } from '../utils/format';

// Phones only see the content passed as children, because the tab bar has the links.
const AppHeader = ({ children }) => {
  const user = useAuthStore((state) => state.user);
  const items = useCartStore((state) => state.items);

  return (
    <header
      className={`${children ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-x-8 gap-y-4 px-5 pt-4 md:px-10 md:pb-4`}
    >
      <Link to="/" className="hidden text-xl font-semibold md:block">Tomato Live</Link>
      {children}
      <nav aria-label="Main" className="ml-auto hidden items-center gap-6 md:flex">
        {user ? (
          <>
            <Link to="/orders" className="py-2.5">Orders</Link>
            <Link to="/account" className="py-2.5">Account</Link>
          </>
        ) : (
          <Link to="/login" className="py-2.5">Log in</Link>
        )}
        <Link to="/cart" className={getButtonStyle('primary', 'small')}>
          {items.length ? `Cart, ${formatItemCount(getCartCount(items))}` : 'Cart'}
        </Link>
      </nav>
    </header>
  );
};

export default AppHeader;
