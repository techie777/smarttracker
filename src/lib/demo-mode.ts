// Demo mode data for UI preview without database
export const demoUsers = [
  {
    _id: '1',
    username: 'admin',
    role: 'admin',
    profile: {
      name: 'System Administrator',
      email: 'admin@masteradmin.com'
    }
  },
  {
    _id: 'rocky_id',
    username: 'rocky_bundela',
    role: 'driver',
    profile: {
      name: 'Rocky',
      phone: '9685232340',
      email: 'rockybundela7@gmail.com',
      dailyTarget: 500,
      dailyRent: 500,
      city: 'Indore',
      status: 'active'
    }
  },
  {
    _id: 'raju_id',
    username: 'raju_bundela',
    role: 'driver',
    profile: {
      name: 'Raju',
      phone: '9669668709',
      email: '',
      dailyTarget: 500,
      dailyRent: 500,
      city: 'Indore',
      status: 'active'
    }
  },
  {
    _id: 'vinay_id',
    username: 'vinay_dobre',
    role: 'driver',
    profile: {
      name: 'Vinay Dobre',
      phone: '8305677557',
      email: '',
      dailyTarget: 2000,
      dailyRent: 465,
      city: 'Indore',
      status: 'active'
    }
  },
  {
    _id: '6b09477b51929ef0a8c2190d',
    username: 'jitendra',
    role: 'driver',
    profile: {
      name: 'Jitendra Goswami',
      phone: '+91 7909565772',
      email: 'driver@fleet.in',
      dailyTarget: 2000,
      dailyRent: 465,
      city: 'Indore',
      status: 'active',
      assignedVehicle: 'Hyundai Aura',
      assignedVehicleReg: 'MP09BH7647',
      assignedAsset: 'Hyundai Aura (MP09BH7647)'
    }
  }
]

export const demoLoans = [
  {
    _id: '1',
    loanAmount: 500000,
    agreementNumber: 'LOAN001',
    startDate: '2024-01-01',
    firstEmiDate: '2024-02-01',
    lastEmiDate: '2026-01-01',
    monthlyEmi: 25000,
    totalPaid: 150000,
    remainingBalance: 350000,
    createdBy: '1',
    createdAt: '2024-01-01'
  },
  {
    _id: '2',
    driverId: 'vinay_id', // Vinay
    loanAmount: 140000,
    agreementNumber: 'LOAN-VINAY-001',
    startDate: '2025-08-01',
    firstEmiDate: '2025-09-10',
    lastEmiDate: '2028-08-10',
    monthlyEmi: 6000,
    roi: 18,
    processingFeePercent: 1,
    totalRepaymentAmount: 216000,
    totalPaid: 54000, // Paid till 10-05-2026 (9 months)
    remainingBalance: 86000,
    createdBy: '1',
    createdAt: '2025-08-01'
  }
]

