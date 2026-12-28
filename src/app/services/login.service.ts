import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { Observable, tap } from 'rxjs';
import { HrUser, LoginRequest, LoginResponse } from '../models/auth.models';
import { AuthStorageService } from './auth-storage.service';

@Injectable({
  providedIn: 'root'
})
export class LoginService {
  readonly user$ = this.authStorage.user$;
  readonly baseUrl = environment.apiRootURL;

  constructor(
    private httpClient: HttpClient,
    private authStorage: AuthStorageService
  ) {}

  get currentUser(): HrUser | null {
    return this.authStorage.currentUser;
  }

  isAuthenticated(): boolean {
    return this.authStorage.isAuthenticated();
  }

  public changePassword(userId: number, password: string): Observable<unknown> {
    const url = `${this.baseUrl}UpdateUser?userId=${userId}&password=${encodeURIComponent(password)}`;
    return this.httpClient.post<unknown>(url, {});
  }

  public loginRequest(data: LoginRequest): Observable<LoginResponse> {
    return this.httpClient.post<LoginResponse>(`${this.baseUrl}Login`, data).pipe(
      tap(response => {
        if (this.isSuccessfulLogin(response) && response.result && response.token) {
          this.authStorage.saveSession(response.result, response.token);
        }
      })
    );
  }

  isSuccessfulLogin(response: LoginResponse | null | undefined): response is LoginResponse & { result: HrUser; token: string } {
    return response?.valid === true
      && response.error !== true
      && !!response.result
      && typeof response.result === 'object'
      && typeof response.token === 'string'
      && response.token.length > 0;
  }

  logout(): void {
    this.authStorage.clearSession();
  }
}
