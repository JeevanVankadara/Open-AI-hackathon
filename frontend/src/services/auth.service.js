import { callApi } from './api.service';

const signUp = ({ name, email, password, role }) => callApi('/auth/signup', {
  method: 'POST',
  body: { name, email, password, role },
});

const logIn = ({ email, password }) => callApi('/auth/login', { method: 'POST', body: { email, password } });

export { logIn, signUp };
