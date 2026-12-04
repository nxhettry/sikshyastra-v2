require('dotenv').config({ path: '.env.local' });
const { seedData } = require('./src/db/seed.ts');
seedData().then(() => process.exit(0));
