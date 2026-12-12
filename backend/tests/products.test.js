import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import Product from '../src/models/Product.js';

// 120 months from 2025-01-15 expires 2035-01-15, so this fixture is
// unambiguously "active" and never drifts into "expiring" during a test run.
const validProduct = (overrides = {}) => ({
  name: 'Toaster',
  category: 'Appliances',
  purchaseDate: '2025-01-15',
  warrantyMonths: 120,
  ...overrides,
});

// 00:29 IST on Dec 11, i.e. a local "today" that is still yesterday in UTC.
const FROZEN = new Date('2026-12-10T18:59:00Z');

describe('Products API', () => {
  let mongod;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });

  after(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    await Product.deleteMany({});
  });

  describe('POST /api/products', () => {
    it('creates a product and returns the expiryDate and status virtuals', async () => {
      const res = await request(app).post('/api/products').send(validProduct());

      assert.equal(res.status, 201);
      assert.equal(res.body.name, 'Toaster');
      assert.equal(res.body.expiryDate, '2035-01-15T00:00:00.000Z');
      assert.equal(res.body.status, 'active');
    });

    it('rejects a missing name with a field-level error', async () => {
      const body = validProduct();
      delete body.name;

      const res = await request(app).post('/api/products').send(body);

      assert.equal(res.status, 400);
      assert.equal(res.body.message, 'Validation failed');
      assert.match(res.body.errors.name, /name is required/i);
    });

    it('rejects a category outside the allowed list', async () => {
      const res = await request(app)
        .post('/api/products')
        .send(validProduct({ category: 'Spaceship' }));

      assert.equal(res.status, 400);
      assert.match(res.body.errors.category, /Category must be one of/);
    });

    it('rejects warrantyMonths of 0', async () => {
      const res = await request(app)
        .post('/api/products')
        .send(validProduct({ warrantyMonths: 0 }));

      assert.equal(res.status, 400);
      assert.match(res.body.errors.warrantyMonths, /at least 1 month/);
    });

    it('rejects an unknown body field and creates nothing', async () => {
      const res = await request(app)
        .post('/api/products')
        .send(validProduct({ colour: 'red' }));

      assert.equal(res.status, 400);
      assert.equal(res.body.message, 'Unknown field: colour');
      assert.equal(await Product.countDocuments(), 0);
    });

    it('rejects a JSON array body', async () => {
      const res = await request(app).post('/api/products').send([]);

      assert.equal(res.status, 400);
      assert.equal(res.body.message, 'Request body must be a JSON object');
    });

    it('clamps a month-end expiry: 2025-01-31 + 1 month is 2025-02-28', async () => {
      const res = await request(app)
        .post('/api/products')
        .send(validProduct({ purchaseDate: '2025-01-31', warrantyMonths: 1 }));

      assert.equal(res.status, 201);
      assert.equal(res.body.expiryDate, '2025-02-28T00:00:00.000Z');
    });
  });

  describe('GET /api/products', () => {
    it('returns products sorted by expiryDate', async () => {
      await Product.create([
        validProduct({ name: 'Latest', warrantyMonths: 120 }), // 2035-01-15
        validProduct({ name: 'Earliest', warrantyMonths: 24 }), // 2027-01-15
        validProduct({ name: 'Middle', warrantyMonths: 60 }), // 2030-01-15
      ]);

      const res = await request(app).get('/api/products');

      assert.equal(res.status, 200);
      assert.deepEqual(
        res.body.map((p) => p.name),
        ['Earliest', 'Middle', 'Latest']
      );
    });

    it('filters by status', async () => {
      await Product.create([
        validProduct({ name: 'Still covered' }), // expires 2035
        validProduct({ name: 'Long gone', purchaseDate: '2020-01-15', warrantyMonths: 12 }),
      ]);

      const res = await request(app).get('/api/products?status=active');

      assert.equal(res.status, 200);
      assert.deepEqual(
        res.body.map((p) => p.name),
        ['Still covered']
      );
    });

    it('rejects an unknown status value', async () => {
      const res = await request(app).get('/api/products?status=bogus');

      assert.equal(res.status, 400);
      assert.match(res.body.message, /Status must be one of/);
    });

    it('rejects an unknown query parameter', async () => {
      const res = await request(app).get('/api/products?sort=name');

      assert.equal(res.status, 400);
      assert.equal(res.body.message, 'Unknown query parameter: sort');
    });

    it('searches names case-insensitively', async () => {
      await Product.create(validProduct({ name: 'Toaster' }));

      const res = await request(app).get('/api/products?search=TOAST');

      assert.equal(res.status, 200);
      assert.equal(res.body.length, 1);
      assert.equal(res.body[0].name, 'Toaster');
    });

    it('treats regex metacharacters in search as literal text', async () => {
      await Product.create([
        validProduct({ name: 'Toaster' }),
        validProduct({ name: 'Model .* edition' }),
      ]);

      const res = await request(app).get('/api/products?search=.*');

      assert.equal(res.status, 200);
      assert.deepEqual(
        res.body.map((p) => p.name),
        ['Model .* edition']
      );
    });
  });

  describe('GET /api/products/:id', () => {
    it('returns a single product', async () => {
      const created = await Product.create(validProduct());

      const res = await request(app).get(`/api/products/${created._id}`);

      assert.equal(res.status, 200);
      assert.equal(res.body._id, String(created._id));
    });

    it('rejects a malformed id', async () => {
      const res = await request(app).get('/api/products/not-an-object-id');

      assert.equal(res.status, 400);
      assert.match(res.body.message, /Invalid value for _id/);
    });

    it('returns 404 for a well-formed id that does not exist', async () => {
      const res = await request(app).get(`/api/products/${new mongoose.Types.ObjectId()}`);

      assert.equal(res.status, 404);
      assert.equal(res.body.message, 'Product not found');
    });
  });

  describe('PUT /api/products/:id', () => {
    it('updates a product and returns the new values', async () => {
      const created = await Product.create(validProduct());

      const res = await request(app)
        .put(`/api/products/${created._id}`)
        .send({ name: 'Kettle', store: 'Croma' });

      assert.equal(res.status, 200);
      assert.equal(res.body.name, 'Kettle');
      assert.equal(res.body.store, 'Croma');
    });

    it('re-runs validators on update and rejects warrantyMonths of 0', async () => {
      const created = await Product.create(validProduct());

      const res = await request(app)
        .put(`/api/products/${created._id}`)
        .send({ warrantyMonths: 0 });

      assert.equal(res.status, 400);
      assert.match(res.body.errors.warrantyMonths, /at least 1 month/);
    });

    it('rejects a JSON array body', async () => {
      const created = await Product.create(validProduct());

      const res = await request(app).put(`/api/products/${created._id}`).send([]);

      assert.equal(res.status, 400);
      assert.equal(res.body.message, 'Request body must be a JSON object');
    });
  });

  describe('DELETE /api/products/:id', () => {
    it('deletes a product, after which fetching it is a 404', async () => {
      const created = await Product.create(validProduct());

      const del = await request(app).delete(`/api/products/${created._id}`);
      assert.equal(del.status, 204);
      assert.deepEqual(del.body, {});

      const get = await request(app).get(`/api/products/${created._id}`);
      assert.equal(get.status, 404);
    });
  });

  // These go through the schema rather than HTTP: freezing Date pins the mongodb
  // driver's own deadlines at zero elapsed time, so no I/O happens while it is
  // mocked. The validator and the virtuals are exercised identically either way.
  describe('purchaseDate validator with the clock frozen at 2026-12-10T18:59:00Z', () => {
    it('accepts a date-only input one day ahead of UTC now', async (t) => {
      t.mock.timers.enable({ apis: ['Date'], now: FROZEN });

      await new Product(validProduct({ purchaseDate: '2026-12-11' })).validate();
    });

    it('rejects a date two days ahead of UTC now', async (t) => {
      t.mock.timers.enable({ apis: ['Date'], now: FROZEN });

      await assert.rejects(
        () => new Product(validProduct({ purchaseDate: '2026-12-12' })).validate(),
        (err) => {
          assert.equal(err.name, 'ValidationError');
          assert.match(err.errors.purchaseDate.message, /cannot be in the future/);
          return true;
        }
      );
    });
  });

  describe('status boundary with the clock frozen at 2026-12-10T18:59:00Z', () => {
    // warrantyMonths: 1, so expiry is exactly one UTC month after purchase and
    // the distance from FROZEN is whole days, with no month-length fragility.
    it("is 'expiring' when the warranty ends in 29 days", (t) => {
      t.mock.timers.enable({ apis: ['Date'], now: FROZEN });

      const product = new Product(
        validProduct({ purchaseDate: '2026-12-08T18:59:00.000Z', warrantyMonths: 1 })
      );

      assert.equal(product.expiryDate.toISOString(), '2027-01-08T18:59:00.000Z');
      assert.equal(product.status, 'expiring');
    });

    it("is 'active' when the warranty ends in 31 days", (t) => {
      t.mock.timers.enable({ apis: ['Date'], now: FROZEN });

      const product = new Product(
        validProduct({ purchaseDate: '2026-12-10T18:59:00.000Z', warrantyMonths: 1 })
      );

      assert.equal(product.expiryDate.toISOString(), '2027-01-10T18:59:00.000Z');
      assert.equal(product.status, 'active');
    });
  });

  it('returns a JSON 404 for an unknown route', async () => {
    const res = await request(app).get('/api/does-not-exist');

    assert.equal(res.status, 404);
    assert.match(res.headers['content-type'], /application\/json/);
    assert.match(res.body.message, /Route not found: GET \/api\/does-not-exist/);
  });
});
