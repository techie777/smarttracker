import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("Please provide MONGODB_URI");
  process.exit(1);
}

const client = new MongoClient(uri);

async function main() {
  try {
    await client.connect();
    const db = client.db('smarttracker');
    
    // HDFC Jumbo Loan details
    // Monthly EMI = 3021.62
    // Tenure = 48 months (derived from ROI 11.88% and EMI/Principal)
    // Remaining tenure = 9 months
    // Paid EMIs = 48 - 9 = 39 months
    // Total Paid = 39 * 3021.62 = 117843.18
    
    const monthlyEmi = 3021.62;
    const totalEmi = 48;
    const remainingEmi = 9;
    const paidEmis = 39;
    const totalPaid = paidEmis * monthlyEmi; // 117843.18
    
    // Expected remaining balance based on pure EMI calculation = 9 * 3021.62 = 27194.58
    // But the user stated "Total outstanding is 25895.89" which refers to principal outstanding.
    // In our system, remainingBalance is often Total Repayment - Total Paid.
    
    const result = await db.collection('loans').updateOne(
        { agreementNumber: "HDFC-JUMBO-001" },
        {
            $set: {
                tenureMonths: totalEmi,
                paidEmis: paidEmis,
                totalPaid: totalPaid,
                remainingEmis: remainingEmi,
                // Optional: First EMI Date based on backdating 39 months from June 2026
                // June 2026 - 39 months = March 2023
                firstEmiDate: new Date("2023-03-01"),
                lastEmiDate: new Date("2027-02-01"),
            }
        }
    );
    
    console.log(`Matched ${result.matchedCount}, Updated ${result.modifiedCount} HDFC loan.`);
    
    // Bump Sync Pulse
    await db.collection('system').updateOne(
        { _id: 'sync_pulse' as any },
        { $inc: { version: 1 }, $set: { updatedAt: new Date() } },
        { upsert: true }
    );
    console.log("Bumped sync pulse.");
    
  } catch (error) {
    console.error("Error updating loan:", error);
  } finally {
    await client.close();
  }
}

main();
