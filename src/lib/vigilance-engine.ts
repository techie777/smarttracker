import clientPromise from './db'
import { reconcileFleetFinances } from './mock-cache'
import { formatDateDDMMYYYY, formatFullDayDateTime } from './date-format'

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

    // 1. Scan for Arrears (Finances) - Only trigger if genuine rent-payment arrears exist (ignore daily_earning entries)
    const riders = await db.collection('users').find({
      $or: [{ role: 'driver' }, { role: 'cab_vendor' }]
    }).toArray()
    const earnings = await db.collection('earnings').find({
      type: { $nin: ['daily_earning', 'Daily_Earning_Update'] }
    }).toArray()
    const vehicles = await db.collection('vehicles').find({}).toArray()

    for (const rider of riders) {
      const riderVehicle = vehicles.find(v => v.driverId?.toString() === rider._id.toString())
      const riderEarnings = earnings.filter(e =>
        (e.driverId?.toString() === rider._id.toString()) &&
        e.method !== 'Daily_Earning_Update'
      )
      
      // Only check arrears if the driver has explicit rent payment activity (not inline daily earnings)
      if (riderEarnings.length > 1) {
        const reconciliation = reconcileFleetFinances(rider.profile, riderVehicle, riderEarnings)
        
        if (reconciliation && (reconciliation.mainBalance || 0) < -5000) {
          notifications.push({
            type: 'arrears',
            priority: (reconciliation.mainBalance || 0) < -15000 ? 'high' : 'medium',
            title: `बकाया अलर्ट: ${rider.profile?.name || rider.username}`,
            message: `${rider.profile?.name || rider.username} का बकाया ₹${Math.abs(reconciliation.mainBalance || 0).toLocaleString('en-IN')} है।`,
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
          title: `दस्तावेज़ समाप्त होने वाला है: ${doc.name}`,
          message: `दस्तावेज़ की समाप्ति तिथि ${formatDateDDMMYYYY(expiryDate)} है। कृपया अपडेट करें।`,
          targetId: doc._id.toString(),
          targetType: 'document',
          isRead: false,
          createdAt: new Date()
        })
      } else if (expiryDate < now) {
         notifications.push({
          type: 'expiry',
          priority: 'high',
          title: `दस्तावेज़ एक्सपायर्ड: ${doc.name}`,
          message: `दस्तावेज़ ${formatDateDDMMYYYY(expiryDate)} को समाप्त हो चुका है। कृपया नवीनीकरण करें।`,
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
