// Logged-out tokens are kept here until they would have expired anyway.
// In-memory is enough for this assignment; a real deployment would use Redis
// or a collection so every server instance sees the same list.
const revokedTokens = new Map(); // token -> expiry time (ms)

const revokeToken = (token) => {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    const expiresAt = payload.exp ? payload.exp * 1000 : Date.now() + 15 * 60 * 1000;
    revokedTokens.set(token, expiresAt);
  } catch (error) {
    revokedTokens.set(token, Date.now() + 15 * 60 * 1000);
  }
};

const isTokenRevoked = (token) => {
  const expiresAt = revokedTokens.get(token);
  if (!expiresAt) return false;
  if (expiresAt < Date.now()) {
    revokedTokens.delete(token);
    return false;
  }
  return true;
};

// Drop expired entries so the map does not grow forever
setInterval(() => {
  const now = Date.now();
  for (const [token, expiresAt] of revokedTokens.entries()) {
    if (expiresAt < now) revokedTokens.delete(token);
  }
}, 10 * 60 * 1000).unref();

module.exports = { revokeToken, isTokenRevoked };
