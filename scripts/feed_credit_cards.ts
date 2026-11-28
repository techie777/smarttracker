import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("Please provide MONGODB_URI");
  process.exit(1);
}

const client = new MongoClient(uri);

// Data mapping:
// AMAZON PAY ICICI	29TH	10TH	LIFETIME FREE
// ICICI CORAL		5TH	20TH	LIFETIME FREE		
// ...

const rawData = `AMAZON PAY ICICI	29	10	LIFETIME FREE
ICICI CORAL	5	20	LIFETIME FREE
SBI CARD SIMPLY SAVE	13	3	LIFETIME FREE
SBI CARD SIMPLY CLICK	13	3	LIFETIME FREE
DBS BAJAJ FINSERV	16	6	499+GST
INDUSIND BANK	6	18	LIFETIME FREE
YES BANK FIN BOOSTER	20	10	LIFETIME FREE
HDFC MILLENNIA	13	3	1000+GST
KOTAK MYNTRA	18	2	LIFETIME FREE
IDFC FIRST MILLENNIA	22	9	LIFETIME FREE
ONECARD BOB	23	3	LIFETIME FREE
RBLBANK SHOPRITE	27	10	LIFETIME FREE
CSB BANK EDGE	17	1	LIFETIME FREE
FLIPKART AXIS BANK	17	6	LIFETIME FREE
TATA NEWCARD+ BY HDFC	13	3	LIFETIME FREE
SCAPIA BY FEDERAL BANK	3	22	LIFETIME FREE`;

async function main() {
  try {
    await client.connect();
    const db = client.db('smarttracker');
    
    const lines = rawData.split('\n').map(l => l.trim()).filter(Boolean);
    const cardsToInsert = lines.map(line => {
      const parts = line.split('\t');
      return {
        cardName: parts[0],
        bankName: parts[0].split(' ')[0] || 'Unknown', // basic guess for bank name
        statementDate: Number(parts[1]),
        dueDate: Number(parts[2]),
        annualCharges: parts[3],
        creditLimit: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    });
    
    const result = await db.collection('credit_cards').insertMany(cardsToInsert);
    console.log(`Inserted ${result.insertedCount} credit cards!`);
    
    await db.collection('system').updateOne(
        { _id: 'sync_pulse' as any },
        { $inc: { version: 1 }, $set: { updatedAt: new Date() } },
        { upsert: true }
    );
    console.log("Bumped sync pulse.");
    
  } catch (error) {
    console.error("Error inserting credit cards:", error);
  } finally {
    await client.close();
  }
}

main();
