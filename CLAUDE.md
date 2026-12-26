# tienda-ana-admin

Panel admin de Tienda Ana: Angular 22 (standalone, signals, `OnPush`) + Angular Material + Tailwind 4. Consume la API Spring Boot en `/api/v1`. El README tiene el arranque, los environments y las decisiones de diseño; no se repiten aquí.

## Comandos

Requiere **Node ≥ 22.22.3** (`nvm use 22`); con Node 20 el CLI de Angular no arranca.

- `npm start` — dev en `http://localhost:4201`
- `npm run lint` · `npm run format:check` (`npm run format` para corregir)
- `npm test -- --watch=false` — Vitest vía `ng test`
- `npm run build`

Antes de dar algo por terminado: lint, format:check, test y build sin errores, y reportar el resultado real.

## Convenciones

- TypeScript estricto, sin `any`. Componentes `OnPush`, estado con signals, formularios reactivos tipados.
- Sin comentarios que expliquen lo obvio; seguir la densidad y el estilo del código vecino.
- Textos de UI y mensajes de error en español. Los errores del backend llegan como `application/problem+json`; `core/http/api-error.ts` los traduce.
- No cambiar nombres de campos ni endpoints existentes ni el contrato de `ProductRequest`/`Product`.
- No añadir dependencias sin justificarlo; `HttpClient`, Material y CDK suelen bastar.
- Tests con Vitest y `HttpTestingController`; los specs viven junto al archivo.
- No hacer `git commit` ni `git push` salvo que se pida.

## Imágenes de producto

- Subida: `AdminApi.uploadImage` → `POST /admin/images` (`multipart`, campo `file`, sin `Content-Type` manual). Devuelve `{ fileId, url }`; `ProductRequest.images` sigue siendo `string[]` (máx. 10) y guarda esa `url`.
- Solo JPEG y PNG, ≤ 10 MB. Validación en el cliente (`shared/utils/image-upload.ts`) para feedback inmediato; el backend es la autoridad.
- No redimensionar ni comprimir en el cliente. La API Key de StoneStorage vive solo en el backend: nunca ponerla en el frontend ni llamar a StoneStorage directo.
- Subidas secuenciales y solo al elegir el archivo, para no dejar archivos huérfanos (no hay borrado).
- `resolveImageUrl` antepone `publicSiteUrl` solo a rutas que empiezan por `/`; las `https://` van tal cual.

## Gotchas

- `toApiError` aplana los 5xx a un mensaje genérico; las subidas usan `uploadErrorMessage` para 413/502/503.
- `unsavedChangesGuard` usa `canLeave()` del componente; el formulario de producto también lo considera con subidas en curso.
- Sin SSR real: todas las rutas son `RenderMode.Client`.
