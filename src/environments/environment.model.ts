export interface Environment {
  production: boolean;
  apiBaseUrl: string;
  publicSiteUrl: string;
  healthUrl: string;
  swaggerUrl: string | null;
}
