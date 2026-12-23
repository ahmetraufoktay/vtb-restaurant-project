// orders.js

import { request } from "./client";

export const createOrder = ({ tableNo, waiterId, lines }) =>
  request("/api/orders", { method: "POST", body: { tableNo, waiterId, lines } });

export const updateOrderItem = (orderId, itemId, amount) =>
  request(`/api/orders/${orderId}/items/${itemId}`, {
    method: "PATCH",
    body: { amount },
  });

export const removeOrderItem = (orderId, itemId) =>
  request(`/api/orders/${orderId}/items/${itemId}`, { method: "DELETE" });

export const cancelOrder = (orderId) =>
  request(`/api/orders/${orderId}`, { method: "DELETE" });

export const deliverOrder = (orderId) =>
  request(`/api/orders/${orderId}`, { method: "PATCH" });
