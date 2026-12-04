export interface Person {
  _id?: string;
  name: string;
  relationship: string;
  avatar?: string;
  createdAt?: string;
}

export interface Document {
  _id?: string;
  name: string;
  category: string;
  type?: string;
  size?: number;
  url?: string;
  frontImageUrl?: string;
  backImageUrl?: string;
  personId?: string;
  uploadedBy?: string;
  createdAt?: string;
}

export interface Loan {
  _id?: string;
  agreementNumber: string;
  loanAmount: number;
  loanProvider?: string;
  disbursementDate?: Date;
  firstEmiDate: Date;
  lastEmiDate: Date;
  monthlyEmi: number;
  totalPaid: number;
  remainingBalance: number;
  totalEmi?: number;
  paidEmis?: number;
  remainingEmis?: number;
  foreclosureCharges?: number;
  partPaymentOption?: boolean;
  status?: 'active' | 'completed';
  createdBy?: string;
  createdAt?: Date;
  startDate?: Date;
  roi?: number;
  processingFee?: number;
  processingFeePercent?: number;
  totalRepaymentAmount?: number;
  schedule?: any[];
  driverId?: string;
  driver?: any;
}

export interface DailyLog {
  _id?: string;
  vehiclePlate: string; // e.g. MP09DS6685, MP09BH7647
  vehicleModel?: string; // e.g. Swift Dzire, Hyundai Aura
  vehicleId?: string;
  driverId?: string;
  driverName: string;
  date: string; // YYYY-MM-DD
  startKm: number;
  endKm: number;
  totalKm: number;
  earnings: {
    rapido: number;
    ola: number;
    uber: number;
    offline: number;
    total: number;
  };
  screenshots?: {
    rapido?: string;
    ola?: string;
    uber?: string;
    general?: string[];
  };
  expenses: {
    cng: number;
    puncture: number;
    maintenance: number;
    toll: number;
    driverPass?: number;
    other: number;
    otherNote?: string;
    total: number;
  };
  dailyTarget?: number;
  dailyRent?: number;
  netProfit: number; // earnings.total - expenses.total
  netAfterRent?: number; // netProfit - dailyRent
  profitPerKm?: number;
  targetAchieved?: boolean;
  isOffDuty?: boolean;
  offDutyReason?: string;
  workingSeconds?: number;
  workingMinutes?: number;
  workingHours?: number;
  workingDurationLabel?: string;
  dutyStartTime?: string;
  dutyEndTime?: string;
  dutySessions?: { start: string; stop: string; durationSeconds: number; autoStopped?: boolean }[];
  autoStoppedAtMidnight?: boolean;
  status?: 'submitted' | 'verified' | 'flagged' | 'off_duty' | 'holiday' | 'in_progress';
  notes?: string;
  createdAt?: string | Date;
}

export interface Challan {
  _id?: string;
  vehiclePlate: string; // e.g. MP09DS6685, MP09BH7647
  vehicleModel?: string;
  challanNumber: string;
  date: string; // YYYY-MM-DD
  violation: string; // e.g. Over Speeding, Red Light, No Helmet/Belt
  location: string; // e.g. Vijay Nagar, Bhawarkua
  amount: number;
  status: 'pending' | 'paid' | 'disputed';
  driverName?: string;
  driverId?: string;
  challanDocument?: string; // Notice or photo
  paymentReceipt?: string;
  paidAt?: string;
  paymentMode?: string;
  notes?: string;
  createdAt?: string | Date;
}

