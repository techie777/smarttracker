/**
 * Mock Cache Utility
 * Helps persist "simulated" records in localStorage when the database is unavailable.
 */

export const getMockRecords = (key: string): any[] => {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem(`mock_${key}`)
  return stored ? JSON.parse(stored) : []
}

// SENIOR FIX: Global Sync Channel for real-time tab communication
const syncChannel = typeof window !== 'undefined' ? new BroadcastChannel('smart_sync') : null

export const saveMockRecord = (key: string, record: any) => {
  if (typeof window === 'undefined' || !record._id) return
  const current = getMockRecords(key)
  const exists = current.findIndex(r => r._id === record._id)
  
  let updated
  if (exists !== -1) {
    updated = [...current]
    updated[exists] = { ...updated[exists], ...record }
  } else {
    updated = [record, ...current]
  }
  
  localStorage.setItem(`mock_${key}`, JSON.stringify(updated))
  
  // SENIOR AUDIT: Bidirectional sync between mock_users and mock_drivers to ensure global consistency
  if (key === 'users' || key === 'drivers') {
    const otherKey = key === 'users' ? 'drivers' : 'users'
    const other = getMockRecords(otherKey)
    const idx = other.findIndex(r => r._id === record._id || r._id?.toString() === record._id?.toString())
    let updatedOther
    if (idx !== -1) {
      updatedOther = [...other]
      updatedOther[idx] = { ...updatedOther[idx], ...record }
    } else {
      updatedOther = [record, ...other]
    }
    localStorage.setItem(`mock_${otherKey}`, JSON.stringify(updatedOther))
  }

  // SENIOR FIX: Cross-Module Rent Synchronization (Demo Mode)
  if (key === 'users' || key === 'drivers') {
    syncRentAcrossCollections(record, 'user');
  } else if (key === 'vehicles') {
    syncRentAcrossCollections(record, 'vehicle');
  }

  // Broadcast the change to all other tabs
  syncChannel?.postMessage({ type: 'update', key, record })
}

/**
 * Ensures Daily Rent is synced across User and Vehicle entities in local storage.
 */
const syncRentAcrossCollections = (sourceRecord: any, type: 'user' | 'vehicle') => {
  if (typeof window === 'undefined') return;

  if (type === 'user') {
    const rent = sourceRecord.profile?.dailyRent ?? sourceRecord.profile?.driverSettings?.rentAmount;
    if (rent !== undefined) {
      const vehicles = getMockRecords('vehicles');
      const assignedVehicle = vehicles.find(v => v.driverId === sourceRecord._id || v.driverId?.toString() === sourceRecord._id?.toString());
      if (assignedVehicle && assignedVehicle.dailyRent !== rent) {
        assignedVehicle.dailyRent = Number(rent);
        localStorage.setItem('mock_vehicles', JSON.stringify(vehicles));
      }
    }
  } else if (type === 'vehicle') {
    const rent = sourceRecord.dailyRent;
    const driverId = sourceRecord.driverId;
    if (rent !== undefined && driverId) {
      // Sync back to users
      const users = getMockRecords('users');
      const uIdx = users.findIndex(u => u._id === driverId || u._id?.toString() === driverId?.toString());
      if (uIdx !== -1) {
        if (!users[uIdx].profile) users[uIdx].profile = {};
        if (!users[uIdx].profile.driverSettings) users[uIdx].profile.driverSettings = {};
        users[uIdx].profile.dailyRent = Number(rent);
        users[uIdx].profile.driverSettings.rentAmount = Number(rent);
        localStorage.setItem('mock_users', JSON.stringify(users));
      }
      // Sync back to drivers
      const drivers = getMockRecords('drivers');
      const dIdx = drivers.findIndex(d => d._id === driverId || d._id?.toString() === driverId?.toString());
      if (dIdx !== -1) {
        if (!drivers[dIdx].profile) drivers[dIdx].profile = {};
        if (!drivers[dIdx].profile.driverSettings) drivers[dIdx].profile.driverSettings = {};
        drivers[dIdx].profile.dailyRent = Number(rent);
        drivers[dIdx].profile.driverSettings.rentAmount = Number(rent);
        localStorage.setItem('mock_drivers', JSON.stringify(drivers));
      }
    }
  }
}

