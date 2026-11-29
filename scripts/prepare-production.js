const bcrypt = require('bcryptjs');
const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set in .env.local');
    process.exit(1);
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('smarttracker');
    console.log('✅ Connected to MongoDB Atlas: smarttracker\n');

    // ==========================================
    // 1. RESET DUMMY DATA IN OPERATIONAL VERTICALS
    // ==========================================
    console.log('--- 1. Resetting Dummy Logs for Production ---');

    // Dairy logs: Clear dummy test entries
    const dairyDel = await db.collection('dairy_logs').deleteMany({});
    console.log(`🧹 dairy_logs: Deleted ${dairyDel.deletedCount} dummy logs. Ready for Sorabh to log live milk & feed!`);

    // Home expenses: Clear dummy test entries
    const expDel = await db.collection('home_expenses').deleteMany({});
    console.log(`🧹 home_expenses: Deleted ${expDel.deletedCount} dummy records. Ready for family to log live expenses!`);

    // Cab daily logs: Clear dummy runs
    const cabLogsDel = await db.collection('daily_logs').deleteMany({});
    console.log(`🧹 daily_logs: Deleted ${cabLogsDel.deletedCount} dummy shift records. Ready for Vinay & Aaryan!`);

    // Rent collections: Clear dummy collections
    const colDel = await db.collection('collections').deleteMany({});
    console.log(`🧹 collections: Deleted ${colDel.deletedCount} dummy rent records.`);

    // Earnings: Clear dummy earnings/rent payment records
    const earnDel = await db.collection('earnings').deleteMany({});
    console.log(`🧹 earnings: Deleted ${earnDel.deletedCount} dummy earning/rent records.`);

    // Traffic Challans: Clear dummy challans
    const chalDel = await db.collection('challans').deleteMany({});
    console.log(`🧹 challans: Deleted ${chalDel.deletedCount} dummy traffic challans.`);

    // Delete duplicate / alt users
    const dupUsersDel = await db.collection('users').deleteMany({
      username: { $in: ['vinay_dobre', 'aaryan_ver'] }
    });
    console.log(`🧹 users: Deleted ${dupUsersDel.deletedCount} duplicate alt accounts (vinay_dobre, aaryan_ver).`);

    // Family Documents: Reset photos to null and status to 'pending' so family can upload real documents
    await db.collection('family_documents').updateMany(
      {},
      {
        $set: {
          photoBase64: null,
          photoUrl: null,
          status: 'pending',
          updatedAt: new Date()
        }
      }
    );
    console.log('🧹 family_documents: Cleared dummy photos; 13 document slots are ready for real uploads!');

    // ==========================================
    // 2. PRODUCTION USERS & PASSWORDS SETUP
    // ==========================================
    console.log('\n--- 2. Setting Up Production Vendor Accounts & Passwords ---');

    const productionAccounts = [
      {
        username: 'admin',
        password: 'admin123',
        name: 'Master Administrator',
        role: 'admin',
        phone: '+91 99999 00000',
        assignedAsset: 'संपूर्ण सिस्टम (All Fleet, Dairy, Finance & Vault)',
        status: 'active'
      },
      {
        username: 'vinay',
        password: 'driver123',
        name: 'Vinay Dobre',
        role: 'cab_vendor',
        phone: '+91 8305677557',
        assignedVehicle: 'Maruti Suzuki Swift Dzire',
        assignedVehicleReg: 'MP09DS6685',
        assignedAsset: 'Swift Dzire (MP09DS6685)',
        status: 'active'
      },
      {
        username: 'aaryan',
        password: 'driver123',
        name: 'Aaryan Vernekar',
        role: 'cab_vendor',
        phone: '+91 98262 22222',
        assignedVehicle: 'Hyundai Aura',
        assignedVehicleReg: 'MP09BH7647',
        assignedAsset: 'Hyundai Aura (MP09BH7647)',
        status: 'active'
      },
      {
        username: 'sorabh',
        password: 'milk123',
        name: 'सौरभ सिंह परमार',
        role: 'milk_vendor',
        phone: '+91 98260 00000',
        assignedAsset: 'डेयरी फार्म (2 भैंस + 2 कटड़ी - 50/50 पार्टनरशिप)',
        status: 'active'
      },
      {
        username: 'home',
        password: 'home123',
        name: 'Family Administrator',
        role: 'home',
        phone: '+91 98263 33333',
        assignedAsset: 'घरेलू खर्च व डिजिटल लॉकर',
        status: 'active'
      }
    ];

    for (const acc of productionAccounts) {
      const hashedPassword = await bcrypt.hash(acc.password, 10);
      await db.collection('users').updateOne(
        { username: acc.username },
        {
          $set: {
            username: acc.username,
            password: hashedPassword,
            role: acc.role,
            status: acc.status,
            profile: {
              name: acc.name,
              phone: acc.phone,
              assignedVehicle: acc.assignedVehicle || '',
              assignedVehicleReg: acc.assignedVehicleReg || '',
              assignedAsset: acc.assignedAsset || '',
              status: acc.status,
              currentPassword: acc.password // Visible to Master Admin in /dashboard/roles
            },
            updatedAt: new Date()
          }
        },
        { upsert: true }
      );
      console.log(`✅ Production Account Ready: [${acc.role.toUpperCase()}] ${acc.username} | Password: ${acc.password} | Name: ${acc.name}`);
    }

    // ==========================================
    // 3. VERIFICATION
    // ==========================================
    console.log('\n--- 3. Verifying Authentication ---');
    const users = await db.collection('users').find({}).toArray();
    for (const u of users) {
      const currentPass = u.profile?.currentPassword || 'UNKNOWN';
      const isMatch = bcrypt.compareSync(currentPass, u.password);
      console.log(`User: ${u.username.padEnd(10)} | Role: ${(u.role || '').padEnd(12)} | Pass: ${currentPass.padEnd(12)} | Bcrypt Valid: ${isMatch ? '✅ YES' : '❌ NO'}`);
    }

    console.log('\n🎉 ALL VERTICALS ARE NOW CLEAN, PRODUCTION-READY, AND ATLAS-CONNECTED!');

  } catch (err) {
    console.error('Fatal Error:', err);
  } finally {
    await client.close();
  }
}

run();
