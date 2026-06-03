# Reporte Segundo Examen Parcial - INF780
**Materia:** Verificación y Validación de Software

## Parte B — Casos de prueba funcionales

A continuación se detalla la ejecución de los 15 casos de prueba funcionales en Postman. Todos los escenarios cumplieron con el comportamiento esperado según la especificación de la API.

| ID | Escenario / acción | Esperado | Obtenido | ✔ / ✘ |
|----|-------------------|----------|----------|--------|
| TC01 | Crear un producto válido enviando solo los campos obligatorios (name y price). | 201 | 201 | ✔ |
| TC02 | Crear un producto completo (name, description, price, stock, isActive). | 201 | 201 | ✔ |
| TC03 | Listar productos sin parámetros y verificar la estructura {data, meta} y los valores por defecto de meta. | 200 | 200 | ✔ |
| TC04 | Listar productos con paginación ?page=2&limit=5 y verificar los valores de meta. | 200 | 200 | ✔ |
| TC05 | Filtrar productos por ?search=<texto> usando una coincidencia parcial. | 200 | 200 | ✔ |
| TC06 | Obtener un producto existente por su id (UUID). | 200 | 200 | ✔ |
| TC07 | Actualizar parcialmente (PATCH) el campo price de un producto existente. | 200 | 200 | ✔ |
| TC08 | Eliminar (DELETE) un producto existente (borrado lógico). | 204 | 204 | ✔ |
| TC09 | Obtener por id el producto que acabas de eliminar. | 404 | 404 | ✔ |
| TC10 | Obtener un producto con un UUID con formato válido pero inexistente. | 404 | 404 | ✔ |
| TC11 | Crear un producto omitiendo el campo name. | 400 | 400 | ✔ |
| TC12 | Crear un producto con price negativo. | 400 | 400 | ✔ |
| TC13 | Listar productos con ?limit=101 (excede el máximo permitido). | 400 | 400 | ✔ |
| TC14 | Crear un producto con un name que ya existe en la base de datos. | 409 | 409 | ✔ |
| TC15 | Actualizar (PATCH) el name de un producto asignándole el name de otro producto existente. | 409 | 409 | ✔ |

> **[ 📸 INSERTAR AQUÍ LAS 15 CAPTURAS DE PANTALLA DE POSTMAN PARA LA PARTE B ]**
*(Nota: Puedes colocar una captura debajo de cada caso en la tabla, o bien todas juntas aquí mostrando los resultados exitosos y el Collection Runner).*

---

## Parte D — Casos de borde y análisis crítico

Durante las pruebas de estos escenarios, encontré algunos comportamientos donde la API falla en el manejo de excepciones, resultando en un error 500 en lugar de códigos de error HTTP de cliente (como 400 o 409). 

### AC-01
- **Acción:** Crear el producto "ProductoX", eliminarlo lógicamente (DELETE) y luego intentar crearlo de nuevo con el mismo nombre.
- **Código esperado:** Debería ser un `400 Bad Request` o `409 Conflict` avisando que el nombre ya está tomado.
- **Código obtenido:** `500 Internal Server Error`.
- **Cuerpo obtenido:** `{"statusCode":500,"message":"Internal server error"}`
- **Análisis:** El comportamiento no es el correcto. Como el producto anterior solo tuvo un "soft-delete" (borrado lógico), el registro físico sigue en la base de datos. Al insertar uno nuevo con el mismo nombre, la base de datos rechaza la operación por la restricción `UNIQUE` en la columna `name`. TypeORM lanza un error que NestJS no tiene preparado para atrapar, por lo que estalla con un 500.
- **Corrección propuesta:** En lugar de usar la restricción `@Column({ unique: true })`, se debería usar un índice parcial en base de datos (`CREATE UNIQUE INDEX idx_name ON products(name) WHERE "deletedAt" IS NULL;`). Otra opción es validar manualmente en el servicio haciendo un `findOne` incluyendo los eliminados, y retornar explícitamente un `409 Conflict`.

