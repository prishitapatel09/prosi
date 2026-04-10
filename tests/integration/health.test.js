require('../setup');
const request = require('supertest');
const app = require('../../src/app');

describe('Health API', () => {
  test('GET /api/v1/health should return ok', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.uptime).toBeDefined();
  });

  test('GET /api/v1/health/ready should check DB', async () => {
    const res = await request(app).get('/api/v1/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.data.database).toBe('connected');
  });

  test('should return 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent');
    expect(res.status).toBe(404);
  });
});
