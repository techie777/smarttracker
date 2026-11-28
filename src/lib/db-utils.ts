import { ObjectId } from 'mongodb'

/**
 * Safely converts a string to a MongoDB ObjectId.
 * If the string is not a valid 24-character hex, it returns the original string (for Mock IDs)
 * or the input as-is for the DB to handle as a string if needed.
 */
export function safeObjectId(id: any) {
  if (!id || id === 'unassigned' || id === '') return null
  if (id instanceof ObjectId) return id
  
  const idStr = id.toString()
  // Check if it's a valid 24-character hex string
  const isHex = /^[0-9a-fA-F]{24}$/.test(idStr)
  
  if (isHex) {
    try {
      return new ObjectId(idStr)
    } catch (e) {
      return idStr
    }
  }
  
  // Return as-is for Mock/String IDs (like '1', 'driver-1')
  return idStr
}
