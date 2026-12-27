const { getDB } = require('../config/db');

const OFFLINE_SECONDS = 60;

const findRiders = () => getDB().orm.public.Rider
  .include('location')
  .orderBy((rider) => rider.createdAt.asc())
  .all();

const findRiderById = (userId) => getDB().orm.public.Rider
  .where({ userId })
  .include('location')
  .first();

// Saves many riders in one query and keeps one row per rider, so the table does not grow with every ping.
const saveRiderLocations = (locations) => {
  const db = getDB();
  return db.execute(db.raw.sql`
    INSERT INTO rider_locations (rider_id, latitude, longitude, last_seen_at)
    SELECT riders.user_id, pings.latitude, pings.longitude, now()
    FROM json_to_recordset(${JSON.stringify(locations)}::json)
      AS pings("riderId" uuid, latitude float8, longitude float8)
    JOIN riders ON riders.user_id = pings."riderId"
    ORDER BY riders.user_id
    ON CONFLICT (rider_id) DO UPDATE
    SET latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, last_seen_at = EXCLUDED.last_seen_at
  `.affectedCount().build());
};

const releaseRider = (tx, riderId) => tx.execute(tx.raw.sql`
  UPDATE riders SET open_orders = open_orders - 1, updated_at = now() WHERE user_id = ${riderId}::uuid
`.affectedCount().build());

module.exports = { OFFLINE_SECONDS, findRiders, findRiderById, saveRiderLocations, releaseRider };
