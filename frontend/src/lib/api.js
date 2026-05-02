const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers
    }
  });

  if (!response.ok) {
    let detail = `Request failed with ${response.status}`;
    try {
      const body = await response.json();
      detail = formatApiDetail(body.detail ?? detail);
    } catch {
      // Keep the generic error when the backend does not send JSON.
    }
    throw new Error(detail);
  }

  if (response.status === 204) return null;
  return response.json();
}

function formatApiDetail(detail) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        const location = Array.isArray(item.loc) ? item.loc.join(".") : "";
        return [location, item.msg].filter(Boolean).join(": ");
      })
      .join("; ");
  }
  if (detail && typeof detail === "object") return JSON.stringify(detail);
  return String(detail);
}

export async function getHealth() {
  return request("/health");
}

export async function registerUser({ email, password }) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}

export async function loginUser({ email, password }) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
}

export async function uploadMeeting({ token, title, file }) {
  const form = new FormData();
  form.append("title", title);
  form.append("file", file);

  return request("/meetings/upload", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form
  });
}

export async function listMeetings({ token }) {
  return request("/meetings", {
    headers: { Authorization: `Bearer ${token}` }
  });
}

export { API_BASE_URL };
