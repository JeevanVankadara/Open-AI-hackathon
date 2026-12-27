import { callApi } from './api.service';

const getOffers = async (riderId) => {
  const { offers } = await callApi(`/riders/${riderId}/offers`);
  return offers;
};

const acceptOffer = (riderId, offerId) => callApi(`/riders/${riderId}/offers/${offerId}/accept`, { method: 'POST' });

const rejectOffer = (riderId, offerId) => callApi(`/riders/${riderId}/offers/${offerId}/reject`, { method: 'POST' });

const sendLocation = (riderId, { latitude, longitude }) => callApi(`/riders/${riderId}/location`, {
  method: 'POST',
  body: { latitude, longitude },
});

export { acceptOffer, getOffers, rejectOffer, sendLocation };
