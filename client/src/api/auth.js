// auth.js

import { request } from "./client";

export const login = (username, pass) =>
  request("/api/login", { method: "POST", body: { username, pass } });
