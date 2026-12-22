// reservations.js

import { request } from "./client";

export const reserv = (form) =>
    request("/api/reservations/form", { method: "POST", body: form });

export const getReservs = (params) =>
    request(`/api/reservations?${params.toString()}`, { method: "GET" });

export const updateStatus = (reservation) =>
    request("/api/reservations/update", { method: "POST", body: reservation });

export const deleteReservation = (reservation) =>
    request("/api/reservations/delete", { method: "POST", body: reservation });