export const deleteMockRecord = (key: string, id: string) => {
  if (typeof window === 'undefined') return
  const current = getMockRecords(key)
  const updated = current.filter(r => r._id !== id)
  localStorage.setItem(`mock_${key}`, JSON.stringify(updated))
  
  // Broadcast the deletion
  syncChannel?.postMessage({ type: 'delete', key, id })
}

export const mergeWithMock = (key: string, serverData: any, isDemo: boolean = false): any[] => {
  const safeServerData = Array.isArray(serverData) ? serverData : []

  // When live MongoDB Atlas is active (!isDemo), live database is the single authoritative source of truth.
  // Purge any obsolete browser mock records and NEVER re-inject stale localStorage data.
  if (!isDemo) {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(`mock_${key}`)
      } catch {}
    }
    if (key === 'drivers' || key === 'users') {
      const seen = new Set<string>()
      return safeServerData.filter(user => {
        if (!user || !user.username) return false
        const u = user.username.toLowerCase().trim()
        if (u === 'vinay_dobre' || u === 'aaryan_ver') return false
        if (seen.has(u)) return false
        seen.add(u)
        return true
      })
    }
    return safeServerData
  }

  const mockData = getMockRecords(key)
  
  // If demo data is hidden and server returned demo data, only return mocks
  if (isDemo && typeof window !== 'undefined' && localStorage.getItem('hide_demo_data') === 'true') {
    return mockData
  }

  // Merge by checking IDs to prevent duplicates if DB comes back online
  const serverIds = new Set(safeServerData.map(item => item._id))
  const uniqueMocks = mockData.filter(mock => !serverIds.has(mock._id))
  const merged = [...uniqueMocks, ...safeServerData]

  // SENIOR AUDIT: Deduplicate and merge by username for drivers or users
  if (key === 'drivers' || key === 'users') {
    const groupedByUsernames: Record<string, any[]> = {}
    
    merged.forEach(user => {
      if (!user.username) return
      const u = user.username.toLowerCase().trim()
      if (!groupedByUsernames[u]) groupedByUsernames[u] = []
      groupedByUsernames[u].push(user)
    })

    return Object.values(groupedByUsernames).map(list => {
      if (list.length === 1) return list[0]
      
      // Sort: keep authoritative database record first to preserve relations (loans, vehicles)
      const serverRef = safeServerData.find(s => list.some(item => item._id === s._id))
      const sortedList = [...list].sort((a, b) => {
        const isServerA = a._id === serverRef?._id ? 1 : 0
        const isServerB = b._id === serverRef?._id ? 1 : 0
        return isServerB - isServerA
      })

      const base = { ...sortedList[0] }
      if (!base.profile) base.profile = {}

      // Merge details from duplicate accounts
      for (let i = 1; i < sortedList.length; i++) {
        const other = sortedList[i]
        if (other.profile) {
          // Preserve the longer, more complete full name
          if (other.profile.name && (!base.profile.name || other.profile.name.length > base.profile.name.length)) {
            base.profile.name = other.profile.name
          }
          // Merge other properties optimistically
          base.profile = {
            ...other.profile,
            ...base.profile
          }
        }
      }
      return base
    })
  }

  // SENIOR AUDIT: Deduplicate and merge by registrationNumber for vehicles
  if (key === 'vehicles') {
    const groupedByReg: Record<string, any[]> = {}
    
    merged.forEach(vehicle => {
      if (!vehicle.registrationNumber) return
      const reg = vehicle.registrationNumber.toUpperCase().trim().replace(/[-\s]/g, '')
      if (!groupedByReg[reg]) groupedByReg[reg] = []
      groupedByReg[reg].push(vehicle)
    })

    return Object.values(groupedByReg).map(list => {
      if (list.length === 1) return list[0]
      
      // Sort: keep authoritative database record first to preserve relations
      const serverRef = safeServerData.find(s => list.some(item => item._id === s._id))
      const sortedList = [...list].sort((a, b) => {
        const isServerA = a._id === serverRef?._id ? 1 : 0
        const isServerB = b._id === serverRef?._id ? 1 : 0
        return isServerB - isServerA
      })

      const base = { ...sortedList[0] }
      // Merge other properties optimistically
      for (let i = 1; i < sortedList.length; i++) {
        const other = sortedList[i]
        if (other.driverId && !base.driverId) {
          base.driverId = other.driverId
        }
        if (other.dailyRent && !base.dailyRent) {
          base.dailyRent = other.dailyRent
        }
      }
      return base
    })
  }

  return merged
}

