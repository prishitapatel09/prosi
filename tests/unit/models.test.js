require('../setup');
const User = require('../../src/models/User');
const Product = require('../../src/models/Product');

describe('User Model', () => {
  test('should hash password on save', async () => {
    const user = await User.create({
      name: 'Test',
      email: 'test@test.com',
      password: 'password123',
    });
    const userWithPw = await User.findById(user._id).select('+password');
    expect(userWithPw.password).not.toBe('password123');
    expect(userWithPw.password).toMatch(/^\$2[aby]\$/);
  });

  test('should compare password correctly', async () => {
    const user = await User.create({
      name: 'Test',
      email: 'test2@test.com',
      password: 'password123',
    });
    const userWithPw = await User.findById(user._id).select('+password');
    expect(await userWithPw.comparePassword('password123')).toBe(true);
    expect(await userWithPw.comparePassword('wrong')).toBe(false);
  });

  test('toJSON should exclude password and refreshToken', async () => {
    const user = await User.create({
      name: 'Test',
      email: 'test3@test.com',
      password: 'password123',
    });
    const json = user.toJSON();
    expect(json.password).toBeUndefined();
    expect(json.refreshToken).toBeUndefined();
  });

  test('should default role to customer', async () => {
    const user = await User.create({
      name: 'Test',
      email: 'test4@test.com',
      password: 'password123',
    });
    expect(user.role).toBe('customer');
  });
});

describe('Product Model', () => {
  test('should create product with defaults', async () => {
    const product = await Product.create({
      name: 'Test Product',
      sku: 'TEST-001',
      price: 9.99,
      category: 'test',
    });
    expect(product.stock.quantity).toBe(0);
    expect(product.stock.lowThreshold).toBe(10);
    expect(product.stock.reserved).toBe(0);
    expect(product.active).toBe(true);
  });

  test('should enforce unique SKU', async () => {
    await Product.create({ name: 'P1', sku: 'SAME-SKU', price: 10, category: 'test' });
    await expect(
      Product.create({ name: 'P2', sku: 'SAME-SKU', price: 20, category: 'test' })
    ).rejects.toThrow();
  });
});
