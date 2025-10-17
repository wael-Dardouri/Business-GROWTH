import api from './api';

export async function login(credentials) {
  const payload = await api.post('/auth/login', credentials);
  if (!payload || !payload.token || !payload.user) {
    throw new Error('Reponse de connexion invalide');
  }
  return payload;
}

export async function register(data) {
  return api.post('/auth/register', data);
}

export async function fetchMe() {
  return api.get('/auth/me');
}
