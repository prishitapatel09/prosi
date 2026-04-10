module.exports = [
  {
    name: 'Admin User',
    email: 'admin@prosi.com',
    password: 'Admin123!@#',
    role: 'admin',
    preferences: { push: true, email: true, categories: [] },
  },
  {
    name: 'Jane Customer',
    email: 'jane@example.com',
    password: 'Customer123!',
    role: 'customer',
    preferences: { push: true, email: true, categories: ['electronics', 'clothing'] },
  },
  {
    name: 'Bob Shopper',
    email: 'bob@example.com',
    password: 'Customer123!',
    role: 'customer',
    preferences: { push: true, email: false, categories: ['electronics'] },
  },
];
