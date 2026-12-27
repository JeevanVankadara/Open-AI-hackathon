const ID_PARAMETER = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } };
const OFFER_PARAMETER = { ...ID_PARAMETER, name: 'offerId' };
const ITEM_PARAMETER = { ...ID_PARAMETER, name: 'itemId' };

const TEXT = { type: 'string' };
const UUID = { type: 'string', format: 'uuid' };
const NUMBER = { type: 'number' };
const INTEGER = { type: 'integer' };
const BOOLEAN = { type: 'boolean' };
const DATE = { type: 'string', format: 'date-time' };
const PLACE = { latitude: { type: 'number', example: 17.4239 }, longitude: { type: 'number', example: 78.4483 } };

const ERRORS = {
  400: 'Invalid input',
  401: 'Missing or wrong token or signature',
  403: 'Not allowed for this account',
  404: 'Not found',
  409: 'Conflict with the current state',
  429: 'Too many requests',
};

const schemas = {
  Error: object({ error: object({ code: TEXT, message: TEXT, field: TEXT }, ['code', 'message']) }),
  Place: object(PLACE),
  Login: object({
    user: object({ id: UUID, name: TEXT, email: TEXT, role: TEXT }),
    token: { type: 'string', description: 'Send it as "Authorization: Bearer <token>". It lasts one hour.' },
  }),
  Restaurant: object({ id: UUID, name: TEXT, ...PLACE }),
  MenuItem: object({ id: UUID, restaurantId: UUID, name: TEXT, pricePaise: INTEGER, isAvailable: BOOLEAN }),
  Order: object({
    id: UUID,
    customerId: UUID,
    restaurantId: UUID,
    riderId: { ...UUID, nullable: true },
    status: { type: 'string', enum: ['PLACED', 'ACCEPTED', 'READY', 'PICKED_UP', 'DELIVERED', 'CANCELLED'] },
    isPaid: BOOLEAN,
    total: { type: 'number', description: 'Order total in paise. The payment amount must match it.', example: 18000 },
    ...PLACE,
    riderLocation: { ...ref('Place'), nullable: true },
    etaMinutes: { type: 'integer', nullable: true },
    createdAt: DATE,
    items: list(object({ menuItemId: UUID, name: TEXT, pricePaise: INTEGER, quantity: INTEGER })),
  }),
  Rider: object({
    id: UUID,
    capacity: INTEGER,
    openOrders: { type: 'integer', description: 'Current orders and open offers together' },
    isOnline: { type: 'boolean', description: 'False after 60 seconds without a location' },
    lastSeenAt: { ...DATE, nullable: true },
    location: { ...ref('Place'), nullable: true },
  }),
};

