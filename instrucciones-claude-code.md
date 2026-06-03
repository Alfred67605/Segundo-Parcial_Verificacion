# Instrucciones para Claude Code — API REST en NestJS (stack vigente, junio 2026)

> Pega este documento completo como primer mensaje en Claude Code, dentro del directorio vacío donde quieras crear el proyecto. Sustituye el bloque **DOMINIO** por tu caso concreto; el resto es genérico y reutilizable.

---

## 0. Rol y objetivo

Actúa como un ingeniero backend senior. Vas a generar, desde cero y de forma completa, una **API REST en NestJS** lista para producción, con tests y documentación OpenAPI, ejecutándose en el entorno local (sin Docker). No dejes TODOs ni código a medias: el proyecto debe arrancar, conectar a la base de datos, exponer los endpoints y pasar todos los tests.

Trabaja de forma incremental y, al final de cada bloque, ejecuta el comando de verificación correspondiente antes de continuar.

---

## 1. Versiones a fijar (obligatorio)

Usa estas versiones exactas. No instales preview ni betas.

| Tecnología | Versión a usar | Nota |
|---|---|---|
| Node.js | **24.x LTS** | Active LTS, recomendado para producción. NO uses Node 26 (aún Current). |
| Gestor de paquetes | **pnpm 10.x** (o npm 11.x si no hay pnpm) | |
| NestJS | **11.1.x** | Última estable. NO uses NestJS 12 (en draft, full ESM, llega Q3 2026). |
| Lenguaje | **TypeScript 5.x**, módulos **CommonJS** | NestJS 11 usa CommonJS por defecto. |
| ORM | **TypeORM 1.0.0** | Primer major estable, mayo 2026. Requiere Node 20+. |
| Base de datos | **PostgreSQL 17+** (usa la última estable disponible) | Driver `pg`. |
| Validación | `class-validator` + `class-transformer` (últimas estables) | |
| Documentación | `@nestjs/swagger` 11.x + `swagger-ui` | |
| Configuración | `@nestjs/config` 4.x | |
| Testing | **Jest** (unit/integration) + **Supertest** (E2E) | Jest sigue siendo el runner por defecto en NestJS 11. |

Crea un archivo `.nvmrc` con `24` y un campo `"engines": { "node": ">=24 <25" }` en `package.json`.

---

## 2. DOMINIO  ⟵  *(EDITA ESTA SECCIÓN)*

Modela el siguiente recurso (cámbialo por el tuyo):

- **Recurso:** `Product`
- **Tabla:** `products`
- **Campos:**
  - `id` (UUID, PK, autogenerado)
  - `name` (string, requerido, 3–120 chars, único)
  - `description` (text, opcional)
  - `price` (decimal 10,2, >= 0, requerido)
  - `stock` (int, >= 0, default 0)
  - `isActive` (boolean, default true)
  - `createdAt`, `updatedAt` (timestamps automáticos)
  - `deletedAt` (timestamp, nullable → soft delete)
- **Endpoints REST estándar:**
  - `POST   /api/v1/products`        → crear
  - `GET    /api/v1/products`        → listar con paginación (`?page`, `?limit`) y filtro (`?search`, `?isActive`)
  - `GET    /api/v1/products/:id`    → obtener uno
  - `PATCH  /api/v1/products/:id`    → actualizar parcial
  - `DELETE /api/v1/products/:id`    → soft delete

> Si necesitas relaciones (1:N, N:M), añádelas aquí y refléjalas en entities, DTOs y seeders.

---

## 3. Estructura del proyecto

```
src/
├── main.ts
├── app.module.ts
├── config/
│   ├── configuration.ts          # carga tipada de env
│   └── validation.schema.ts      # validación de env con Joi
├── common/
│   ├── filters/                  # HttpExceptionFilter global
│   ├── interceptors/             # LoggingInterceptor, TransformInterceptor
│   ├── dto/                      # PaginationQueryDto, PaginatedResponseDto
│   └── decorators/
├── database/
│   ├── data-source.ts            # DataSource de TypeORM (para migraciones)
│   ├── migrations/
│   └── seeds/
└── products/                     # módulo de feature (uno por recurso)
    ├── products.module.ts
    ├── products.controller.ts
    ├── products.service.ts
    ├── entities/product.entity.ts
    ├── dto/
    │   ├── create-product.dto.ts
    │   └── update-product.dto.ts  # PartialType(CreateProductDto)
    └── products.service.spec.ts
test/
├── products.e2e-spec.ts
└── jest-e2e.json
```

