import { environment } from '../../../environments/environment';

/** Las rutas relativas del catálogo viven en el sitio público, no en el panel. */
export function resolveImageUrl(path: string): string {
  return path.startsWith('/') ? `${environment.publicSiteUrl}${path}` : path;
}
