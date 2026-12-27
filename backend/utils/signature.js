const { createHmac, timingSafeEqual } = require('crypto');

const MAX_AGE_SECONDS = 300;
const HEADER_PATTERN = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/i;

const createSignature = (body, secret, seconds = getCurrentSeconds()) => (
  `t=${seconds},v1=${getDigest(body, secret, seconds).toString('hex')}`
);

// Old signatures are refused, so a captured webhook cannot be sent again later.
const isValidSignature = (header, body, secret) => {
  const match = HEADER_PATTERN.exec(header ?? '');
  if (!match || Math.abs(getCurrentSeconds() - Number(match[1])) > MAX_AGE_SECONDS) {
    return false;
  }

  return timingSafeEqual(Buffer.from(match[2], 'hex'), getDigest(body, secret, match[1]));
};

function getDigest(body, secret, seconds) {
  return createHmac('sha256', secret).update(`${seconds}.`).update(body).digest();
}

function getCurrentSeconds() {
  return Math.floor(Date.now() / 1000);
}

module.exports = { createSignature, isValidSignature };
