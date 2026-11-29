import clientPromise from './db'
import { reconcileFleetFinances } from './mock-cache'
import { safeObjectId } from './db-utils'

export interface Notification {
  _id?: string
  type: 'arrears' | 'expiry' | 'system'
  priority: 'low' | 'medium' | 'high'
  title: string
  message: string
  targetId: string // ID of rider, vehicle, or document
  targetType: 'rider' | 'vehicle' | 'document'
  isRead: boolean
  createdAt: Date
}

export class VigilanceEngine {
  /**
   * Scans the system for alerts and generates notifications.
   * Designed to be called on Dashboard load or via a cron-like trigger.
   */
  static async scanAndNotify() {
    const client = await clientPromise
    const db = client.db('smarttracker')

    const notifications: Notification[] = []
    const now = new Date()
    const thirtyDaysFromNow = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000))

    // 1. Scan for Arrears (Finances) - Only trigger if real earnings activity exists
    const riders = await db.collection('users').find({
      $or: [{ role: 'driver' }, { role: 'cab_vendor' }]
    }).toArray()
    const earnings = await db.collection('earnings').find({}).toArray()
    const vehicles = await db.collection('vehicles').find({}).toArray()

    for (const rider of riders) {
      const riderVehicle = vehicles.find(v => v.driverId?.toString() === rider._id.toString())
      const riderEarnings = earnings.filter(e => e.driverId?.toString() === rider._id.toString())
      
      // Only check arrears if the driver has actual logged activity
      if (riderEarnings.length > 0) {
        const reconciliation = reconcileFleetFinances(rider.profile, riderVehicle, riderEarnings)
        
        if (reconciliation && (reconciliation.mainBalance || 0) < -5000) {
          notifications.push({
            type: 'arrears',
            priority: (reconciliation.mainBalance || 0) < -15000 ? 'high' : 'medium',
            title: `Arrears Alert: ${rider.profile?.name || rider.username}`,
            message: `Rider is in deficit by ${Math.abs(reconciliation.mainBalance || 0).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}.`,
            targetId: rider._id.toString(),
            targetType: 'rider',
            isRead: false,
            createdAt: new Date()
          })
        }
      }
    }

    // 2. Scan for Expiries (Documents)
    const documents = await db.collection('documents').find({
      expiryDate: { $exists: true, $ne: null }
    }).toArray()

    for (const doc of documents) {
      const expiryDate = new Date(doc.expiryDate)
      if (expiryDate <= thirtyDaysFromNow && expiryDate >= now) {
        notifications.push({
          type: 'expiry',
          priority: expiryDate <= new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)) ? 'high' : 'medium',
          title: `Document Expiring: ${doc.name}`,
          message: `Document expires on ${expiryDate.toLocaleDateString()}. Action required.`,
          targetId: doc._id.toString(),
          targetType: 'document',
          isRead: false,
          createdAt: new Date()
        })
      } else if (expiryDate < now) {
         notifications.push({
          type: 'expiry',
          priority: 'high',
          title: `Document EXPIRED: ${doc.name}`,
          message: `Document expired on ${expiryDate.toLocaleDateString()}. Fleet risk detected.`,
          targetId: doc._id.toString(),
          targetType: 'document',
          isRead: false,
          createdAt: new Date()
        })
      }
    }

    // 3. Persist new notifications, avoiding duplicates
    if (notifications.length > 0) {
      for (const n of notifications) {
        // Simple check to prevent duplicate alerts for the same target in the same week
        const startOfWeek = new Date()
        startOfWeek.setDate(now.getDate() - 7)

        const existing = await db.collection('notifications').findOne({
          targetId: n.targetId,
          type: n.type,
          createdAt: { $gte: startOfWeek }
        })

        if (!existing) {
          const { _id, ...notifData } = n
          await db.collection('notifications').insertOne(notifData as any)
        }
      }
    }

    return notifications.length
  }
}
