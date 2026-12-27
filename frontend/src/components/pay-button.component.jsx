import useAction from '../hooks/action.hook';
import { payOrder } from '../services/order.service';
import useOrderStore from '../stores/order.store';
import { formatPrice } from '../utils/format';
import Button from './button.component';
import { ErrorMessage } from './message.component';

const PayButton = ({ order: { id, total } }) => {
  const saveOrder = useOrderStore((state) => state.saveOrder);
  const { run: pay, isPending, error } = useAction(async () => {
    saveOrder(await payOrder(id));
  });

  return (
    <div>
      <Button onClick={pay} disabled={isPending} className="w-full">
        {isPending ? 'Paying' : `Pay ${formatPrice(total)}`}
      </Button>
      <p className="mt-2 text-center text-sm text-muted">This is a test payment. No real money is used.</p>
      <ErrorMessage error={error} />
    </div>
  );
};

export default PayButton;
