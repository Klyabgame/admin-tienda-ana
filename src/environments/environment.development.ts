import { Environment } from './environment.model';

export const environment: Environment = {
  production: false,
  publicSiteUrl: 'http://localhost:4200',
  apiBaseUrl: 'http://localhost:8080/api/v1',
  healthUrl: 'http://localhost:8080/actuator/health',
  swaggerUrl: 'http://localhost:8080/swagger-ui.html',
};