---

## 4. Inicialización

1. `pnpm dlx @nestjs/cli new . --package-manager pnpm --skip-git` (proyecto en el dir actual).
2. Instala dependencias de runtime:
   `@nestjs/config @nestjs/typeorm typeorm pg @nestjs/swagger class-validator class-transformer joi`
3. Verifica: `pnpm run start:dev` debe levantar en `http://localhost:3000`.

---

## 5. Configuración y arranque (`main.ts`)

- Lee el puerto y el prefijo desde `ConfigService`.
- Establece prefijo global `api/v1` con `app.setGlobalPrefix('api/v1')`.
- Habilita versioning si lo prefieres (`URI` versioning).
- Registra un **`ValidationPipe` global** con: `{ whitelist: true, forbidNonWhitelisted: true, transform: true, transformOptions: { enableImplicitConversion: true } }`.
- Registra el `HttpExceptionFilter` global y un `TransformInterceptor` que envuelva las respuestas en `{ data, meta }`.
- Configura CORS de forma explícita (no `*` en producción).
- Monta Swagger en `/docs` con `DocumentBuilder` (título, descripción, versión, bearer auth si aplica).

`@nestjs/config` debe cargarse con `isGlobal: true`, `load: [configuration]` y validación del esquema de entorno con Joi (`validationSchema`), fallando el arranque si falta una variable obligatoria.

---

## 6. Base de datos (TypeORM 1.0)

- Configura `TypeOrmModule.forRootAsync` inyectando `ConfigService`.
- En desarrollo `synchronize: false` y usa **migraciones** (nunca `synchronize: true` fuera de pruebas locales).
- Crea `src/database/data-source.ts` exportando un `DataSource` para la CLI de TypeORM.
- La entidad usa `@PrimaryGeneratedColumn('uuid')`, `@CreateDateColumn`, `@UpdateDateColumn`, `@DeleteDateColumn` (soft delete), y tipos de columna explícitos (`decimal` con `transformer` numérico para `price`).
- Genera una migración inicial que cree la tabla.

Scripts de migración en `package.json` (ejemplo con TypeORM CLI sobre ts-node):

```jsonc
"db:migrate":  "typeorm-ts-node-commonjs migration:run -d src/database/data-source.ts",
"db:revert":   "typeorm-ts-node-commonjs migration:revert -d src/database/data-source.ts",
"db:generate": "typeorm-ts-node-commonjs migration:generate -d src/database/data-source.ts"
```

---

## 7. Capa de servicio y controlador

- El **service** recibe el `Repository<Product>` por inyección, contiene toda la lógica (no lógica en el controller).
- Maneja casos de error con excepciones de Nest: `NotFoundException` cuando el id no existe, `ConflictException` ante violación de unicidad.
- `findAll` devuelve resultado paginado: total, página, límite y datos.
- El soft delete usa `softRemove`/`softDelete`; `findAll` excluye registros con `deletedAt`.
- El **controller** solo orquesta: decora cada endpoint con `@ApiOperation`, `@ApiResponse` y tipa los DTOs para que Swagger documente request y response.

---

## 8. DTOs y validación

- `CreateProductDto` con decoradores de `class-validator` (`@IsString`, `@Length`, `@IsNumber`, `@Min`, `@IsOptional`, `@IsBoolean`) y `@ApiProperty` para Swagger.
- `UpdateProductDto extends PartialType(CreateProductDto)`.
- `PaginationQueryDto` común con `page` (default 1) y `limit` (default 10, máx 100), ya transformados a número.

---

## 9. Manejo de errores y respuestas

- `HttpExceptionFilter` que normaliza el cuerpo de error a `{ statusCode, message, error, timestamp, path }`.
- `TransformInterceptor` que homogeneíza las respuestas exitosas.
- Un `LoggingInterceptor` que registre método, ruta y tiempo de respuesta.

---

## 9bis. Documentación con Swagger / OpenAPI (obligatorio)

La API **debe** exponer documentación interactiva Swagger UI. No es opcional.

