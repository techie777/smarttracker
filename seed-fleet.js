const { MongoClient, ObjectId } = require('mongodb');

async function seed() {
    const uri = "mongodb://localhost:27017/smarttracker"; // Assuming default or what's in .env
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db('smarttracker');

        const riders = [
            {
                _id: new ObjectId(),
                username: 'vinay_rider',
                password: 'password123',
                role: 'driver',
                profile: {
                    name: 'Vinay',
                    phone: '9876543210',
                    dailyRent: 700,
                    status: 'active'
                },
                createdAt: new Date()
            },
            {
                _id: new ObjectId(),
                username: 'aaryan_rider',
                password: 'password123',
                role: 'driver',
                profile: {
                    name: 'Aaryan',
                    phone: '9876543211',
                    dailyRent: 700,
                    status: 'active'
                },
                createdAt: new Date()
            },
            {
                _id: new ObjectId(),
                username: 'shishupal_rider',
                password: 'password123',
                role: 'driver',
                profile: {
                    name: 'Shishupal Singh',
                    phone: '9876543212',
                    dailyRent: 500,
                    status: 'active'
                },
                createdAt: new Date()
            },
            {
                _id: new ObjectId(),
                username: 'raju_brother',
                password: 'password123',
                role: 'driver',
                profile: {
                    name: 'Raju brother',
                    phone: '9876543213',
                    dailyRent: 500,
                    status: 'active'
                },
                createdAt: new Date()
            }
        ];

        const vehicles = [
            {
                _id: new ObjectId(),
                make: 'Suzuki',
                model: 'Swift Dzire',
                plateNumber: 'MP09DS6685',
                type: 'car',
                status: 'active',
                driverId: riders[0]._id,
                dailyRent: 700,
                createdAt: new Date()
            },
            {
                _id: new ObjectId(),
                make: 'Hyundai',
                model: 'Aura',
                plateNumber: 'MP09BH7647',
                type: 'car',
                status: 'active',
                driverId: riders[1]._id,
                dailyRent: 700,
                createdAt: new Date()
            },
            {
                _id: new ObjectId(),
                make: 'Ola',
                model: 'S1x',
                plateNumber: 'MP09DP5460',
                type: 'ev',
                status: 'active',
                driverId: riders[2]._id,
                dailyRent: 500,
                createdAt: new Date()
            },
            {
                _id: new ObjectId(),
                make: 'TVS',
                model: 'iqube',
                plateNumber: 'MP09DS6885',
                type: 'ev',
                status: 'active',
                driverId: riders[3]._id,
                dailyRent: 500,
                createdAt: new Date()
            }
        ];

        // Insert Riders
        for (const rider of riders) {
            await db.collection('users').updateOne(
                { "profile.name": rider.profile.name },
                { $setOnInsert: rider },
                { upsert: true }
            );
            console.log(`Ensured rider: ${rider.profile.name}`);
        }

        // Insert Vehicles
        for (const vehicle of vehicles) {
            await db.collection('vehicles').updateOne(
                { plateNumber: vehicle.plateNumber },
                { $setOnInsert: vehicle },
                { upsert: true }
            );
            console.log(`Ensured vehicle: ${vehicle.plateNumber}`);
        }

        console.log("Seeding complete.");

    } catch (e) {
        console.error(e);
    } finally {
        await client.close();
    }
}

seed();
