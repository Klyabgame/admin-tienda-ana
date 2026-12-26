# Tienda Ana · Administración

Panel administrativo de la tienda (colonias, cremas y ropa; moneda PEN) para
**https://admin.boutiqueana.com.pe**. Angular 22 (standalone, signals, `OnPush`) + Angular Material + Tailwind 4.
Consume la API Spring Boot (`/api/v1`). Requiere **Node ≥ 22.22.3** (`nvm use 22`).

## Arranque local

1. Backend (en su repositorio):
   ```bash
   docker compose up -d --wait
   ./mvnw spring-boot:run
   ```
   La API queda en `http://localhost:8080/api/v1`.
2. Panel:
   ```bash
   npm ci
   npm start        # http://localhost:4201
   ```
   El puerto es 4201 para no chocar con el sitio público (`ng serve` en 4200), que es de donde se cargan las imágenes
   relativas del catálogo (`environment.publicSiteUrl`). Si no lo levantas, las miniaturas aparecerán rotas.
3. En el backend, `CORS_ALLOWED_ORIGINS` debe incluir `http://localhost:4201`.
4. Para subir imágenes, el backend necesita la variable `STORAGE_API_KEY` (la clave de StoneStorage vive solo ahí). Sin ella
   `POST /admin/images` responde `503` y el panel muestra "El servicio de imágenes no está disponible". El resto del panel
   funciona igual.
5. Abre `http://localhost:4201` e inicia sesión con un usuario ADMIN (el primero lo crea el backend; ver [Roles](#roles)).

Si `ng` falla con "requires a minimum Node.js version", ejecuta `nvm use 22` y vuelve a intentarlo.

## Comandos

| Comando                                                    | Qué hace                                                    |
| ---------------------------------------------------------- | ----------------------------------------------------------- |
| `npm start`                                                | servidor de desarrollo (usa `environment.development.ts`)   |
| `npm run lint` · `npm run format:check` · `npm run format` | ESLint / Prettier                                           |
| `npm test`                                                 | Vitest (`ng test`); `-- --watch=false` para una sola pasada |
| `npm run build`                                            | build de producción en `dist/tienda-ana-admin`              |

## Environments

`src/environments/environment.ts` (producción) y `environment.development.ts` (reemplazo en el build de desarrollo):

| Campo           | Dev                                     | Prod                                             |
| --------------- | --------------------------------------- | ------------------------------------------------ |
| `apiBaseUrl`    | `http://localhost:8080/api/v1`          | `https://api.boutiqueana.com.pe/api/v1`          |
| `healthUrl`     | `http://localhost:8080/actuator/health` | `https://api.boutiqueana.com.pe/actuator/health` |
| `swaggerUrl`    | `http://localhost:8080/swagger-ui.html` | `null` (el enlace no se muestra)                 |
| `publicSiteUrl` | `http://localhost:4200`                 | `https://boutiqueana.com.pe`                     |

## Roles

El primer usuario es ADMIN. No hay registro público: las cuentas se crean desde **Usuarios → Registrar usuario**.

| Sección                                              | ADMIN |                   EDITOR                    |
| ---------------------------------------------------- | :---: | :-----------------------------------------: |
| Dashboard, Productos, Categorías, Estado del sistema |   ✔   |                      ✔                      |
| Usuarios → Registrar usuario                         |   ✔   | ✘ (no aparece en el menú; la ruta redirige) |

El login nunca revela si falló el correo o la contraseña. Si un EDITOR llegara a recibir un 403 al registrar, se muestra un
mensaje claro.

## Estructura (`src/app`)

- `core/` — sin UI de negocio: `auth/` (servicio, interceptor con refresco, guards), `api/` (cliente del catálogo, admin y
  salud), `models/`, `http/api-error.ts` (problem+json → mensajes y errores por campo), `ui/` (snackbar, diálogo de
  confirmación, guard de cambios sin guardar), `theme/`, `testing/` (fixtures de tests).
- `layout/shell` — sidenav colapsable (drawer en móvil), toolbar, menú de usuario y tema claro/oscuro.
- `features/` — páginas lazy: `login`, `dashboard`, `products` (lista, detalle, formulario), `categories`, `users`, `system`.
- `shared/` — pipes (`penCurrency`, `localeDateTime`), chip de stock, estado vacío/error y utilidades (slug, validadores,
  fortaleza de contraseña, URL de imágenes).

## Decisiones y supuestos

- **Sin SSR real**: todas las rutas usan `RenderMode.Client` porque el panel depende de la sesión del navegador. Express solo
  sirve los estáticos (de ahí el despliegue con pm2).
- **Sesión**: `accessToken` y `refreshToken` en `localStorage` (clave `ana-admin-session`). Ante un 401 se renueva una sola vez
  (petición compartida, porque el refresh token es de un solo uso) y se reintenta; si falla, se cierra la sesión y se vuelve a
  `/login`. Con dos pestañas abiertas, una renovación en una invalida el refresh token de la otra, y la segunda volverá al login.
- **Lecturas con la API pública**, escrituras con `/admin/*`. El dashboard y el conteo de productos por categoría recorren
  `pagina` con `tamanio=50`; con catálogos muy grandes convendría un endpoint de estadísticas.
- **Categoría en el formulario**: el cuerpo de `POST/PUT /admin/products` envía `categoryId` (id de la categoría).
- **Imágenes**: el formulario de producto sube archivos JPEG/PNG (máx. 10 MB, hasta 10 por producto) a `POST /admin/images`,
  de una en una, y añade la `url` devuelta a la lista; el producto solo se guarda al pulsar "Guardar". Un archivo subido y no
  guardado queda huérfano en el servicio (no hay borrado). El cliente no redimensiona ni comprime: lo hace el backend. Sigue
  siendo posible pegar rutas relativas (`/images/…`, resueltas contra `publicSiteUrl`) o URLs `https://` con "Agregar por URL".
- **Stock bajo**: ≤ 3 (`LOW_STOCK_THRESHOLD`). En el dashboard "Stock bajo" no incluye agotados (hay tarjeta propia), pero la lista
  "Stock bajo o agotado" sí.
- **Usuarios**: no hay endpoint para listarlos, así que la pantalla solo registra y confirma. Del medidor de contraseña solo la
  longitud (10–72) es obligatoria; el resto son recomendaciones.
- **Puerto de desarrollo 4201** (`angular.json`), distinto del sitio público.

## Despliegue

GitHub Actions + VPS con pm2 y nginx: ver [`deploy/README.md`](deploy/README.md).

# admin-tienda-ana
