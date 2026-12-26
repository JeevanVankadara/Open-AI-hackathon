import { NavLink } from 'react-router';
import Icon from './icon.component';

const TABS = [
  { label: 'Home', path: '/', icon: 'home' },
  { label: 'Orders', path: '/orders', icon: 'order' },
  { label: 'Account', path: '/account', icon: 'user' },
];

const TabBar = () => (
  <nav aria-label="Main" className="sticky bottom-0 z-10 mt-auto flex border-t border-line bg-white px-4 pt-1 pb-3 md:hidden">
    {TABS.map(({ label, path, icon }) => (
      <NavLink
        key={path}
        to={path}
        end={path === '/'}
        className="flex flex-1 flex-col items-center gap-1 py-2 text-sm text-muted aria-[current=page]:font-semibold aria-[current=page]:text-leaf"
      >
        <Icon name={icon} />
        {label}
      </NavLink>
    ))}
  </nav>
);

export default TabBar;