const paths = {
  '/api/auth/signup': {
    post: endpoint('Auth', 'Create an account', {
      isPublic: true,
      body: object({
        name: TEXT,
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 8, maxLength: 20 },
        role: { type: 'string', enum: ['CUSTOMER', 'RESTAURANT', 'RIDER'], default: 'CUSTOMER' },
      }, ['name', 'email', 'password']),
      responses: { 201: ref('Login') },
      errors: [400, 409, 429],
    }),
  },
  '/api/auth/login': {
    post: endpoint('Auth', 'Log in', {
      isPublic: true,
      body: object({ email: TEXT, password: TEXT }, ['email', 'password']),
      responses: { 200: ref('Login') },
      errors: [400, 401, 429],
    }),
  },
  '/api/restaurants': {
    get: endpoint('Restaurants', 'List restaurants', {
      isPublic: true,
      responses: { 200: object({ restaurants: list({ allOf: [ref('Restaurant'), object({ dishes: list(TEXT) })] }) }) },
    }),
    post: endpoint('Restaurants', 'Create your restaurant (restaurant)', {
      body: object({ name: TEXT, ...PLACE }, ['name', 'latitude', 'longitude']),
      responses: { 201: object({ restaurant: ref('Restaurant') }) },
      errors: [400, 401, 403, 409],
    }),
  },
  '/api/restaurants/mine': {
    get: endpoint('Restaurants', 'Get your own restaurant (restaurant)', {
      responses: { 200: object({ restaurant: ref('Restaurant') }) },
      errors: [401, 403, 404],
    }),
  },
  '/api/restaurants/{id}': {
    get: endpoint('Restaurants', 'Get a restaurant', {
      isPublic: true,
      parameters: [ID_PARAMETER],
      responses: { 200: object({ restaurant: ref('Restaurant') }) },
      errors: [400, 404],
    }),
  },
  '/api/restaurants/{id}/menu': {
    get: endpoint('Restaurants', 'Get a menu', {
      isPublic: true,
      parameters: [ID_PARAMETER],
      responses: { 200: object({ menuItems: list(ref('MenuItem')) }) },
      errors: [400, 404],
    }),
    post: endpoint('Restaurants', 'Add a dish (restaurant)', {
      parameters: [ID_PARAMETER],
      body: object({ name: TEXT, pricePaise: INTEGER }, ['name', 'pricePaise']),
      responses: { 201: object({ menuItem: ref('MenuItem') }) },
      errors: [400, 401, 403],
    }),
  },
  '/api/restaurants/{id}/menu/{itemId}': {
    patch: endpoint('Restaurants', 'Change the price or availability of a dish (restaurant)', {
      parameters: [ID_PARAMETER, ITEM_PARAMETER],
      body: object({ pricePaise: INTEGER, isAvailable: BOOLEAN }),
      responses: { 200: object({ menuItem: ref('MenuItem') }) },
      errors: [400, 401, 403, 404],
    }),
  },
  '/api/orders': {
    get: endpoint('Orders', 'List your orders', {
      responses: { 200: object({ orders: list(ref('Order')) }) },
      errors: [401],
    }),
    post: endpoint('Orders', 'Place an order (customer)', {
      description: 'Sending the same Idempotency-Key again returns the first order with status 200. '
        + 'Snake case names such as restaurant_id, and lat and lng, are accepted too.',
      parameters: [{ name: 'Idempotency-Key', in: 'header', required: true, schema: { type: 'string', maxLength: 100 } }],
      body: object({
        restaurantId: UUID,
        ...PLACE,
        items: list(object({ menuItemId: UUID, quantity: { type: 'integer', minimum: 1, maximum: 20 } })),
      }, ['restaurantId', 'latitude', 'longitude', 'items']),
      responses: { 200: ref('Order'), 201: ref('Order') },
      errors: [400, 401, 403, 409, 429],
    }),
  },
  '/api/orders/stream': {
    get: endpoint('Tracking', 'Follow all your orders live (SSE)', {
      description: 'Sends one "orders" event with all orders, then an "order" event for each change.',
      responses: { 200: { stream: 'Server-sent events' } },
      errors: [401, 404],
    }),
  },
  '/api/orders/{id}': {
    get: endpoint('Orders', 'Get an order', {
      parameters: [ID_PARAMETER],
      responses: { 200: ref('Order') },
      errors: [400, 401, 404],
    }),
  },
  '/api/orders/{id}/track': {
    get: endpoint('Tracking', 'Follow one order live (SSE)', {
      description: 'Sends the order at once, then again after each status, payment or rider location change.',
      parameters: [ID_PARAMETER],
      responses: { 200: { stream: 'Server-sent events. The data of each one is an Order.' } },
      errors: [400, 401, 404],
    }),
  },
  '/api/orders/{id}/status': {
    post: endpoint('Orders', 'Change the order status', {
      description: 'PLACED → ACCEPTED → READY by the restaurant, READY → PICKED_UP → DELIVERED by the rider. '
        + 'The customer, restaurant or an admin can cancel a PLACED order. ACCEPTED needs a payment first.',
      parameters: [ID_PARAMETER],
      body: object({
        status: { type: 'string', enum: ['ACCEPTED', 'READY', 'PICKED_UP', 'DELIVERED', 'CANCELLED'] },
      }, ['status']),
      responses: { 200: ref('Order') },
      errors: [400, 401, 403, 404, 409],
    }),
  },
  '/api/orders/{id}/pay': {
    post: endpoint('Payments', 'Pay with the mock provider (customer)', {
      description: 'The mock provider signs a payment event and sends it to the webhook.',
      parameters: [ID_PARAMETER],
      responses: { 200: ref('Order') },
      errors: [400, 401, 403, 404, 409],
    }),
  },
  '/api/payments/webhook': {
    post: endpoint('Payments', 'Receive a payment event from the provider', {
      isPublic: true,
      description: 'X-Signature is "t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>". '
        + 'Signatures older than 5 minutes are refused. An event ID is processed only once.',
      parameters: [{ name: 'X-Signature', in: 'header', required: true, schema: TEXT }],
      body: object({
        id: TEXT,
        type: { type: 'string', example: 'payment.succeeded' },
        data: object({ order_id: UUID, amount: NUMBER }),
      }, ['id', 'type', 'data']),
      responses: { 200: object({ received: BOOLEAN, duplicate: BOOLEAN }) },
      errors: [400, 401, 404, 409],
    }),
  },
  '/api/riders': {
    get: endpoint('Riders', 'List riders (admin)', {
      responses: { 200: object({ riders: list(ref('Rider')) }) },
      errors: [401, 403],
    }),
  },
  '/api/riders/{id}': {
    get: endpoint('Riders', 'Get your rider account (rider)', {
      parameters: [ID_PARAMETER],
      responses: { 200: ref('Rider') },
      errors: [400, 401, 403],
    }),
  },
  '/api/riders/{id}/location': {
    post: endpoint('Riders', 'Send your location, about every 5 seconds (rider)', {
      description: 'lat and lng are accepted too.',
      parameters: [ID_PARAMETER],
      body: object(PLACE, ['latitude', 'longitude']),
      responses: { 204: null },
      errors: [400, 401, 403],
    }),
  },
  '/api/riders/{id}/offers': {
    get: endpoint('Riders', 'List your open offers (rider)', {
      parameters: [ID_PARAMETER],
      responses: { 200: object({ offers: list(object({ offer_id: UUID, order_id: UUID, expires_at: DATE, order: ref('Order') })) }) },
      errors: [400, 401, 403],
    }),
  },
  '/api/riders/{id}/offers/{offerId}/accept': {
    post: endpoint('Riders', 'Accept an offer within 30 seconds (rider)', {
      parameters: [ID_PARAMETER, OFFER_PARAMETER],
      responses: { 200: ref('Order') },
      errors: [400, 401, 403, 404, 409],
    }),
  },
  '/api/riders/{id}/offers/{offerId}/reject': {
    post: endpoint('Riders', 'Decline an offer (rider)', {
      parameters: [ID_PARAMETER, OFFER_PARAMETER],
      responses: { 204: null },
      errors: [400, 401, 403, 404, 409],
    }),
  },
  '/api/eval/actors': {
    post: endpoint('Evaluation', 'Create test accounts', {
      isPublic: true,
      description: 'Works only when EVAL_MODE is true. Each restaurant gets a small menu, and the riders start online.',
      body: object({
        riders: INTEGER,
        restaurants: INTEGER,
        customers: INTEGER,
        near: object({ lat: NUMBER, lng: NUMBER }),
        rider_capacity: { type: 'integer', default: 2 },
      }, ['near']),
      responses: {
        201: object({
          riders: list(object({ id: UUID, token: TEXT, capacity: INTEGER })),
          restaurants: list(object({ id: UUID, token: TEXT })),
          customers: list(object({ id: UUID, token: TEXT })),
        }),
      },
      errors: [400],
    }),
  },
};

