import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthStorageService } from './auth-storage.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private authStorage: AuthStorageService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    return this.authStorage.isAuthenticated() || this.router.createUrlTree(['/login']);
  }
}
