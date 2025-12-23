const TOKEN_KEY = 'oc_token';

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
  // decode token and store some useful fields so other modules need not decode repeatedly
  try {
    const payload = token.split('.')[1];
    const json = JSON.parse(atob(payload));
    if (json) {
      if (json.sub) localStorage.setItem('userId', json.sub);
      if (json.role) localStorage.setItem('role', json.role);
      if (json.email) localStorage.setItem('email', json.email);
    }
  } catch (e) {
    // ignore decode errors
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem('userId');
  localStorage.removeItem('role');
  localStorage.removeItem('email');
}

export function getUserFromToken() {
  const t = getToken();
  if (!t) return null;
  try {
    const payload = t.split('.')[1];
    const json = JSON.parse(atob(payload));
    return json; // contains email, role, sub
  } catch (e) {
    return null;
  }
}
