const ORDER_STEPS = ['PLACED', 'ACCEPTED', 'READY', 'PICKED_UP', 'DELIVERED'];
const FINISHED_STATUSES = ['DELIVERED', 'CANCELLED'];

const isFinished = ({ status }) => FINISHED_STATUSES.includes(status);

const getOrderStep = ({ status }) => ORDER_STEPS.indexOf(status) + 1;

// Describes an order to the customer who placed it.
const getOrderSummary = ({ status, isPaid, riderId, etaMinutes }) => {
  const arrival = etaMinutes === null ? null : `Arriving in ${Math.max(1, etaMinutes)} min`;

  switch (status) {
    case 'PLACED':
      return isPaid
        ? { title: 'Order sent', message: 'Waiting for the restaurant to accept it.' }
        : { title: 'Pay to confirm', message: 'The restaurant can accept your order after you pay.' };
    case 'ACCEPTED':
      return { title: 'Cooking now', message: 'The restaurant is making your food.' };
    case 'READY':
      return riderId
        ? { title: arrival ?? 'Rider found', message: 'Your rider is going to the restaurant.' }
        : { title: 'Food is ready', message: 'Finding the nearest rider.' };
    case 'PICKED_UP':
      return { title: arrival ?? 'On the way', message: 'Your food is picked up and on the way.' };
    case 'DELIVERED':
      return { title: 'Delivered', message: 'Enjoy your meal.' };
    default:
      return { title: 'Order cancelled', message: 'This order will not be delivered.' };
  }
};

export { ORDER_STEPS, getOrderStep, getOrderSummary, isFinished };
