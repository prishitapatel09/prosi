const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../src/models/User');
const Product = require('../src/models/Product');
const users = require('./users');
const products = require('./products');

async function seed() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/prosi-ecommerce';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('Cleared existing data');

    // Seed users
    const createdUsers = await User.create(users);
    console.log(`Seeded ${createdUsers.length} users`);

    // Seed products
    const createdProducts = await Product.create(products);
    console.log(`Seeded ${createdProducts.length} products`);

    console.log('\nSeed data:');
    console.log('Admin login: admin@prosi.com / Admin123!@#');
    console.log('Customer login: jane@example.com / Customer123!');

    await mongoose.disconnect();
    console.log('\nSeeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  }
}

seed();
