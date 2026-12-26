import { Navigate, Route, Routes } from 'react-router';
import OrderStreamRoute from './components/order-stream-route.component';
import RoleRoute from './components/role-route.component';
import AccountPage from './pages/account.page';
import CartPage from './pages/cart.page';
import DeliveriesPage from './pages/deliveries.page';
import HomePage from './pages/home.page';
import KitchenPage from './pages/kitchen.page';
import LocationPage from './pages/location.page';
import LoginPage from './pages/login.page';
import MenuPage from './pages/menu.page';
import OrdersPage from './pages/orders.page';
import SignupPage from './pages/signup.page';
import TrackingPage from './pages/tracking.page';

const App = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/account" element={<AccountPage />} />

    <Route element={<RoleRoute role="CUSTOMER" allowsGuests />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/restaurants/:id" element={<MenuPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/location" element={<LocationPage />} />
    </Route>

    <Route element={<RoleRoute role="CUSTOMER" />}>
      <Route element={<OrderStreamRoute />}>
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<TrackingPage />} />
      </Route>
    </Route>

    <Route element={<RoleRoute role="RESTAURANT" />}>
      <Route path="/kitchen" element={<KitchenPage />} />
    </Route>

    <Route element={<RoleRoute role="RIDER" />}>
      <Route element={<OrderStreamRoute />}>
        <Route path="/deliveries" element={<DeliveriesPage />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
