# Products API

REST API para gestión de productos — construida con **NestJS 11**, **TypeORM 1**, **PostgreSQL 17** y **TypeScript 5**.

---

## Requisitos previos

| Herramienta | Versión mínima | Cómo verificar |
|-------------|---------------|----------------|
| Node.js | 24.x LTS | `node --version` |
| npm | 11.x | `npm --version` |
| PostgreSQL | 17+ | `psql --version` |

> Si usas `nvm`, ejecuta `nvm install 24 && nvm use` para activar la versión correcta (el repositorio incluye `.nvmrc`).

---

## Puesta en marcha paso a paso

### 1. Instalar dependencias

```bash
npm install
```

### 2. Instalar y arrancar PostgreSQL (macOS)

```bash
# Instalar (solo la primera vez)
brew install postgresql@17

# Arrancar el servicio
brew services start postgresql@17

# Verificar que está corriendo
brew services list | grep postgresql
```

### 3. Crear las bases de datos

```bash
# Base de datos de desarrollo
createdb products_db

# Base de datos exclusiva para tests E2E
createdb products_test_db
```

> Si tu usuario de macOS no coincide con el superusuario de PostgreSQL, antepón el flag `-U`:
> ```bash
> createdb -U postgres products_db
> createdb -U postgres products_test_db
> ```

### 4. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` con tus datos reales:

```env
PORT=3000
NODE_ENV=development

DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=<tu_usuario_postgres>
DATABASE_PASSWORD=<tu_contraseña_postgres>
DATABASE_NAME=products_db
DATABASE_TEST_NAME=products_test_db
```

> En macOS con instalación por defecto de Homebrew, `DATABASE_USER` suele ser tu usuario del sistema y `DATABASE_PASSWORD` puede quedar vacío.

### 5. Ejecutar migraciones

```bash
npm run db:migrate
```

Esto crea la tabla `products` en `products_db`. Deberías ver:

```
Migration CreateProductsTable1748870400000 has been executed successfully.
```

### 6. Arrancar el servidor

```bash
npm run start:dev
```

La API queda disponible en **`http://localhost:3000/api/v1`**.

La documentación Swagger se sirve en **`http://localhost:3000/docs`**.

---

## Verificar que todo funciona

### Swagger UI

Abre `http://localhost:3000/docs` en el navegador. Deben aparecer los 5 endpoints del recurso `products` con sus parámetros, ejemplos y botón "Try it out".

### curl rápido

```bash
# Crear un producto
curl -s -X POST http://localhost:3000/api/v1/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Laptop Pro X","price":999.99,"stock":10}' | jq

# Listar productos
curl -s "http://localhost:3000/api/v1/products?page=1&limit=5" | jq
```

---

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/v1/products` | Crear producto |
| `GET` | `/api/v1/products` | Listar con paginación y filtros |
| `GET` | `/api/v1/products/:id` | Obtener por UUID |
| `PATCH` | `/api/v1/products/:id` | Actualizar parcialmente |
| `DELETE` | `/api/v1/products/:id` | Soft delete (no borra físicamente) |

**Query params del listado:**

| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `page` | number | `1` | Número de página |
| `limit` | number | `10` | Ítems por página (máx 100) |
| `search` | string | — | Filtra por nombre (case-insensitive) |
| `isActive` | boolean | — | Filtra por estado activo |

---

## Tests

### Unitarios

```bash
npm run test
```

### Cobertura

```bash
npm run test:cov
```

Objetivo: cobertura de la capa de dominio ≥ 80 %.

### E2E

Los tests E2E necesitan `products_test_db` activa (creada en el paso 3). Se conectan con `NODE_ENV=test` y limpian la BD entre cada suite.

```bash
npm run test:e2e
```

---

## Migraciones

```bash
npm run db:migrate                                      # aplicar pendientes
npm run db:revert                                       # revertir la última
npm run db:generate src/database/migrations/<nombre>   # generar desde cambios en entidades
```

---

## Otros scripts

```bash
npm run start:dev      # desarrollo con hot-reload
npm run build          # compilar TypeScript → dist/
npm run start:prod     # ejecutar el build compilado
npm run lint           # ESLint (con corrección automática)
npm run format         # Prettier
```

---

## Solución de problemas comunes

**`Error: connect ECONNREFUSED 127.0.0.1:5432`**
PostgreSQL no está corriendo. Ejecuta `brew services start postgresql@17`.

**`role "usuario" does not exist`**
El usuario de `.env` no existe en PostgreSQL. Créalo:
```bash
psql postgres -c "CREATE USER miusuario WITH PASSWORD 'micontraseña';"
psql postgres -c "GRANT ALL PRIVILEGES ON DATABASE products_db TO miusuario;"
psql postgres -c "GRANT ALL PRIVILEGES ON DATABASE products_test_db TO miusuario;"
```

**`database "products_db" does not exist`**
Ejecuta el paso 3 (crear bases de datos).

**`No migrations are pending`**
La migración ya fue aplicada. La tabla `products` existe y el servidor puede arrancar.

**Variables de entorno no válidas al arrancar**
El servidor falla en el arranque si falta `DATABASE_USER` o `DATABASE_NAME` en `.env`. Revisa que el archivo `.env` exista y tenga los valores correctos.
