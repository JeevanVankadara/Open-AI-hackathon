import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import AppHeader from '../components/app-header.component';
import Button from '../components/button.component';
import LocationPicker from '../components/location-picker.component';
import PageTitle from '../components/page-title.component';
import useLocationStore from '../stores/location.store';

const LocationPage = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { location: savedLocation, setLocation: saveLocation } = useLocationStore();
  const [location, setLocation] = useState(savedLocation);
  const returnPath = state?.from ?? '/';

  const handleSave = () => {
    saveLocation(location);
    navigate(returnPath);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-3 px-5 pb-5">
        <PageTitle backTo={returnPath}>Delivery address</PageTitle>
        <LocationPicker location={location} onChange={setLocation} />
        <Button onClick={handleSave} disabled={!location} className="mt-auto">Deliver here</Button>
      </main>
    </div>
  );
};

export default LocationPage;