function object(properties, required) {
  return { type: 'object', properties, ...(required && { required }) };
}

function list(items) {
  return { type: 'array', items };
}

function ref(name) {
  return { $ref: `#/components/schemas/${name}` };
}

function endpoint(tag, summary, { isPublic = false, description, parameters, body, responses, errors = [] }) {
  return {
    tags: [tag],
    summary,
    ...(description && { description }),
    ...(parameters && { parameters }),
    ...(body && { requestBody: { required: true, content: { 'application/json': { schema: body } } } }),
    ...(isPublic && { security: [] }),
    responses: Object.fromEntries([
      ...Object.entries(responses).map(([status, schema]) => [status, successResponse(schema)]),
      ...errors.map((status) => [status, {
        description: ERRORS[status], content: { 'application/json': { schema: ref('Error') } },
      }]),
    ]),
  };
}

function successResponse(schema) {
  if (!schema) {
    return { description: 'Done' };
  }

  return schema.stream
    ? { description: schema.stream, content: { 'text/event-stream': { schema: TEXT } } }
    : { description: 'Success', content: { 'application/json': { schema } } };
}

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Tomato Live API',
    version: '1.0.0',
    description: 'Food delivery with automatic rider dispatch and live tracking. All prices are in paise.',
  },
  components: { schemas, securitySchemes: { token: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  security: [{ token: [] }],
  paths,
};
