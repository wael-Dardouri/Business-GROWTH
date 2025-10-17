import api from './api';

export function listInvoices(params = {}) {
  return api.get('/invoices', { params });
}

export function getInvoice(id) {
  return api.get(`/invoices/${id}`);
}

export function createInvoice(payload) {
  return api.post('/invoices', payload);
}

export function updateInvoice(id, payload) {
  return api.put(`/invoices/${id}`, payload);
}

export function recordPayment(id, payload) {
  return api.post(`/invoices/${id}/pay`, payload);
}

export function setStatus(id, payload) {
  return api.put(`/invoices/${id}/status`, payload);
}

export function sendReminder(id, payload) {
  return api.post(`/invoices/${id}/remind`, payload);
}
