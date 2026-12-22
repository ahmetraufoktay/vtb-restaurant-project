// client.js

export async function request(url, { body, ...options } = {}) {
  const res = await fetch(url, {
    ...options,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.error ?? "Sunucuya ulaşılamadı");
  }
  return data;
}
