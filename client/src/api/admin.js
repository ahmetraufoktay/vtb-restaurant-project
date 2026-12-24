// admin.js

import { request } from "./client";

export const getRevenueReport = (period = "daily") =>
  request(`/api/admin/reports/revenue?period=${period}`);

export const getStaffOfMonth = (year, month) =>
  request(`/api/admin/reports/staff-of-month?year=${year}&month=${month}`);

export const getTopItems = (limit = 10) =>
  request(`/api/admin/reports/top-items?limit=${limit}`);

export const getStaffList = (duty = "") =>
  request(`/api/admin/staff${duty ? `?duty=${duty}` : ""}`);

export const createStaff = (body) =>
  request("/api/admin/staff", { method: "POST", body });

export const updateStaff = (id, body) =>
  request(`/api/admin/staff/${id}`, { method: "PATCH", body });

export const deleteStaff = (id) =>
  request(`/api/admin/staff/${id}`, { method: "DELETE" });

export const updateStaffSalary = (id, salary) =>
  request(`/api/admin/staff/${id}/salary`, { method: "PATCH", body: { salary } });

export const updateRoleSalary = (duty, salary) =>
  request("/api/admin/staff/role-salary", { method: "PATCH", body: { duty, salary } });

export const getAdminItems = () => request("/api/admin/items");

export const createItem = (body) =>
  request("/api/admin/items", { method: "POST", body });

export const updateItem = (id, body) =>
  request(`/api/admin/items/${id}`, { method: "PATCH", body });

export const updateItemStock = (id, amount, mode = "set") =>
  request(`/api/admin/items/${id}/stock`, { method: "PATCH", body: { amount, mode } });

export const deleteItem = (id) =>
  request(`/api/admin/items/${id}`, { method: "DELETE" });
