import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth-service';


// [NEW] Runs automatically for EVERY HTTP request in the app.
// Flow: take the token from the session -> add "Authorization: Bearer <token>" header
// -> send the request. If the server answers 401 (token expired or invalid),
// log the user out and send them to the login page.
const PUBLIC_URLS = ['/find/', '/register/'];   // [NEW] use your real paths

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const isPublic = PUBLIC_URLS.some((u) => req.url.includes(u));   // [NEW]
  const token = auth.token();

  const authReq = token && !isPublic                               // [CHANGED] skip public URLs
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err) => {
      if (err.status === 401 && !isPublic) {                       // [CHANGED]
        auth.logout();
        router.navigate(['/']);
      }
      return throwError(() => err);
    }),
  );
};