const Hub = require('../models/Hub');

const DEFAULT_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Mumbai Western Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Surat South Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: false,
  },
];

async function seedHubs() {
  const count = await Hub.countDocuments();
  if (count === 0) {
    await Hub.insertMany(DEFAULT_HUBS);
    console.log('[SEED] Seeded 3 default hubs (2 operational, 1 non-operational)');
  }
}

module.exports = seedHubs;
