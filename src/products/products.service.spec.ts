import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';

const mockProduct = (): Product => ({
  id: 'uuid-1',
  name: 'Laptop Pro X',
  description: 'Great laptop',
  price: 999.99,
  stock: 10,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
});

type MockRepo<T> = Partial<Record<keyof Repository<T>, jest.Mock>>;

const createMockRepo = <T>(): MockRepo<T> => ({
  findOne: jest.fn(),
  findAndCount: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  softRemove: jest.fn(),
});

describe('ProductsService', () => {
  let service: ProductsService;
  let repo: MockRepo<Product>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getRepositoryToken(Product),
          useValue: createMockRepo<Product>(),
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    repo = module.get(getRepositoryToken(Product));
  });

  describe('create', () => {
    it('creates and returns a product when name is unique', async () => {
      repo.findOne!.mockResolvedValue(null);
      const dto = { name: 'Laptop Pro X', price: 999.99 };
      const product = { ...mockProduct(), ...dto };
      repo.create!.mockReturnValue(product);
      repo.save!.mockResolvedValue(product);

      const result = await service.create(dto);

      expect(repo.findOne).toHaveBeenCalledWith({ where: { name: dto.name } });
      expect(repo.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(product);
    });

    it('throws ConflictException when name already exists', async () => {
      repo.findOne!.mockResolvedValue(mockProduct());

      await expect(
        service.create({ name: 'Laptop Pro X', price: 999.99 }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('returns paginated products', async () => {
      const products = [mockProduct()];
      repo.findAndCount!.mockResolvedValue([products, 1]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual(products);
      expect(result.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        lastPage: 1,
      });
    });

    it('applies search and isActive filters', async () => {
      repo.findAndCount!.mockResolvedValue([[], 0]);

      await service.findAll({
        page: 1,
        limit: 5,
        search: 'laptop',
        isActive: true,
      });

      expect(repo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.any(Object) }),
      );
    });

    it('returns lastPage 1 when there are no results', async () => {
      repo.findAndCount!.mockResolvedValue([[], 0]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.meta.lastPage).toBe(1);
    });
  });

  describe('findOne', () => {
    it('returns the product when found', async () => {
      const product = mockProduct();
      repo.findOne!.mockResolvedValue(product);

      const result = await service.findOne('uuid-1');

      expect(result).toEqual(product);
    });

    it('throws NotFoundException when not found', async () => {
      repo.findOne!.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('updates and returns the product', async () => {
      const product = mockProduct();
      repo.findOne!.mockResolvedValueOnce(product).mockResolvedValue(null);
      const updated = { ...product, price: 1099.99 };
      repo.save!.mockResolvedValue(updated);

      const result = await service.update('uuid-1', { price: 1099.99 });

      expect(repo.save).toHaveBeenCalled();
      expect(result.price).toBe(1099.99);
    });

    it('throws NotFoundException when product does not exist', async () => {
      repo.findOne!.mockResolvedValue(null);

      await expect(service.update('bad-id', { price: 10 })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws ConflictException when new name already taken by another product', async () => {
      const existing = mockProduct();
      const conflict = { ...mockProduct(), id: 'uuid-2', name: 'Taken Name' };
      repo.findOne!.mockResolvedValueOnce(existing).mockResolvedValue(conflict);

      await expect(
        service.update('uuid-1', { name: 'Taken Name' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('soft-deletes the product', async () => {
      const product = mockProduct();
      repo.findOne!.mockResolvedValue(product);
      repo.softRemove!.mockResolvedValue(undefined);

      await service.remove('uuid-1');

      expect(repo.softRemove).toHaveBeenCalledWith(product);
    });

    it('throws NotFoundException when product does not exist', async () => {
      repo.findOne!.mockResolvedValue(null);

      await expect(service.remove('bad-id')).rejects.toThrow(NotFoundException);
    });
  });
});
