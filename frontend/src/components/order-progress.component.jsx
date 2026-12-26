import { ORDER_STEPS, getOrderStep } from '../utils/order-status';

const OrderProgress = ({ order }) => {
  const currentStep = getOrderStep(order);

  return (
    <div role="img" aria-label={`Step ${currentStep} of ${ORDER_STEPS.length}`} className="flex gap-1">
      {ORDER_STEPS.map((step, index) => (
        <span key={step} className={`h-2 flex-1 rounded-full ${index < currentStep ? 'bg-leaf' : 'bg-line'}`} />
      ))}
    </div>
  );
};

export default OrderProgress;
