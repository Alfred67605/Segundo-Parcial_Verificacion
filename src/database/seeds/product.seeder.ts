import { AppDataSource } from '../data-source';
import { Product } from '../../products/entities/product.entity';

async function seed() {
  await AppDataSource.initialize();
  const repo = AppDataSource.getRepository(Product);

  const count = await repo.count();
  if (count > 0) {
    console.log('Database already seeded.');
    await AppDataSource.destroy();
    return;
  }

  const products = repo.create([
    {
      name: 'Laptop Pro X',
      description: 'High-performance laptop for professionals',
      price: 1299.99,
      stock: 50,
      isActive: true,
    },
    {
      name: 'Wireless Mouse',
      description: 'Ergonomic wireless mouse',
      price: 29.99,
      stock: 200,
      isActive: true,
    },
    {
      name: 'USB-C Hub',
      description: '7-in-1 USB-C hub',
      price: 49.99,
      stock: 150,
      isActive: true,
    },
  ]);

  await repo.save(products);
  console.log(`Seeded ${products.length} products.`);
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
