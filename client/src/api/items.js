// items.js

import { request } from "./client";

export const getItems = () => request("/api/items");
