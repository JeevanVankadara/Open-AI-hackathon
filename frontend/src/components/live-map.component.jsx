import { divIcon } from 'leaflet';
import { useEffect } from 'react';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import { MAP_TILES } from '../utils/map-tile';

const START_ZOOM = 14;
const MAX_FIT_ZOOM = 16;
const LEAF_COLOR = '#0e5a36';

const ICON_ATTRIBUTES = 'aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" '
  + 'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

const MARKER_ICONS = {
  restaurant: createIcon('restaurant', 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 2-3 5-3 9h3m0-9v18'),
  customer: createIcon('customer', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'),
  rider: createIcon('rider', 'M6 14a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M18 14a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M6 17h7l4-6-2-5h-3M13 17c0-4-3-6-7-5'),
};

// Shows the trip from the restaurant to the customer. The line is straight, not a road route.
const LiveMap = ({ restaurant, customer, rider, isPickedUp = false, className = '' }) => {
  const stops = isPickedUp ? [restaurant, rider, customer] : [rider, restaurant, customer];
  const points = stops.filter(Boolean).map(toPoint);

  return (
    <div className={`isolate ${className}`}>
      <MapContainer center={toPoint(customer)} zoom={START_ZOOM} className="size-full">
        <TileLayer {...MAP_TILES} />
        <Polyline positions={points} pathOptions={{ color: LEAF_COLOR, weight: 6 }} />
        {restaurant && <Marker position={toPoint(restaurant)} icon={MARKER_ICONS.restaurant} title="Restaurant" alt="Restaurant" />}
        <Marker position={toPoint(customer)} icon={MARKER_ICONS.customer} title="Delivery address" alt="Delivery address" />
        {rider && <Marker position={toPoint(rider)} icon={MARKER_ICONS.rider} title="Rider" alt="Rider" zIndexOffset={1000} />}
        <FitPoints points={points} />
      </MapContainer>
    </div>
  );
};

// Fits the map when a stop is added or removed, so it stays still while the rider moves.
function FitPoints({ points }) {
  const map = useMap();
  const pointCount = points.length;

  useEffect(() => {
    map.fitBounds(points, { padding: [48, 48], maxZoom: MAX_FIT_ZOOM });
    // oxlint-disable-next-line react/exhaustive-deps
  }, [map, pointCount]);

  return null;
}

function createIcon(name, path) {
  return divIcon({
    className: `map-marker map-marker-${name}`,
    html: `<svg ${ICON_ATTRIBUTES}><path d="${path}"/></svg>`,
    iconSize: [40, 40],
  });
}

function toPoint({ latitude, longitude }) {
  return [latitude, longitude];
}

export default LiveMap;
