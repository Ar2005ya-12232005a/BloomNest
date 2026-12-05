const BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

export const getToken = () => localStorage.getItem("token");
export const setToken = (t) =>
  t ? localStorage.setItem("token", t) : localStorage.removeItem("token");

function formatError(data) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail))
    return data.detail.map((e) => `${e.loc.at(-1)}: ${e.msg}`).join("; ");
  return "Something went wrong. Please try again.";
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      "Cannot reach the server. If this could be an emergency, seek medical care now."
    );
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken(null);
      window.dispatchEvent(new Event("auth-expired"));
    }
    throw new Error(formatError(data));
  }
  return data;
}

export async function upload(path, file) {
  const form = new FormData();
  form.append("file", file);

  let res;
  try {
    res = await fetch(BASE + path, {
      method: "POST",
      headers: { Authorization: `Bearer ${getToken()}` },
      body: form,
    });
  } catch {
    throw new Error("Cannot reach the server.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) {
      setToken(null);
      window.dispatchEvent(new Event("auth-expired"));
    }
    throw new Error(formatError(data));
  }
  return data;
}