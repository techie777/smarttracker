/**
 * Mock ID Utility
 * Ensures deterministic ID generation for mock/demo entities to maintain
 * consistency across Auth (Server-side) and Dashboard (Client-side).
 */

export const generateMockId = (username: string) => {
  if (!username) return Math.random().toString(36).substring(7)
  return `mock-${username.toLowerCase().replace(/[^a-z0-9]/g, '')}`
}
