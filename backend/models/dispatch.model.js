const { getDB } = require('../config/db');
const { OFFLINE_SECONDS } = require('./rider.model');

const OFFER_SECONDS = 30;
const RETRY_SECONDS = 3;
const SEARCH_RADIUS_KM = 5;
const SAME_ROUTE_KM = 1;
const KM_PER_DEGREE = 111.2;

const addDispatchJob = (tx, orderId) => tx.execute(tx.raw.sql`
  INSERT INTO dispatch_jobs (order_id, run_at, created_at) VALUES (${orderId}::uuid, now(), now())
`.affectedCount().build());

// Offers the oldest waiting order to a rider. Returns false when no order is waiting.
const dispatchNextOrder = () => getDB().transaction(async (tx) => {
  const job = await lockNextJob(tx);
  if (!job) {
    return false;
  }

  const riderId = await reserveRider(tx, job);
  await (riderId ? createOffer(tx, job.order_id, riderId) : postponeJob(tx, job.order_id));
  return true;
});

// Frees the riders who did not answer in time and puts their orders back in the queue.
const expireOffers = () => {
  const db = getDB();
  return db.execute(db.raw.sql`
    WITH expired AS (
      UPDATE offers SET status = 'EXPIRED'
      WHERE id IN (
        SELECT id FROM offers WHERE status = 'PENDING' AND expires_at <= now() FOR UPDATE SKIP LOCKED
      )
      RETURNING order_id, rider_id
    ), released AS (
      UPDATE riders SET open_orders = open_orders - counts.offer_count, updated_at = now()
      FROM (SELECT rider_id, count(*)::int AS offer_count FROM expired GROUP BY rider_id) AS counts
      WHERE riders.user_id = counts.rider_id
    )
    INSERT INTO dispatch_jobs (order_id, run_at, created_at) SELECT order_id, now(), now() FROM expired
  `.affectedCount().build());
};

// SKIP LOCKED gives every worker a different order.
async function lockNextJob(tx) {
  const [job] = await tx.query(tx.raw.sql`
    SELECT jobs.order_id, orders.restaurant_id, orders.latitude, orders.longitude,
      restaurants.latitude AS restaurant_latitude, restaurants.longitude AS restaurant_longitude
    FROM dispatch_jobs AS jobs
    JOIN orders ON orders.id = jobs.order_id
    JOIN restaurants ON restaurants.id = orders.restaurant_id
    WHERE jobs.run_at <= now()
    ORDER BY jobs.run_at
    LIMIT 1
    FOR UPDATE OF jobs SKIP LOCKED
  `.returnsRow({
    order_id: 'pg/uuid@1',
    restaurant_id: 'pg/uuid@1',
    latitude: 'pg/float8@1',
    longitude: 'pg/float8@1',
    restaurant_latitude: 'pg/float8@1',
    restaurant_longitude: 'pg/float8@1',
  }).build());
  return job;
}

// Takes one place from the best rider who is online, close enough and has a free place.
// The row lock makes other workers wait and then check open_orders again, so capacity is never passed.
// Riders already asked about this order come last. A rider collecting a nearby customer's order from the
// same restaurant comes before other riders, so both orders go out on one route.
async function reserveRider(tx, job) {
  const { order_id: orderId, restaurant_id: restaurantId, latitude, longitude } = job;
  const { restaurant_latitude: startLatitude, restaurant_longitude: startLongitude } = job;
  const kmPerLongitude = KM_PER_DEGREE * Math.cos((startLatitude * Math.PI) / 180);
  const latitudeRange = SEARCH_RADIUS_KM / KM_PER_DEGREE;
  const longitudeRange = SEARCH_RADIUS_KM / kmPerLongitude;

  const [rider] = await tx.query(tx.raw.sql`
    UPDATE riders SET open_orders = open_orders + 1, updated_at = now()
    WHERE user_id = (
      SELECT riders.user_id
      FROM riders
      JOIN rider_locations AS locations ON locations.rider_id = riders.user_id
      CROSS JOIN LATERAL (
        SELECT point(locations.longitude * ${kmPerLongitude}::float8, locations.latitude * ${KM_PER_DEGREE}::float8)
          <-> point(${startLongitude * kmPerLongitude}::float8, ${startLatitude * KM_PER_DEGREE}::float8) AS km
      ) AS distance
      WHERE riders.open_orders < riders.capacity
        AND locations.last_seen_at > now() - make_interval(secs => ${OFFLINE_SECONDS}::float8)
        AND point(locations.longitude, locations.latitude) <@ box(
          point(${startLongitude - longitudeRange}::float8, ${startLatitude - latitudeRange}::float8),
          point(${startLongitude + longitudeRange}::float8, ${startLatitude + latitudeRange}::float8)
        )
        AND distance.km <= ${SEARCH_RADIUS_KM}::float8
        AND NOT EXISTS (
          SELECT 1 FROM offers
          WHERE offers.order_id = ${orderId}::uuid AND offers.rider_id = riders.user_id AND offers.status = 'REJECTED'
        )
      ORDER BY
        (SELECT count(*) FROM offers WHERE offers.order_id = ${orderId}::uuid AND offers.rider_id = riders.user_id),
        EXISTS (
          SELECT 1 FROM orders AS current_orders
          WHERE current_orders.rider_id = riders.user_id
            AND current_orders.status = 'READY'
            AND current_orders.restaurant_id = ${restaurantId}::uuid
            AND point(current_orders.longitude * ${kmPerLongitude}::float8, current_orders.latitude * ${KM_PER_DEGREE}::float8)
              <-> point(${longitude * kmPerLongitude}::float8, ${latitude * KM_PER_DEGREE}::float8) <= ${SAME_ROUTE_KM}::float8
        ) DESC,
        distance.km
      LIMIT 1
      FOR UPDATE OF riders
    )
    RETURNING user_id
  `.returnsRow({ user_id: 'pg/uuid@1' }).build());
  return rider?.user_id;
}

async function createOffer(tx, orderId, riderId) {
  await tx.execute(tx.raw.sql`
    INSERT INTO offers (id, order_id, rider_id, status, expires_at, created_at)
    VALUES (
      gen_random_uuid(), ${orderId}::uuid, ${riderId}::uuid, 'PENDING',
      clock_timestamp() + make_interval(secs => ${OFFER_SECONDS}::float8), now()
    )
  `.affectedCount().build());
  await tx.execute(tx.raw.sql`DELETE FROM dispatch_jobs WHERE order_id = ${orderId}::uuid`.affectedCount().build());
}

function postponeJob(tx, orderId) {
  return tx.execute(tx.raw.sql`
    UPDATE dispatch_jobs SET run_at = now() + make_interval(secs => ${RETRY_SECONDS}::float8)
    WHERE order_id = ${orderId}::uuid
  `.affectedCount().build());
}

module.exports = { addDispatchJob, dispatchNextOrder, expireOffers };
