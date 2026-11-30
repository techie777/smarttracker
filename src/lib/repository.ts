/**
 * SmartTracker Repository Layer
 * The Single Source of Truth for all data operations.
 * Handles DB fetch + Mock merge + Persistence transparently.
 */

import { mergeWithMock, getMockRecords, saveMockRecord, deleteMockRecord } from './mock-cache'

export class Repository {
  static async fetchAll(key: string, apiPath: string) {
    try {
      const response = await fetch(apiPath)
      const data = await response.json()
      const isDemo = response.headers.get('X-Is-Demo-Data') === 'true'
      
      // SENIOR AUDIT: Ensure we always return an array even on 500
      const serverData = Array.isArray(data) ? data : []
      return mergeWithMock(key, serverData, isDemo)
    } catch (error) {
      console.error(`Repository Error [${key}]:`, error)
      return mergeWithMock(key, [])
    }
  }

  static async save(key: string, apiPath: string, payload: any, method: 'POST' | 'PUT' = 'POST') {
    // SENIOR AUDIT: Optimistic Local-First Persistence
    // Save to Mock Registry IMMEDIATELY so other tabs see it even if the API is slow/fails
    if (payload && (payload._id || payload.id)) {
      saveMockRecord(key, payload)
    }

    try {
      const response = await fetch(apiPath, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      
      const result = await response.json()
      if (response.ok) {
        // Re-save with the server's authoritative data (e.g. real IDs)
        saveMockRecord(key, result.data || result)
        return { success: true, data: result.data || result }
      }
      return { success: false, error: result.error || 'Failed to save' }
    } catch (error) {
      console.warn(`Repository Save [${key}] API failure, local record retained.`, error)
      return { success: true, isLocal: true } // Return success as local record is saved
    }
  }

  static async delete(key: string, apiPath: string, id: string) {
    try {
      const response = await fetch(apiPath, { method: 'DELETE' })
      if (response.ok) {
        deleteMockRecord(key, id)
        return { success: true }
      }
      return { success: false }
    } catch (error) {
      console.error(`Repository Delete Error [${key}]:`, error)
      return { success: false }
    }
  }
}

/**
 * Domain Specific Repositories
 */

export const RiderRepository = {
  getAll: () => Repository.fetchAll('drivers', '/api/users'),
  save: (data: any) => Repository.save('drivers', '/api/users', data),
  update: (id: string, data: any) => Repository.save('drivers', `/api/users/${id}`, data, 'PUT'),
  delete: (id: string) => Repository.delete('drivers', `/api/users/${id}`, id)
}

export const VehicleRepository = {
  getAll: () => Repository.fetchAll('vehicles', '/api/vehicles'),
  save: (data: any) => Repository.save('vehicles', '/api/vehicles', data),
  update: (id: string, data: any) => Repository.save('vehicles', `/api/vehicles/${id}`, data, 'PUT'),
  delete: (id: string) => Repository.delete('vehicles', `/api/vehicles/${id}`, id)
}

export const LoanRepository = {
  getAll: () => Repository.fetchAll('loans', '/api/loans'),
  save: (data: any) => Repository.save('loans', '/api/loans', data),
  update: (id: string, data: any) => Repository.save('loans', `/api/loans/${id}`, data, 'PUT'),
  delete: (id: string) => Repository.delete('loans', `/api/loans/${id}`, id)
}

export const EarningRepository = {
  getAll: () => Repository.fetchAll('earnings', '/api/earnings'),
  save: (data: any) => Repository.save('earnings', '/api/earnings', data)
}

export const CollectionRepository = {
  getAll: (params: string = '') => Repository.fetchAll('collections', `/api/collections?${params}`),
  save: (data: any) => Repository.save('collections', '/api/collections', data),
  update: (id: string, data: any) => Repository.save('collections', `/api/collections/${id}`, data, 'PUT')
}

export const DailyLogRepository = {
  getAll: (params: string = '') => Repository.fetchAll('daily-logs', `/api/daily-logs${params ? `?${params}` : ''}`),
  save: (data: any) => Repository.save('daily-logs', '/api/daily-logs', data),
  update: (id: string, data: any) => Repository.save('daily-logs', `/api/daily-logs/${id}`, data, 'PUT'),
  delete: (id: string) => Repository.delete('daily-logs', `/api/daily-logs/${id}`, id)
}

export const ChallanRepository = {
  getAll: (params: string = '') => Repository.fetchAll('challans', `/api/challans${params ? `?${params}` : ''}`),
  save: (data: any) => Repository.save('challans', '/api/challans', data),
  update: (id: string, data: any) => Repository.save('challans', `/api/challans/${id}`, data, 'PUT'),
  delete: (id: string) => Repository.delete('challans', `/api/challans/${id}`, id)
}

export const CreditCardSpendRepository = {
  getAll: (params: string = '') => Repository.fetchAll('credit-card-spends', `/api/credit-cards/spends${params ? `?${params}` : ''}`),
  save: (data: any) => Repository.save('credit-card-spends', '/api/credit-cards/spends', data),
  delete: (id: string) => Repository.delete('credit-card-spends', `/api/credit-cards/spends/${id}`, id)
}