/**
 * Shared Financial Reconciler
 * Ensures loan totals are mathematically sound across all dashboards.
 */
export const reconcileLoan = (loan: any) => {
  if (!loan) return null
  
  const cleanNum = (val: any) => {
    if (typeof val === 'number') return val
    if (!val) return 0
    const parsed = Number(val.toString().replace(/[^0-9.]/g, ''))
    return isNaN(parsed) ? 0 : parsed
  }

  const loanAmount = cleanNum(loan.loanAmount)
  const totalPaid = cleanNum(loan.totalPaid)
  const monthlyEmi = cleanNum(loan.monthlyEmi)
  
  // Calculate EMI details
  let totalEmi = 0
  if (loan.firstEmiDate && loan.lastEmiDate) {
    const start = new Date(loan.firstEmiDate)
    const end = new Date(loan.lastEmiDate)
    totalEmi = Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1)
  }

  const roi = cleanNum(loan.roi) || 18
  const processingFeePercent = loan.processingFeePercent !== undefined ? cleanNum(loan.processingFeePercent) : 1
  const processingFee = loan.processingFee !== undefined ? cleanNum(loan.processingFee) : loanAmount * (processingFeePercent / 100)
  
  const totalRepaymentAmount = totalEmi > 0 && monthlyEmi > 0 
    ? totalEmi * monthlyEmi 
    : cleanNum(loan.totalRepaymentAmount) || loanAmount

  // SENIOR FIX: Always calculate remaining balance based on total expected repayment
  const remainingBalance = Math.max(0, totalRepaymentAmount - totalPaid)



  const paidEmis = monthlyEmi > 0 ? Math.floor(totalPaid / monthlyEmi) : 0
  const remainingEmis = Math.max(0, totalEmi - paidEmis)

  // Generate EMI Schedule
  const schedule = []
  if (loan.firstEmiDate && loan.lastEmiDate && monthlyEmi > 0) {
    let currentDate = new Date(loan.firstEmiDate)
    let cumulativePaid = totalPaid
    
    for (let i = 0; i < totalEmi; i++) {
      const isPaid = cumulativePaid >= monthlyEmi
      const paymentForThisEmi = isPaid ? monthlyEmi : cumulativePaid
      
      schedule.push({
        emiNumber: i + 1,
        dueDate: new Date(currentDate),
        amount: monthlyEmi,
        status: isPaid ? 'paid' : (cumulativePaid > 0 ? 'partial' : 'pending'),
        amountPaid: paymentForThisEmi
      })
      
      cumulativePaid = Math.max(0, cumulativePaid - monthlyEmi)
      currentDate.setMonth(currentDate.getMonth() + 1)
    }
  }

  return {
    ...loan,
    loanAmount,
    totalRepaymentAmount,
    totalPaid,
    monthlyEmi,
    remainingBalance,
    roi,
    processingFee,
    processingFeePercent,
    totalEmi,
    paidEmis,
    remainingEmis,
    schedule
  }
}

/**
 * Date Normalization Utility (Senior Auditor Fix)
 * Ensures all calculations anchor to 12:00:00 AM UTC to prevent timezone drifting.
 */
