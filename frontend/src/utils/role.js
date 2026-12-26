const HOME_PATHS = { CUSTOMER: '/', RESTAURANT: '/kitchen', RIDER: '/deliveries' };

const getHomePath = (role) => HOME_PATHS[role] ?? '/account';

export { getHomePath };
