import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
// 1. Asegúrate de importar 'withInterceptors' aquí
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
// 2. Importa tu interceptor (ajusta la ruta según donde lo hayas creado)
// Si seguiste mi recomendación anterior, la ruta sería esta:
import { authInterceptor } from './core/interceptors/auth.interceptor'; 

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    
    // 3. Aquí fusionamos todo en una sola llamada:
    provideHttpClient(
      withFetch(),                        // Para usar Fetch API (moderno)
      withInterceptors([authInterceptor]) // Para inyectar el Token automáticamente
    )
  ]
};