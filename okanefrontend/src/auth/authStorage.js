const TOKEN_KEY = "token";
const USER_KEY = "user";
const PROVIDER_KEY = "provider";

export function saveAuthSession({ token, user, provider }) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  if (provider || user?.provider) {
    localStorage.setItem(PROVIDER_KEY, provider || user.provider);
  }
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(PROVIDER_KEY);
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getStoredProvider() {
  return localStorage.getItem(PROVIDER_KEY);
}

export async function restoreSession(api) {
  const token = getStoredToken();
  if (!token) return null;

  try {
    const response = await api.get("/users/profile");
    const user = response.data;
    saveAuthSession({ token, user, provider: user.provider });
    return user;
  } catch {
    clearAuthSession();
    return null;
  }
}
