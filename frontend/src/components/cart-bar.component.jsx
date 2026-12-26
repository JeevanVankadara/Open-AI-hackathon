import { Link } from 'react-router';
import useCartStore from '../stores/cart.store';
import { getButtonStyle } from '../utils/button-style';
import { getCartCount, getCartTotal } from '../utils/cart';
import { formatItemCount, formatPrice } from '../utils/format';

const CartBar = () => {
  const items = useCartStore((state) => state.items);

  return items.length > 0 && (
    <Link to="/cart" className={getButtonStyle()}>
      <span className="flex-1">View cart, {formatItemCount(getCartCount(items))}</span>
      <span>{formatPrice(getCartTotal(items))}</span>
    </Link>
  );
};

export default CartBar;
