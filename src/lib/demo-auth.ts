import { generateMockId } from './mock-id'
import { demoUsers } from './demo-mode'

export type UserRole = 'admin' | 'cab_vendor' | 'milk_vendor' | 'home' | 'driver'

export interface DemoCredential {
  username: string
  password: string
  role: UserRole
  name: string
  title?: string
  assignedVehicle?: string
  assignedVehicleReg?: string
}

// 4 Role Types: Admin, Cab Vendor, Milk Vendor, Home
export const demoCredentials: Record<string, DemoCredential> = {
  // 1. Master Admin
  admin: {
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    name: 'Master Administrator',
    title: 'Full System Access',
  },

  // 2. Cab Vendors (Drivers)
  vinay: {
    username: 'vinay',
    password: 'driver123',
    role: 'cab_vendor',
    name: 'Vinay Dobre',
    title: 'Swift Dzire Cab Partner',
    assignedVehicle: 'Maruti Suzuki Swift Dzire',
    assignedVehicleReg: 'MP09DS6685',
  },
  vinay_dobre: {
    username: 'vinay_dobre',
    password: 'Vinay@#7557',
    role: 'cab_vendor',
    name: 'Vinay Dobre',
    title: 'Swift Dzire Cab Partner',
    assignedVehicle: 'Maruti Suzuki Swift Dzire',
    assignedVehicleReg: 'MP09DS6685',
  },
  aaryan: {
    username: 'aaryan',
    password: 'driver123',
    role: 'cab_vendor',
    name: 'Aaryan Vernekar',
    title: 'Hyundai Aura Cab Partner',
    assignedVehicle: 'Hyundai Aura',
    assignedVehicleReg: 'MP09BH7647',
  },
  aaryan_ver: {
    username: 'aaryan_ver',
    password: 'Aaryan@#777',
    role: 'cab_vendor',
    name: 'Aaryan Vernekar',
    title: 'Hyundai Aura Cab Partner',
    assignedVehicle: 'Hyundai Aura',
    assignedVehicleReg: 'MP09BH7647',
  },

  // 3. Milk Vendor (Dairy Partner)
  sorabh: {
    username: 'sorabh',
    password: 'milk123',
    role: 'milk_vendor',
    name: 'Sorabh Singh Parmar',
    title: 'Dairy Farm Operations Manager',
    assignedVehicle: 'Dairy Herd (2 Buffaloes + 2 Calves)',
  },

  // 4. Home (Family & Personal)
  home: {
    username: 'home',
    password: 'home123',
    role: 'home',
    name: 'Family Administrator',
    title: 'Home & Family Document Management',
  },
}

export function verifyDemoCredentials(username: string, password: string, expectedRole?: string) {
  const normalizedUser = username.trim().toLowerCase()
  
  // 1. Direct match in demoCredentials
  const cred = Object.values(demoCredentials).find(
    c => c.username.toLowerCase() === normalizedUser
  )
  
  if (cred) {
    // Check password
    if (cred.password !== password) {
      return null
    }

    // Strict Role Validation Check (Only for valid credentials of an existing user)
    if (expectedRole && cred.role !== expectedRole) {
      throw new Error(`ROLE_MISMATCH:${cred.role}`)
    }

    const existingDemoUser = demoUsers.find(u => u.username.toLowerCase() === cred.username.toLowerCase())
    return {
      id: existingDemoUser?._id || generateMockId(cred.username),
      username: cred.username,
      role: cred.role,
      name: cred.name,
      assignedVehicle: cred.assignedVehicle,
      assignedVehicleReg: cred.assignedVehicleReg,
    }
  }

  // 2. Map directly to demoUsers
  const existingDemoUser = demoUsers.find(u => u.username.toLowerCase() === normalizedUser)
  if (existingDemoUser) {
    if ((existingDemoUser as any).profile?.status === 'paused' || (existingDemoUser as any).status === 'paused') {
      throw new Error('Contact system administrator')
    }

    const userPass = (existingDemoUser as any).password || 'driver123'
    if (userPass !== password) {
      return null
    }

    const actualRole = existingDemoUser.role === 'driver' ? 'cab_vendor' : existingDemoUser.role
    if (expectedRole && actualRole !== expectedRole) {
      throw new Error(`ROLE_MISMATCH:${actualRole}`)
    }

    return {
      id: existingDemoUser._id,
      username: existingDemoUser.username,
      role: actualRole,
      name: existingDemoUser.profile?.name || existingDemoUser.username
    }
  }

  // 3. User does NOT exist in registered system
  return null
}
