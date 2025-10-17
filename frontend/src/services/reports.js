import api from './api';

export function getSalesSummary(params = {}) {
  return api.get('/reports/summary', { params });
}

export function getSalesMonthly(params = {}) {
  return api.get('/reports/monthly', { params });
}

export function getSalesByProduct(params = {}) {
  return api.get('/reports/by-product', { params });
}
