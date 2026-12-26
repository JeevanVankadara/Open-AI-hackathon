import Icon from './icon.component';

const MAX_QUANTITY = 20;

const QuantityControl = ({ name, quantity, onChange }) => (
  <div role="group" aria-label={`${name} quantity`} className="flex items-center rounded-xl bg-leaf text-white">
    <StepButton icon="minus" label={`Remove one ${name}`} onClick={() => onChange(quantity - 1)} />
    <span aria-live="polite" className="min-w-5 text-center font-semibold">{quantity}</span>
    <StepButton
      icon="plus"
      label={`Add one ${name}`}
      disabled={quantity >= MAX_QUANTITY}
      onClick={() => onChange(quantity + 1)}
    />
  </div>
);

function StepButton({ icon, label, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-xl disabled:opacity-50"
      {...props}
    >
      <Icon name={icon} className="size-5" />
    </button>
  );
}

export default QuantityControl;
