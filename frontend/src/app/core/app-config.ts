import { InjectionToken } from '@angular/core';
import { BUILD_INFO } from './build-info';

export interface AppConfig {
  /** Base de la API: '/api' (proxy en desarrollo y Nginx) o la URL absoluta de producción. */
  apiUrl: string;
  version: string;
  commit: string;
}

/** Único punto de configuración. En las pruebas se puede reemplazar con otro valor. */
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => ({ ...BUILD_INFO }),
});
