import { RenderMode, ServerRoute } from '@angular/ssr';

// El panel depende de la sesión del navegador: no se renderiza en servidor.
export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