const getStartOfUTCDate = (date: Date = new Date()) => {
  const d = new Date(date)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

/**
 * Fleet Financial Reconciler (Hardened)
 * Calculates the current 'Main Balance' for a driver.
 */
export const reconcileFleetFinances = (driver: any, vehicle: any, payments: any[] = []) => {
  if (!driver && !vehicle) return { balance: 0, status: 'inactive', dues: 0, paid: 0 }
  
  const dailyRent = Number(vehicle?.dailyRent) || Number(driver?.dailyRent) || 0
  
  // Calculation anchor: 1st of current month (UTC Midnight)
  const now = new Date()
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const today = getStartOfUTCDate(now)
  
  // Calculate days passed since 1st of month
  const diffTime = Math.max(0, today.getTime() - startOfMonth.getTime())
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1 // Inclusive of today
  
  // Total expected rent for the current month so far (Capped at 28 days per month for the 2 days off logic)
  const payableDaysSoFar = Math.min(diffDays, 28)
  const expectedRent = payableDaysSoFar * dailyRent
  
  // Sum of payments in the current month
  const currentMonthPayments = payments.filter(p => {
    const pDate = new Date(p.date || p.createdAt)
    return pDate >= startOfMonth
  }).reduce((sum, p) => sum + (Number(p.amount) || Number(p.total) || 0), 0)

  // Arrears for current month
  const currentMonthBalance = currentMonthPayments - expectedRent

  // Carry-over simulation (Approximated based on all-time payments vs expected rent for all months)
  const allTimePayments = payments.reduce((sum, p) => sum + (Number(p.amount) || Number(p.total) || 0), 0)
  
  // To correctly calculate all-time main balance, we need to know when the vehicle was assigned.
  // Using a simplified calculation: if it's just this month, use expectedRent. Otherwise, approximate.
  const assignmentDate = vehicle?.createdAt ? new Date(vehicle.createdAt) : startOfMonth;
  const totalMonths = Math.max(1, (today.getFullYear() - assignmentDate.getFullYear()) * 12 + (today.getMonth() - assignmentDate.getMonth()) + 1);
  const totalExpectedRent = (Math.max(0, totalMonths - 1) * 28 * dailyRent) + expectedRent;
  
  const mainBalance = allTimePayments - totalExpectedRent 

  return {
    balance: currentMonthBalance,
    mainBalance: mainBalance,
    dues: expectedRent,
    paid: currentMonthPayments,
    dailyRent,
    status: vehicle?.status || 'active'
  }
}

/**
 * Historical Performance Engine (Hardened)
 */
export const calculateHistoricalPerformance = (userId: string, earnings: any[] = [], dailyRent: number = 0) => {
  const now = new Date()
  const today = getStartOfUTCDate(now)
  
  // Boundaries (UTC)
  const startOfDay = today
  const startOfWeek = new Date(today)
  startOfWeek.setUTCDate(today.getUTCDate() - today.getUTCDay())
  
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1))

  const filterAndSum = (startDate: Date) => {
    return earnings
      .filter(e => {
        const d = new Date(e.date || e.createdAt)
        return d >= startDate && (e.driverId === userId || e.driverId?.toString() === userId?.toString())
      })
      .reduce((sum, e) => sum + (Number(e.amount) || Number(e.total) || 0), 0)
  }

  const daysInMonthSoFar = Math.floor((today.getTime() - startOfMonth.getTime()) / (1000 * 60 * 60 * 24)) + 1
  const daysInYearSoFar = Math.floor((today.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1

  return {
    day: { paid: filterAndSum(startOfDay), due: dailyRent },
    week: { paid: filterAndSum(startOfWeek), due: dailyRent * (today.getUTCDay() + 1) },
    month: { paid: filterAndSum(startOfMonth), due: dailyRent * daysInMonthSoFar },
    year: { paid: filterAndSum(startOfYear), due: dailyRent * daysInYearSoFar },
    totalPaid: earnings
      .filter(e => e.driverId === userId || e.driverId?.toString() === userId?.toString())
      .reduce((sum, e) => sum + (Number(e.amount) || Number(e.total) || 0), 0)
  }
}