- Usa `@nestjs/swagger` 11.x. En `main.ts` construye el documento con `DocumentBuilder`: `.setTitle('Products API')`, `.setDescription(...)`, `.setVersion('1.0')`, y `.addBearerAuth()` si más adelante se añade autenticación.
- Monta la UI en **`/docs`** con `SwaggerModule.setup('docs', app, document)`. Verifica que cargue en `http://localhost:3000/docs`.
- Habilita la persistencia de autorización en la UI con `{ swaggerOptions: { persistAuthorization: true } }`.
- Expón también el JSON OpenAPI crudo (Swagger lo sirve por defecto en `/docs-json`).
- **Cada endpoint del controller** debe estar documentado:
  - `@ApiTags('products')` a nivel de controller.
  - `@ApiOperation({ summary: '...' })` por método.
  - `@ApiResponse` para cada código relevante: 200/201, 400 (validación), 404 (no encontrado), 409 (conflicto).
  - `@ApiParam` / `@ApiQuery` para `:id`, `page`, `limit`, `search`, `isActive`.
- **Todos los DTOs** (`CreateProductDto`, `UpdateProductDto`, `PaginationQueryDto`, y los DTOs de respuesta paginada) deben tener `@ApiProperty` / `@ApiPropertyOptional` con `example`, `description` y restricciones, para que el esquema OpenAPI sea completo y los ejemplos aparezcan en la UI.
- Tipa las respuestas con `@ApiOkResponse({ type: ... })` para que los modelos de respuesta queden reflejados en el esquema.
- Considera activar el plugin de CLI de Swagger en `nest-cli.json` (`"plugins": ["@nestjs/swagger"]`) para inferir tipos y reducir decoradores repetitivos.

Criterio: al abrir `/docs`, los 5 endpoints aparecen agrupados, con sus parámetros, cuerpos de ejemplo y respuestas; y deben poder ejecutarse desde la propia UI ("Try it out").

---

## 10. Testing (prioritario)

Genera las tres capas y deja todo en verde:

1. **Unitarias del service** (`products.service.spec.ts`): mockea el `Repository` (custom provider con `getRepositoryToken`). Cubre: crear, conflicto por nombre duplicado, no encontrado, listar paginado, actualizar y soft delete.
2. **Integración del controller**: instancia el módulo con el service mockeado, verifica el contrato HTTP y la validación de DTOs.
3. **E2E** (`test/products.e2e-spec.ts`) con **Supertest**: arranca la app contra una base de datos de pruebas (PostgreSQL efímero o esquema separado), recorre el flujo CRUD completo y comprueba códigos de estado y forma de la respuesta. Limpia la BD entre tests.

Apunta a una cobertura mínima del 80 % en la capa de dominio. Configura `jest` y `jest-e2e.json`.

Comando de verificación final: `pnpm run test && pnpm run test:e2e`.

---

## 11. Entorno local (sin Docker)

- **PostgreSQL local.** Asume una instancia de PostgreSQL 17+ corriendo en el host (en macOS: `brew install postgresql@17` + `brew services start postgresql@17`). No generes `Dockerfile` ni `docker-compose.yml`.
- Documenta en el README la creación de la base de datos y el usuario, p. ej.:
  ```bash
  createdb products_db
  createdb products_test_db   # base separada para los tests E2E
  ```
- `.env.example` con todas las variables (`PORT`, `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `NODE_ENV`) y `.env` ignorado en `.gitignore`. Por defecto: `DATABASE_HOST=localhost`, `DATABASE_PORT=5432`.
- Los tests E2E deben apuntar a una base de datos distinta (`products_test_db`), seleccionada vía `NODE_ENV=test`, para no tocar datos de desarrollo.

---

## 12. Calidad de código

- ESLint + Prettier (config por defecto de NestJS 11) sin errores.
- Scripts: `lint`, `format`, `build`, `start`, `start:dev`, `start:prod`, `test`, `test:e2e`, `test:cov`, más los de migración.
- `README.md` con: requisitos, cómo instalar y configurar PostgreSQL local, cómo crear las bases de datos, cómo correr migraciones, cómo ejecutar tests y la URL de Swagger.

---

## 13. Definición de "hecho" (criterios de aceptación)

- [ ] `pnpm install` y `pnpm run build` sin errores.
- [ ] PostgreSQL local corriendo y bases `products_db` / `products_test_db` creadas.
- [ ] `pnpm run db:migrate` crea la tabla.
- [ ] `pnpm run start:dev` arranca y `/docs` (Swagger UI) muestra los 5 endpoints documentados, con parámetros, ejemplos y respuestas, ejecutables vía "Try it out".
- [ ] CRUD funcional probado vía Swagger o curl.
- [ ] `pnpm run test` y `pnpm run test:e2e` en verde, cobertura de dominio ≥ 80 %.
- [ ] `pnpm run lint` sin errores.
- [ ] `README.md` completo.

Empieza por el bloque 4 (inicialización) y avanza secuencialmente, verificando al cierre de cada bloque.