export const demoVehicles = [
  {
    _id: 'v1',
    type: 'bike',
    registrationNumber: 'MP09DP5460',
    make: 'Ola',
    model: 'S1X',
    driverId: 'rocky_id',
    driver: demoUsers[1],
    documents: [
      { type: 'RC', url: '#', expiryDate: '2030-01-01' },
      { type: 'Insurance', url: '#', expiryDate: '2027-01-01' },
      { type: 'Permit', url: '#', expiryDate: '2027-01-01' },
      { type: 'PUC', url: '#', expiryDate: '2026-12-01' }
    ],
    rcDocFront: '#',
    insuranceDoc: '#',
    permitDoc: '#',
    fitnessDoc: '#',
    photoUrl: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&q=80&w=800',
    earningModel: 'rental',
    dailyRent: 500,
    createdAt: '2024-01-01'
  },
  {
    _id: 'v2',
    type: 'bike',
    registrationNumber: 'MP09DS7885',
    make: 'TVS',
    model: 'iQube',
    driverId: 'raju_id',
    driver: demoUsers[2],
    documents: [
      { type: 'RC', url: '#', expiryDate: '2030-01-01' },
      { type: 'Insurance', url: '#', expiryDate: '2027-01-01' },
      { type: 'Permit', url: '#', expiryDate: '2027-01-01' },
      { type: 'PUC', url: '#', expiryDate: '2026-12-01' }
    ],
    rcDocFront: '#',
    insuranceDoc: '#',
    permitDoc: '#',
    fitnessDoc: '#',
    photoUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&q=80&w=800',
    earningModel: 'rental',
    dailyRent: 500,
    createdAt: '2024-01-01'
  },
  {
    _id: 'v3',
    type: 'cab',
    registrationNumber: 'MP09DS6685',
    make: 'Maruti Suzuki',
    model: 'Swift Dzire',
    driverId: 'vinay_id',
    driver: demoUsers[3],
    documents: [
      { type: 'RC', url: '#', expiryDate: '2030-01-01' },
      { type: 'Insurance', url: '#', expiryDate: '2027-01-01' },
      { type: 'Permit', url: '#', expiryDate: '2027-01-01' },
      { type: 'PUC', url: '#', expiryDate: '2026-12-01' }
    ],
    rcDocFront: '#',
    insuranceDoc: '#',
    permitDoc: '#',
    fitnessDoc: '#',
    photoUrl: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&q=80&w=800',
    earningModel: 'rental',
    dailyRent: 465,
    createdAt: '2024-01-01'
  },
  {
    _id: 'v4',
    type: 'cab',
    registrationNumber: 'MP09BH7647',
    make: 'Hyundai',
    model: 'Aura',
    driverId: '6b09477b51929ef0a8c2190d',
    driver: demoUsers[4],
    documents: [
      { type: 'RC', url: '#', expiryDate: '2030-01-01' },
      { type: 'Insurance', url: '#', expiryDate: '2027-01-01' },
      { type: 'Permit', url: '#', expiryDate: '2027-01-01' },
      { type: 'PUC', url: '#', expiryDate: '2026-12-01' }
    ],
    rcDocFront: '#',
    insuranceDoc: '#',
    permitDoc: '#',
    fitnessDoc: '#',
    photoUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=800',
    earningModel: 'rental',
    dailyRent: 465,
    createdAt: '2024-01-01'
  }

]

export const demoDocuments = [
  {
    _id: '1',
    name: 'RC Book - Swift Dzire',
    category: 'Vehicle Documents',
    type: 'application/pdf',
    size: 1024000,
    url: '#',
    uploadedBy: '1',
    createdAt: '2024-01-01'
  }
]