> **[ 📸 INSERTAR AQUÍ LA CAPTURA DE PANTALLA DE POSTMAN PARA EL CASO AC-01 ]**

### AC-02
- **Acción:** Enviar una petición GET `/products/abc` (un id que no tiene formato UUID).
- **Código esperado:** `400 Bad Request`.
- **Código obtenido:** `500 Internal Server Error`.
- **Cuerpo obtenido:** `{"statusCode":500,"message":"Internal server error"}`
- **Análisis:** Tampoco es el comportamiento correcto. La API intenta ejecutar la búsqueda en la base de datos sin validar antes si el texto "abc" es realmente un UUID válido. PostgreSQL rechaza la consulta porque la sintaxis de UUID es inválida y el backend lanza un error 500.
- **Corrección propuesta:** Se soluciona muy fácil añadiendo el pipe de validación nativo de NestJS en los controladores: `@Param('id', ParseUUIDPipe)`.

> **[ 📸 INSERTAR AQUÍ LA CAPTURA DE PANTALLA DE POSTMAN PARA EL CASO AC-02 ]**

### AC-03
- **Acción:** Crear un producto inactivo (`isActive: false`) y luego buscar listando con GET `/products?isActive=false`.
- **Código esperado:** `200 OK` retornando únicamente el producto inactivo que acabo de crear.
- **Obtenido:** `200 OK`, pero en los resultados me trae también los productos que están activos.
- **Análisis:** El comportamiento es incorrecto porque la API está ignorando el filtro (o lo está aplicando al revés). Esto ocurre porque el valor `false` llega en la URL como texto (`"false"`). En JavaScript, la cadena de texto `"false"` es evaluada como verdadera (`truthy`). Al no haber una transformación explícita de string a boolean en el DTO, TypeORM busca los que tienen `isActive = true`.
- **Corrección propuesta:** Hay que usar el decorador `@Transform(({ value }) => value === 'true')` en el DTO (`FilterProductDto`) para que las cadenas `"true"` y `"false"` se conviertan correctamente a valores booleanos reales antes de enviarlos a la base de datos.

> **[ 📸 INSERTAR AQUÍ LA CAPTURA DE PANTALLA DE POSTMAN PARA EL CASO AC-03 ]**

---

## Parte E — Reporte y conclusiones

### 1. Resumen
Se configuraron y ejecutaron con éxito **15 casos de prueba funcionales** y **3 casos de borde**, incluyendo aserciones automatizadas mediante los scripts de Postman.
- Casos que pasaron como se esperaba: **15 de 15** (Para el camino feliz y la validación normal de datos requeridos).
- Casos que fallaron o presentaron defectos de borde: **3 de 3**.

### 2. Tabla de hallazgos y defectos

| Defecto / Hallazgo | Descripción | Severidad |
|--------------------|-------------|-----------|
| **H-01 (AC-01)** | Conflicto del Soft-Delete: Crear un producto con un nombre eliminado lógicamente rompe la API (Error 500) por restricción Unique de BD. | Alta |
| **H-02 (AC-02)** | Falta de validación del UUID: Mandar texto normal en lugar de un UUID en los parámetros de ruta tumba el endpoint con Error 500. | Media |
| **H-03 (AC-03)** | Filtro `isActive` inoperante: El sistema no logra convertir los booleanos que vienen por la URL (querystring), arruinando la búsqueda. | Media |

### 3. Conclusión
La API funciona muy bien para los casos normales (Happy Path) y valida de forma excelente el cuerpo de las peticiones mediante sus DTOs (retornando correctamente los errores 400). Sin embargo, le falta mucha robustez a la hora de manejar excepciones de la base de datos y parámetros de la URL; cualquier error predecible en estos ámbitos resulta directamente en un `500 Internal Server Error`. Las correcciones más urgentes son implementar el uso de `ParseUUIDPipe` y crear un filtro global de excepciones para manejar los errores de TypeORM/PostgreSQL de manera elegante.
