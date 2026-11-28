const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not defined');
  process.exit(1);
}

async function clean() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('smarttracker');
    const usersCollection = db.collection('users');

    console.log('Fetching all users from database...');
    const users = await usersCollection.find({}).toArray();
    console.log('Current Users in DB:');
    users.forEach(u => {
      console.log(`- _id: ${u._id}, username: ${u.username}, name: ${u.profile?.name || 'N/A'}, role: ${u.role}`);
    });

    // Check for duplicates
    const usernameGroups = {};
    users.forEach(u => {
      const username = u.username.toLowerCase();
      if (!usernameGroups[username]) {
        usernameGroups[username] = [];
      }
      usernameGroups[username].push(u);
    });

    console.log('\n--- Analyzing Duplicates ---');
    for (const [username, list] of Object.entries(usernameGroups)) {
      if (list.length > 1) {
        console.log(`Found duplicate username: "${username}" (${list.length} instances)`);
        
        // We want to keep the one with the most complete profile or the one that is NOT just a basic name
        // Sort: keep the one with longer profile name or with more fields, delete others
        list.sort((a, b) => {
          const scoreA = (a.profile?.phone ? 2 : 0) + (a.profile?.email ? 2 : 0) + (a.profile?.name && a.profile.name.length > 5 ? 2 : 0);
          const scoreB = (b.profile?.phone ? 2 : 0) + (b.profile?.email ? 2 : 0) + (b.profile?.name && b.profile.name.length > 5 ? 2 : 0);
          return scoreB - scoreA; // highest score first (the one we want to keep)
        });

        const toKeep = list[0];
        const toDelete = list.slice(1);

        console.log(`-> KEEPING: _id: ${toKeep._id}, name: ${toKeep.profile?.name || 'N/A'}`);
        for (const u of toDelete) {
          console.log(`-> DELETING: _id: ${u._id}, name: ${u.profile?.name || 'N/A'}`);
          await usersCollection.deleteOne({ _id: u._id });
        }
      }
    }

    console.log('\n✅ Database clean operation finished successfully!');
  } catch (error) {
    console.error('Error cleaning database:', error);
  } finally {
    await client.close();
  }
}

clean();
