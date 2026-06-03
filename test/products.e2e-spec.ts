import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

describe('Products (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();

    dataSource = moduleFixture.get(DataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await dataSource.query('DELETE FROM products');
  });

  describe('POST /api/v1/products', () => {
    it('creates a product and returns 201', async () => {
      const dto = { name: 'Laptop Pro X', price: 999.99, stock: 10 };

      const res = await request(app.getHttpServer())
        .post('/api/v1/products')
        .send(dto)
        .expect(201);

      expect(res.body.data).toMatchObject({
        name: dto.name,
        price: dto.price,
        stock: dto.stock,
        isActive: true,
      });
      expect(res.body.data.id).toBeDefined();
    });

    it('returns 400 on missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'A' })
        .expect(400);
    });

    it('returns 409 when name is already taken', async () => {
      const dto = { name: 'Duplicate', price: 10 };
      await request(app.getHttpServer())
        .post('/api/v1/products')
        .send(dto)
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/v1/products')
        .send(dto)
        .expect(409);
    });
  });

  describe('GET /api/v1/products', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'Mouse', price: 25 });
      await request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'Keyboard', price: 75 });
    });

    it('returns paginated list', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/products?page=1&limit=10')
        .expect(200);

      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toMatchObject({ total: 2, page: 1, limit: 10 });
    });

    it('filters by search term', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/products?search=mouse')
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe('Mouse');
    });

    it('filters by isActive', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/products?isActive=true')
        .expect(200);

      expect(res.body.data.length).toBeGreaterThan(0);
      res.body.data.forEach((p: any) => expect(p.isActive).toBe(true));
    });
  });

  describe('GET /api/v1/products/:id', () => {
    it('returns the product when found', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'Tablet', price: 399 });

      const id = createRes.body.data.id;

      const res = await request(app.getHttpServer())
        .get(`/api/v1/products/${id}`)
        .expect(200);

      expect(res.body.data.id).toBe(id);
    });

    it('returns 404 for non-existent id', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/products/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });
  });

  describe('PATCH /api/v1/products/:id', () => {
    it('updates the product', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'Monitor', price: 300 });

      const id = createRes.body.data.id;

      const res = await request(app.getHttpServer())
        .patch(`/api/v1/products/${id}`)
        .send({ price: 250 })
        .expect(200);

      expect(res.body.data.price).toBe(250);
    });

    it('returns 404 for non-existent id', async () => {
      await request(app.getHttpServer())
        .patch('/api/v1/products/00000000-0000-0000-0000-000000000000')
        .send({ price: 100 })
        .expect(404);
    });
  });

  describe('DELETE /api/v1/products/:id', () => {
    it('soft-deletes the product and returns 204', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'Headphones', price: 150 });

      const id = createRes.body.data.id;

      await request(app.getHttpServer())
        .delete(`/api/v1/products/${id}`)
        .expect(204);

      // Soft-deleted product should not appear in listing
      const listRes = await request(app.getHttpServer())
        .get('/api/v1/products')
        .expect(200);

      const found = listRes.body.data.find((p: any) => p.id === id);
      expect(found).toBeUndefined();
    });

    it('returns 404 for non-existent id', async () => {
      await request(app.getHttpServer())
        .delete('/api/v1/products/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });
  });
});
