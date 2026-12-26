import { useState } from 'react';
import useAction from '../hooks/action.hook';
import useMenu from '../hooks/menu.hook';
import { createMenuItem, updateMenuItem } from '../services/menu.service';
import { formatPrice, parsePrice } from '../utils/format';
import Button from './button.component';
import { ErrorMessage, LoadingMessage } from './message.component';
import TextField from './text-field.component';

const KitchenMenu = ({ restaurantId }) => {
  const { menuItems, error, loadMenu, saveMenuItem } = useMenu(restaurantId);

  return (
    <aside className="rounded-2xl bg-white p-5">
      <h2 className="text-xl font-semibold">Today’s menu</h2>
      <p className="mt-1 mb-2 text-sm text-muted">Switch a dish off when it sells out.</p>
      <ErrorMessage error={error} onRetry={loadMenu} />
      {!menuItems && !error && <LoadingMessage />}
      <ul className="divide-y divide-line border-b border-line">
        {menuItems?.map((menuItem) => <MenuRow key={menuItem.id} menuItem={menuItem} onSave={saveMenuItem} />)}
      </ul>
      <AddDishForm restaurantId={restaurantId} onSave={saveMenuItem} />
    </aside>
  );
};

function MenuRow({ menuItem, onSave }) {
  const { id, restaurantId, name, pricePaise, isAvailable } = menuItem;
  const [isEditing, setIsEditing] = useState(false);
  const { run: change, isPending, error } = useAction(async ({ price, ...changes }) => {
    const pricePaise = price === undefined ? undefined : parsePrice(price);
    onSave(await updateMenuItem(restaurantId, id, { ...changes, pricePaise }));
    setIsEditing(false);
  });

  const handlePrice = (event) => {
    event.preventDefault();
    change({ price: new FormData(event.currentTarget).get('price') });
  };

  return (
    <li className="py-2">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold">{name}</p>
          <button
            type="button"
            aria-expanded={isEditing}
            aria-label={`Change the price of ${name}`}
            onClick={() => setIsEditing(!isEditing)}
            className="-my-1 py-1 text-sm text-muted underline decoration-edge underline-offset-4"
          >
            {formatPrice(pricePaise)}
          </button>
          {!isAvailable && <span className="text-sm text-muted">, sold out</span>}
        </div>
        <AvailabilitySwitch
          name={name}
          isOn={isAvailable}
          disabled={isPending}
          onClick={() => change({ isAvailable: !isAvailable })}
        />
      </div>
      {isEditing && (
        <form onSubmit={handlePrice} className="mt-2 flex items-end gap-2">
          <TextField
            label="New price in ₹"
            name="price"
            inputMode="decimal"
            defaultValue={pricePaise / 100}
            required
            className="min-w-0 flex-1"
          />
          <Button type="submit" disabled={isPending}>Save</Button>
        </form>
      )}
      <ErrorMessage error={error} />
    </li>
  );
}

function AvailabilitySwitch({ name, isOn, ...props }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={`${name} is available`}
      className="group flex size-11 shrink-0 items-center"
      {...props}
    >
      <span className="flex h-7 w-11 items-center rounded-full bg-edge p-1 group-aria-checked:bg-leaf">
        <span className="size-5 rounded-full bg-white transition-transform group-aria-checked:translate-x-4" />
      </span>
    </button>
  );
}

function AddDishForm({ restaurantId, onSave }) {
  const { run: addDish, isPending, error } = useAction(async (form) => {
    const { name, price } = Object.fromEntries(new FormData(form));
    onSave(await createMenuItem(restaurantId, { name, pricePaise: parsePrice(price) }));
    form.reset();
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    addDish(event.currentTarget);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
      <h3 className="font-semibold">Add a dish</h3>
      <TextField label="Dish name" name="name" maxLength={100} required />
      <TextField label="Price in ₹" name="price" inputMode="decimal" required />
      <ErrorMessage error={error} />
      <Button type="submit" variant="soft" disabled={isPending}>Add dish</Button>
    </form>
  );
}

export default KitchenMenu;
