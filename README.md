# Products API

REST API para gestión de productos — construida con **NestJS 11**, **TypeORM**, **PostgreSQL 17** y **TypeScript**.

---

## 📋 Requisitos previos

Asegúrate de tener instalados los siguientes programas en tu computadora:

| Herramienta | Versión mínima recomendada | Cómo verificar |
|-------------|---------------|----------------|
| **Node.js** | 20.x o 24.x LTS | `node --version` |
| **npm** | 10.x o 11.x | `npm --version` |
| **PostgreSQL**| 15 o superior | `psql --version` |

---

## 🚀 Guía de instalación paso a paso (Para cualquier PC - Windows / macOS / Linux)

### 1. Descargar el proyecto e instalar dependencias

Abre tu terminal en la carpeta donde tienes el proyecto y ejecuta el siguiente comando para descargar las librerías necesarias:

```bash
npm install
```

### 2. Iniciar el servidor de Base de Datos PostgreSQL

Asegúrate de que el servicio de PostgreSQL esté encendido y en ejecución.

**En Windows:**
Si lo instalaste con el instalador oficial, suele correr automáticamente en el fondo. Si usaste herramientas como Scoop (ej. entorno portátil), inícialo desde la terminal con:
```bash
pg_ctl -D "C:\Ruta\A\Tu\postgres\data" start
```

**En macOS (Homebrew):**
```bash
brew services start postgresql@17
```

### 3. Crear las Bases de Datos

Necesitamos crear la base de datos principal (`products_db`) y la de pruebas (`products_test_db`). 

**Opción A: Usando la terminal (psql)**
```bash
# Iniciar sesión como el usuario por defecto "postgres"
psql -U postgres

# Una vez dentro (verás el símbolo postgres=#), ejecuta:
CREATE DATABASE products_db;
CREATE DATABASE products_test_db;

# Salir de psql
\q
```

**Opción B: Interfaz gráfica (pgAdmin o DBeaver)**
Conéctate a tu servidor local y simplemente crea dos nuevas bases de datos llamadas `products_db` y `products_test_db`.

### 4. Configurar variables de entorno

El proyecto necesita saber cómo conectarse a tu base de datos. Para ello, crea una copia del archivo de ejemplo:

**En Windows (CMD / PowerShell):**
```cmd
copy .env.example .env
```

**En macOS / Linux:**
```bash
cp .env.example .env
```

Abre el nuevo archivo **`.env`** que se acaba de crear y modifica las credenciales. Si tu usuario es `postgres` y **no tiene contraseña** (muy común en Windows locales), déjalo en blanco:

```env
PORT=3000
NODE_ENV=development

DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=   # <-- Pon tu contraseña aquí si la tienes
DATABASE_NAME=products_db
DATABASE_TEST_NAME=products_test_db
```

### 5. Ejecutar migraciones (Crear las tablas)

Ejecuta el siguiente comando. Esto leerá tu código fuente y creará automáticamente la tabla de productos (`products`) dentro de tu base de datos:

```bash
npm run db:migrate
```
*Si todo sale bien, verás un mensaje verde indicando: `Migration CreateProductsTable... has been executed successfully.`*

### 6. Arrancar el servidor

¡Todo listo! Inicia la API en modo de desarrollo:

```bash
npm run start:dev
```

La API ahora estará corriendo en **`http://localhost:3000/api/v1`**.

---

## 📖 Documentación y Pruebas

### 1. Interfaz Web (Swagger UI)
Abre tu navegador web y entra a **`http://localhost:3000/docs`**. Ahí podrás ver una interfaz gráfica completa para interactuar y probar todos los endpoints sin usar programas externos.

### 2. Colección de Postman
En la raíz de este proyecto se han generado dos archivos que contienen todos los tests (Casos de uso y Casos de borde):
- `INF780-Productos.json` (Entorno global / Environment)
- `INF780-Productos-2P.json` (Colección con las peticiones)

Abre tu programa de Postman, haz clic en **Import**, arrastra ambos archivos y asegúrate de seleccionar el entorno *"INF780-Productos"* en la esquina superior derecha antes de lanzar las peticiones.

---

## 🔗 Resumen de Endpoints

Todos los endpoints cuelgan del prefijo `/api/v1/products`.

| Método | Endpoint | Descripción |
|--------|------|-------------|
| `POST` | `/` | Crea un nuevo producto |
| `GET` | `/` | Lista los productos con paginación (`?page=1&limit=10`) y filtros (`?search=texto&isActive=true`) |
| `GET` | `/:id` | Obtiene los detalles de un producto por su UUID |
| `PATCH` | `/:id` | Actualiza un producto de forma parcial |
| `DELETE` | `/:id` | Elimina un producto lógicamente (Soft Delete) |

---

## 🛠️ Comandos útiles

```bash
npm run test           # Ejecutar tests unitarios
npm run test:e2e       # Ejecutar tests end-to-end (requiere products_test_db)
npm run db:migrate     # Aplicar migraciones pendientes
npm run db:revert      # Deshacer la última migración
npm run build          # Compilar el proyecto para Producción
```

---

## 💡 Solución de problemas frecuentes

- **`Error: connect ECONNREFUSED 127.0.0.1:5432`**
  Significa que PostgreSQL está apagado. Debes encender el servicio según el Paso 2.
- **`password authentication failed for user "postgres"`**
  Revisa tu archivo `.env`. Significa que el servidor de BD sí pide contraseña y la variable `DATABASE_PASSWORD` está vacía o es incorrecta.
- **`database "products_db" does not exist`**
  Olvidaste realizar el **Paso 3**. Entra a pgAdmin o psql, crea la base de datos y vuelve a ejecutar las migraciones (`npm run db:migrate`).
