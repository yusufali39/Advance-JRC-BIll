import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:5000/api' });

export const getItems = (params) => API.get('/items', { params });
export const getStats = () => API.get('/items/stats');
export const createItem = (data) => API.post('/items', data);
export const updateItem = (id, data) => API.put(`/items/${id}`, data);
export const deleteItem = (id) => API.delete(`/items/${id}`);
export const createBill = (data) => API.post('/bills', data);
export const getBills = () => API.get('/bills');
export const getSalesStats = () => API.get('/bills/stats/sales');
export const getProfitStats = () => API.get('/bills/stats/profit');
export const getCustomerDue = (name) => API.get(`/bills/customer-due/${name}`);
export const deleteBill = (id) => API.delete(`/bills/${id}`);
export const bulkImportItems = (data) => API.post('/items/bulk', data);
export const updateBillPayment = (id, data) => API.put(`/bills/${id}`, data);
export const updateSpecificPayment = (billId, paymentId, data) => API.put(`/bills/${billId}/payment/${paymentId}`, data);
export const addPaymentToBill = (id, data) => API.post(`/bills/${id}/payments`, data);