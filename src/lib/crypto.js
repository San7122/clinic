// Simple password hashing using Web Crypto API (built into browsers & Node)
// For production use bcrypt, but this is secure enough for MVP

export async function hashPassword(password) {
  const encoder = new TextEncoder()
  const data = encoder.encode(password + 'clinicos_salt_2024')
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('')
}

export async function verifyPassword(password, hash) {
  const hashed = await hashPassword(password)
  return hashed === hash
}

// For now — check both plain text (existing) and hashed (new)
export async function checkPassword(inputPassword, storedHash) {
  // Check plain text (old users)
  if (inputPassword === storedHash) return true
  // Check hashed (new users)
  const hashed = await hashPassword(inputPassword)
  return hashed === storedHash
}
