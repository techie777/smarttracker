import clientPromise from '@/lib/db'
import { SyncPulse } from '@/lib/sync-pulse'

export interface CreateAdminNotificationParams {
  type: 'daily_log' | 'dairy' | 'expense' | 'payment' | 'arrears' | 'expiry' | 'system' | 'service_book'
  priority?: 'low' | 'medium' | 'high'
  title: string
  message: string
  targetId?: string
  targetType?: 'rider' | 'vehicle' | 'document' | 'daily_log' | 'dairy' | 'expense' | 'credit_card' | 'service_book'
  vendorName?: string
  vendorRole?: string
}

/**
 * Creates an admin notification in MongoDB Atlas and immediately triggers
 * a global SyncPulse bump so that the admin's notification bell updates in real-time.
 */
export async function createAdminNotification(params: CreateAdminNotificationParams) {
  try {
    const client = await clientPromise
    const db = client.db('smarttracker')

    const notificationDoc = {
      type: params.type,
      priority: params.priority || 'medium',
      title: params.title,
      message: params.message,
      targetId: params.targetId || '',
      targetType: params.targetType || 'daily_log',
      vendorName: params.vendorName || '',
      vendorRole: params.vendorRole || '',
      isRead: false,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const res = await db.collection('notifications').insertOne(notificationDoc)

    // Trigger real-time pulse bump
    await SyncPulse.bump()

    return { success: true, id: res.insertedId.toString() }
  } catch (error) {
    console.error('[NotificationService] Error creating admin notification:', error)
    return { success: false, error }
  }
}
