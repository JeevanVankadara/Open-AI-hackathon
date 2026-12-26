import { divIcon } from 'leaflet';
import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import useAction from '../hooks/action.hook';
import { searchAddress } from '../services/address.service';
import { MAP_TILES } from '../utils/map-tile';
import Button from './button.component';
import { ErrorMessage } from './message.component';
import TextField from './text-field.component';

const INDIA_CENTER = [20.59, 78.96];
const INDIA_ZOOM = 4;
const STREET_ZOOM = 16;
const PIN_ICON = divIcon({ className: 'map-marker map-marker-rider', iconSize: [28, 28] });

// Picks a place by address, current position or a tap on the map.
const LocationPicker = ({ location, onChange }) => {
  const [address, setAddress] = useState('');
  const [results, setResults] = useState(null);

  const { run: search, isPending: isSearching, error: searchError } = useAction(async () => {
    setResults(await searchAddress(address));
  });
  const { run: findPosition, isPending: isLocating, error: positionError } = useAction(async () => {
    selectPlace({ label: 'My current location', ...await getCurrentPosition() });
  });

  function selectPlace(place) {
    setResults(null);
    onChange(place);
  }

  function handleSearch(event) {
    event.preventDefault();
    search();
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSearch} className="flex items-end gap-2">
        <TextField
          label="Search for an address"
          type="search"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          required
          className="min-w-0 flex-1"
        />
        <Button type="submit" disabled={isSearching}>{isSearching ? 'Searching' : 'Search'}</Button>
      </form>
      <ErrorMessage error={searchError ?? positionError} />
      {results && <AddressResults results={results} onSelect={selectPlace} />}
      <Button variant="soft" onClick={findPosition} disabled={isLocating}>
        {isLocating ? 'Finding you' : 'Use my current location'}
      </Button>
      <div className="isolate h-72 overflow-hidden rounded-2xl">
        <MapContainer center={INDIA_CENTER} zoom={INDIA_ZOOM} className="size-full">
          <TileLayer {...MAP_TILES} />
          <MapPin location={location} onSelect={selectPlace} />
        </MapContainer>
      </div>
      <p className="text-muted">
        {location ? <>Selected: <span className="font-semibold text-ink">{location.label}</span></> : 'You can also tap your place on the map.'}
      </p>
    </div>
  );
};

function AddressResults({ results, onSelect }) {
  if (!results.length) {
    return <p role="status" className="text-muted">No address found. Try a nearby landmark or area.</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {results.map((place) => (
        <li key={place.id}>
          <button type="button" onClick={() => onSelect(place)} className="w-full py-3 text-left">
            <span className="block font-semibold">{place.label}</span>
            <span className="block text-sm text-muted">{place.details}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function MapPin({ location, onSelect }) {
  const map = useMap();
  const { latitude, longitude } = location ?? {};

  useMapEvents({
    click: ({ latlng }) => {
      const { lat, lng } = latlng.wrap();
      onSelect({ label: 'Pinned location', latitude: lat, longitude: lng });
    },
  });

  useEffect(() => {
    if (latitude !== undefined) {
      map.setView([latitude, longitude], Math.max(map.getZoom(), STREET_ZOOM));
    }
  }, [map, latitude, longitude]);

  return location && <Marker position={[latitude, longitude]} icon={PIN_ICON} alt="Selected place" />;
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => resolve({ latitude, longitude }),
      () => reject(new Error('Your browser did not share your location. Search for your address instead.')),
      { enableHighAccuracy: true },
    );
  });
}

export default LocationPicker;
