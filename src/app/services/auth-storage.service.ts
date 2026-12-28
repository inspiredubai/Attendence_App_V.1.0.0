import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { HrUser } from '../models/auth.models';

const USER_STORAGE_KEY = 'userDetails';
const TOKEN_STORAGE_KEY = 'token';

@Injectable({
  providedIn: 'root'
})
export class AuthStorageService {
  private readonly currentUserSubject = new BehaviorSubject<HrUser | null>(this.restoreUser());
  readonly user$ = this.currentUserSubject.asObservable();

  get currentUser(): HrUser | null {
    return this.currentUserSubject.value;
  }

  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token && this.isExpired(token)) {
      this.clearSession();
      return null;
    }
    return token;
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.currentUser;
  }

  saveSession(user: HrUser, token: string): void {
    const parsedUser = {
      ...user,
      faceImageData: this.parseFaceImage(user.faceImage)
    };
    const { passwd: _password, ...persistedUser } = parsedUser;

    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(persistedUser));
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    this.currentUserSubject.next(parsedUser);
  }

  clearSession(): void {
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    this.currentUserSubject.next(null);
  }

  private restoreUser(): HrUser | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const storedUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!token || this.isExpired(token) || !storedUser) {
      this.clearPersistedSession();
      return null;
    }

    try {
      return JSON.parse(storedUser) as HrUser;
    } catch {
      this.clearPersistedSession();
      return null;
    }
  }

  private clearPersistedSession(): void {
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  private parseFaceImage(faceImage: string | null): unknown | null {
    if (!faceImage) {
      return null;
    }
    try {
      return JSON.parse(faceImage) as unknown;
    } catch {
      return null;
    }
  }

  private isExpired(token: string): boolean {
    try {
      const payload = token.split('.')[1];
      if (!payload) {
        return false;
      }
      const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
      return typeof decoded.exp === 'number' && decoded.exp * 1000 <= Date.now();
    } catch {
      return false;
    }
  }
}