export const demoDailyLogs = [
  {
    _id: 'log_dzire_1',
    vehiclePlate: 'MP09DS6685',
    vehicleModel: 'Maruti Suzuki Swift Dzire',
    vehicleId: 'v3',
    driverId: 'vinay_id',
    driverName: 'Vinay Dobre',
    date: '2026-11-27',
    startKm: 72450,
    endKm: 72642,
    totalKm: 192,
    earnings: {
      rapido: 420,
      ola: 1150,
      uber: 980,
      offline: 450,
      total: 3000
    },
    screenshots: {
      rapido: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
      ola: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
      uber: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=600',
      general: ['https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600']
    },
    expenses: {
      cng: 680,
      puncture: 100,
      maintenance: 0,
      toll: 80,
      other: 50,
      otherNote: 'Tyre air & tea',
      total: 910
    },
    dailyTarget: 2000,
    dailyRent: 465,
    netProfit: 2090,
    netAfterRent: 1390,
    profitPerKm: 10.88,
    targetAchieved: true,
    status: 'verified',
    notes: 'Good revenue day in peak evening hours.',
    createdAt: '2026-11-27T10:30:00Z'
  },
  {
    _id: 'log_dzire_2',
    vehiclePlate: 'MP09DS6685',
    vehicleModel: 'Maruti Suzuki Swift Dzire',
    vehicleId: 'v3',
    driverId: 'vinay_id',
    driverName: 'Vinay Dobre',
    date: '2026-11-26',
    startKm: 72240,
    endKm: 72450,
    totalKm: 210,
    earnings: {
      rapido: 650,
      ola: 1300,
      uber: 1100,
      offline: 300,
      total: 3350
    },
    screenshots: {
      ola: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
      uber: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=600'
    },
    expenses: {
      cng: 740,
      puncture: 0,
      maintenance: 150,
      toll: 120,
      other: 0,
      otherNote: 'Coolant top-up',
      total: 1010
    },
    dailyTarget: 2000,
    dailyRent: 465,
    netProfit: 2340,
    netAfterRent: 1640,
    profitPerKm: 11.14,
    targetAchieved: true,
    status: 'verified',
    notes: 'Airport round trips completed.',
    createdAt: '2026-11-26T18:00:00Z'
  },
  {
    _id: 'log_aura_1',
    vehiclePlate: 'MP09BH7647',
    vehicleModel: 'Hyundai Aura',
    vehicleId: 'v4',
    driverId: '6b09477b51929ef0a8c2190d',
    driverName: 'Jitendra Goswami',
    date: '2026-11-27',
    startKm: 54120,
    endKm: 54305,
    totalKm: 185,
    earnings: {
      rapido: 350,
      ola: 980,
      uber: 1250,
      offline: 500,
      total: 3080
    },
    screenshots: {
      uber: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=600',
      rapido: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600'
    },
    expenses: {
      cng: 650,
      puncture: 0,
      maintenance: 200,
      toll: 60,
      other: 0,
      otherNote: 'Wiper replacement',
      total: 910
    },
    dailyTarget: 2000,
    dailyRent: 465,
    netProfit: 2170,
    netAfterRent: 1470,
    profitPerKm: 11.73,
    targetAchieved: true,
    status: 'submitted',
    notes: 'Smooth operation across bypass and Super Corridor.',
    createdAt: '2026-11-27T11:00:00Z'
  }
]

export const demoChallans = [
  {
    _id: 'ch_1',
    vehiclePlate: 'MP09DS6685',
    vehicleModel: 'Maruti Suzuki Swift Dzire',
    challanNumber: 'MP09-2026-88419',
    date: '2026-11-15',
    violation: 'Red Light Jump (RLVD)',
    location: 'Bhawarkua Square, Indore',
    amount: 500,
    status: 'pending',
    driverName: 'Vinay Dobre',
    driverId: 'vinay_id',
    challanDocument: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=600',
    notes: 'Automated camera violation at Bhawarkua signal.',
    createdAt: '2026-11-15T14:20:00Z'
  },
  {
    _id: 'ch_2',
    vehiclePlate: 'MP09DS6685',
    vehicleModel: 'Maruti Suzuki Swift Dzire',
    challanNumber: 'MP09-2026-55102',
    date: '2026-10-02',
    violation: 'Driving Without Seatbelt',
    location: 'Vijay Nagar Square, Indore',
    amount: 500,
    status: 'paid',
    driverName: 'Vinay Dobre',
    driverId: 'vinay_id',
    paymentReceipt: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
    paidAt: '2026-10-05',
    paymentMode: 'Online Parivahan Portal',
    notes: 'Paid online via Parivahan e-challan gateway.',
    createdAt: '2026-10-02T11:15:00Z'
  },
  {
    _id: 'ch_3',
    vehiclePlate: 'MP09BH7647',
    vehicleModel: 'Hyundai Aura',
    challanNumber: 'MP09-2026-90214',
    date: '2026-11-20',
    violation: 'Improper / No Parking Zone',
    location: 'Regal Square, MG Road, Indore',
    amount: 1000,
    status: 'pending',
    driverName: 'Jitendra Goswami',
    driverId: '6b09477b51929ef0a8c2190d',
    challanDocument: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=600',
    notes: 'Parked near bus stop during pickup wait.',
    createdAt: '2026-11-20T16:45:00Z'
  }
]


