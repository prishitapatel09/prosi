require('../setup');
const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Product = require('../../src/models/Product');

describe('Product API', () => {
  let adminToken;
  let customerToken;

  beforeEach(async () => {
    // Create admin
    const adminRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Admin', email: 'admin@test.com', password: 'Admin123!@#',
    });
    adminToken = adminRes.body.data.accessToken;
    await User.findByIdAndUpdate(adminRes.body.data.user._id, { role: 'admin' });

    // Re-login as admin to get token with correct role (role is checked from DB)
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@test.com', password: 'Admin123!@#',
    });
    adminToken = adminLogin.body.data.accessToken;

    // Create customer
    const custRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Customer', email: 'customer@test.com', password: 'Cust123!@#',
    });
    customerToken = custRes.body.data.accessToken;
  });

  describe('GET /api/v1/products', () => {
    test('should list products (public)', async () => {
      await Product.create({ name: 'P1', sku: 'SKU-001', price: 10, category: 'test' });
      const res = await request(app).get('/api/v1/products');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    test('should filter by category', async () => {
      await Product.create({ name: 'P1', sku: 'SKU-001', price: 10, category: 'electronics' });
      await Product.create({ name: 'P2', sku: 'SKU-002', price: 20, category: 'clothing' });

      const res = await request(app).get('/api/v1/products?category=electronics');
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].category).toBe('electronics');
    });
  });

  describe('POST /api/v1/products', () => {
    test('should create product as admin', async () => {
      const res = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'New', sku: 'NEW-001', price: 49.99, category: 'test' });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('New');
    });

    test('should reject non-admin', async () => {
      const res = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'New', sku: 'NEW-001', price: 49.99, category: 'test' });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/v1/products/:id/flash-sale', () => {
    test('should activate flash sale', async () => {
      const product = await Product.create({ name: 'P1', sku: 'SKU-FS', price: 100, category: 'test' });
      const res = await request(app)
        .post(`/api/v1/products/${product._id}/flash-sale`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          salePrice: 50,
          startsAt: new Date(Date.now() + 60000).toISOString(),
          endsAt: new Date(Date.now() + 3600000).toISOString(),
        });

      expect(res.status).toBe(200);
      expect(res.body.data.flashSale.active).toBe(true);
    });
  });
});
