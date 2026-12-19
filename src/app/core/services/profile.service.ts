import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap , switchMap} from 'rxjs';
import { API_ENDPOINTS } from '../api-endpoints';
import { AuthService } from './auth-service';


export interface Profile {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;                 // read-only: it is the login id
  // employee only (undefined for customers). The backend sends masked numbers.
  professionList?: string[];
  aadharMasked?: string;
  aadharVerified?: boolean;
  panMasked?: string;
  panVerified?: boolean;
}

export interface ProfileUpdate {
  firstName: string;
  lastName: string;
  phone: string;
  professionList?: string[];     // employee only
  aadharNumber?: string;         // sent only when a NEW number was typed
  panNumber?: string;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private readonly _profile = signal<Profile | null>(null);
  readonly profile = this._profile.asReadonly();
  readonly loading = signal(false);
  readonly error = signal(false);

  // Flow: the role from the session picks the customer or employee URLs.
  // The user id itself always comes from the JWT on the backend.
  private get urls() {
    return this.auth.session()?.role === 'employee'
      ? { get: API_ENDPOINTS.getEmployeeProfile, update: API_ENDPOINTS.updateEmployeeProfile, password: API_ENDPOINTS.changeEmployeePassword }
      : { get: API_ENDPOINTS.getCustomerProfile, update: API_ENDPOINTS.updateCustomerProfile, password: API_ENDPOINTS.changeCustomerPassword };
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.http.get<Profile>(this.urls.get).subscribe({
      next: (p) => { this._profile.set(p); this.loading.set(false); },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }



  update(data: ProfileUpdate): Observable<Profile> {
  return this.http.put(this.urls.update, data).pipe(
    switchMap(() => this.http.get<Profile>(this.urls.get)),
    tap((p) => this._profile.set(p)),
  );
}
  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(this.urls.password, { currentPassword, newPassword });
  }

  clear(): void {
    this._profile.set(null);
  }
}