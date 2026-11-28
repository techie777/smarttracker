import clientPromise from './db'

export class SyncPulse {
  private static COLLECTION = 'sync_status'
  private static DOCUMENT_ID = 'global_pulse'

  static async getVersion(): Promise<number> {
    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      const doc = await db.collection<any>(this.COLLECTION).findOne({ _id: this.DOCUMENT_ID })
      return doc?.version || 0
    } catch (error) {
      console.warn('[SyncPulse] Fetch failed, fallback to 0')
      return 0
    }
  }

  static async bump() {
    try {
      const client = await clientPromise
      const db = client.db('smarttracker')
      await db.collection<any>(this.COLLECTION).updateOne(
        { _id: this.DOCUMENT_ID },
        { 
          $inc: { version: 1 },
          $set: { updatedAt: new Date() }
        },
        { upsert: true }
      )
      console.log('[SyncPulse] Global version bumped')
    } catch (error) {
      console.error('[SyncPulse] Bump failed:', error)
    }
  }
}
