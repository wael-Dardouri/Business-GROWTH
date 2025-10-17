import api from './api';

export function listClients(params = {}) {
  return api.get('/clients', { params });
}

export function getClient(id) {
  return api.get(`/clients/${id}`);
}

export function createClient(payload) {
  return api.post('/clients', payload);
}

export function updateClient(id, payload) {
  return api.put(`/clients/${id}`, payload);
}

export function deleteClient(id) {
  return api.delete(`/clients/${id}`);
}
