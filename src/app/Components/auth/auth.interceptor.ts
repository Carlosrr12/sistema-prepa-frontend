import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

export const authInterceptor = (req: any, next: any) => {
  return next(req);
};

provideHttpClient(
  withFetch(),
  withInterceptors([authInterceptor])
)
