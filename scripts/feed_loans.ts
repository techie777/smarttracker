import { MongoClient } from 'mongodb';

// Load environment variables manually or rely on tsx
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("Please provide MONGODB_URI");
  process.exit(1);
}

const client = new MongoClient(uri);

const loansToInsert = [
  {
    loanProvider: "Navi Finserv",
    loanAmount: 680000,
    monthlyEmi: 19600,
    tenureMonths: 43,
    disbursementDate: new Date("2023-06-07"),
    agreementNumber: "010002524871",
    firstEmiDate: new Date("2023-07-16"),
    lastEmiDate: new Date("2027-01-16"),
    paidEmis: 36,
    totalPaid: 36 * 19600,
    remainingBalance: (43 * 19600) - (36 * 19600), // Note: using total EMI expected minus paid
    processingFee: 0,
    foreclosureCharges: 0,
    roi: 12,
    status: "active",
    createdAt: new Date(),
    partPaymentOption: false
  },
  {
    loanProvider: "ICICI",
    loanAmount: 300000,
    monthlyEmi: 7500,
    tenureMonths: 60,
    roi: 15.49,
    processingFee: 3000,
    firstEmiDate: new Date("2022-10-03"),
    lastEmiDate: new Date("2027-09-03"),
    // Calculate paid EMIs from Oct 2022 to June 2026? 
    // The user didn't specify paid EMIs for ICICI, so I'll estimate based on dates.
    // Let's assume paid EMIs up to June 2026. Oct 2022 to May 2026 is 44 months.
    paidEmis: 44,
    totalPaid: 44 * 7500,
    remainingBalance: (60 * 7500) - (44 * 7500),
    agreementNumber: "ICICI-001",
    status: "active",
    createdAt: new Date(),
    partPaymentOption: false
  },
  {
    loanProvider: "Kotak Bank",
    loanAmount: 205000,
    monthlyEmi: 6984,
    disbursementDate: new Date("2026-03-01"),
    firstEmiDate: new Date("2026-04-01"), // Approximate first EMI date
    lastEmiDate: new Date("2029-03-02"), // Maturity date
    tenureMonths: 36,
    paidEmis: 3,
    totalPaid: 3 * 6984,
    remainingBalance: 33 * 6984,
    agreementNumber: "SPLN100258522",
    status: "active",
    createdAt: new Date(),
    partPaymentOption: false
  },
  {
    loanProvider: "HDFC Bank Jumboloan",
    loanAmount: 115000,
    monthlyEmi: 3021.62,
    roi: 11.88,
    // Tenure remaining: 9 months.
    // "Total outstanding 25895.89"
    // Let's calculate total EMIs. If outstanding is 25895.89 and remaining tenure is 9.
    remainingBalance: 25895.89,
    remainingEmis: 9,
    agreementNumber: "HDFC-JUMBO-001",
    status: "active",
    createdAt: new Date(),
    partPaymentOption: false
  },
  {
    loanProvider: "Yes Bank Express Loan",
    loanAmount: 125000,
    monthlyEmi: 4000,
    tenureMonths: 48,
    paidEmis: 1,
    remainingEmis: 47,
    firstEmiDate: new Date("2026-06-09"),
    lastEmiDate: new Date(new Date("2026-06-09").setMonth(new Date("2026-06-09").getMonth() + 47)),
    totalPaid: 1 * 4000,
    remainingBalance: 47 * 4000,
    agreementNumber: "YES-EXP-001",
    status: "active",
    createdAt: new Date(),
    partPaymentOption: false
  }
];

async function main() {
  try {
    await client.connect();
    const db = client.db('smarttracker');
    
    // Insert loans
    const result = await db.collection('loans').insertMany(loansToInsert);
    console.log(`Inserted ${result.insertedCount} loans!`);
    
    // Bump Sync Pulse
    await db.collection('system').updateOne(
        { _id: 'sync_pulse' as any },
        { $inc: { version: 1 }, $set: { updatedAt: new Date() } },
        { upsert: true }
    );
    console.log("Bumped sync pulse.");
    
  } catch (error) {
    console.error("Error inserting loans:", error);
  } finally {
    await client.close();
  }
}

main();
