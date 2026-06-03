import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

class NumericTransformer {
  to(value: number): number {
    return value;
  }
  from(value: string): number {
    return parseFloat(value);
  }
}

@Entity('products')
export class Product {
  @ApiProperty({ example: 'a1b2c3d4-...', description: 'UUID primary key' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Laptop Pro X', description: 'Unique product name' })
  @Column({ type: 'varchar', length: 120, unique: true })
  name: string;

  @ApiPropertyOptional({
    example: 'High-performance laptop',
    description: 'Optional description',
  })
  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ApiProperty({ example: 999.99, description: 'Price (>= 0)' })
  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: new NumericTransformer(),
  })
  price: number;

  @ApiProperty({ example: 100, description: 'Stock quantity (>= 0)' })
  @Column({ type: 'int', default: 0 })
  stock: number;

  @ApiProperty({ example: true, description: 'Whether the product is active' })
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ApiProperty({ description: 'Creation timestamp' })
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @UpdateDateColumn()
  updatedAt: Date;

  @ApiPropertyOptional({ description: 'Soft-delete timestamp (null = active)' })
  @DeleteDateColumn({ nullable: true })
  deletedAt: Date | null;
}
