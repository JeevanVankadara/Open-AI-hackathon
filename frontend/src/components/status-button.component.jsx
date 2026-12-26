import useAction from '../hooks/action.hook';
import { updateOrderStatus } from '../services/order.service';
import useOrderStore from '../stores/order.store';
import Button from './button.component';
import { ErrorMessage } from './message.component';

// Moves an order to a new status. A question makes it ask for confirmation first.
const StatusButton = ({ orderId, status, question, className = '', children, ...props }) => {
  const saveOrder = useOrderStore((state) => state.saveOrder);
  const { run, isPending, error } = useAction(async () => {
    saveOrder(await updateOrderStatus(orderId, status));
  });

  const handleClick = () => {
    if (!question || window.confirm(question)) {
      run();
    }
  };

  return (
    <div>
      <Button onClick={handleClick} disabled={isPending} className={`w-full ${className}`} {...props}>{children}</Button>
      {error && <div className="mt-2 rounded-xl bg-white p-3"><ErrorMessage error={error} /></div>}
    </div>
  );
};

export default StatusButton;
