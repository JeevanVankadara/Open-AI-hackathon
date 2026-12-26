const ICON_PATHS = {
  back: 'M15 5l-7 7 7 7',
  bike: 'M6 14a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M18 14a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M6 17h7l4-6-2-5h-3M13 17c0-4-3-6-7-5',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  minus: 'M5 12h14',
  order: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  pin: 'M12 21c-5-6-7-8-7-11a7 7 0 0 1 14 0c0 3-2 5-7 11M12 8v4',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l5 5',
  user: 'M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M4 21c1-5 4-6 8-6s7 1 8 6',
};

const Icon = ({ name, className = 'size-6' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`shrink-0 ${className}`}
  >
    <path d={ICON_PATHS[name]} />
  </svg>
);

export default Icon;
