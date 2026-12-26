import { useState } from 'react';
import useAction from '../hooks/action.hook';
import { createRestaurant } from '../services/restaurant.service';
import Button from './button.component';
import LocationPicker from './location-picker.component';
import { ErrorMessage } from './message.component';
import TextField from './text-field.component';

const RestaurantForm = ({ onCreate }) => {
  const [name, setName] = useState('');
  const [location, setLocation] = useState(null);
  const { run: create, isPending, error } = useAction(async () => {
    onCreate(await createRestaurant({ ...location, name }));
  });

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-5 bg-white px-5 py-8 md:my-8 md:rounded-2xl md:p-8">
      <div>
        <h1 className="text-3xl/10 font-semibold tracking-tight">Set up your restaurant</h1>
        <p className="mt-2 text-muted">Customers will see this name, and riders will collect food from this place.</p>
      </div>
      <TextField
        label="Restaurant name"
        value={name}
        maxLength={100}
        onChange={(event) => setName(event.target.value)}
      />
      <LocationPicker location={location} onChange={setLocation} />
      <ErrorMessage error={error} />
      <Button onClick={create} disabled={!name.trim() || !location || isPending}>
        {isPending ? 'Saving' : 'Open my kitchen'}
      </Button>
    </main>
  );
};

export default RestaurantForm;
