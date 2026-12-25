// auth.js

import { request } from "./client";

export const login = (username, pass) =>
  request("/api/auth/login", { method: "POST", body: { username, pass } });

export const logout = () => 
  request("/api/auth/logout", { method: "POST" });