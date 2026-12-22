// tables.js

import { request } from "./client";

export const getTables = () => request("/api/tables");
export const getTableOrders = (tableNo) =>
  request(`/api/tables/${tableNo}/orders`);
export const clearTable = (tableNo) =>
  request(`/api/tables/${tableNo}/clear`, { method: "POST" });
