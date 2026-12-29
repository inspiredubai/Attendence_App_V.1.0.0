import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { HrUser } from '../../models/auth.models';
import { LoginService } from '../../services/login.service';
import { ThemeMode, ThemeService } from '../../services/theme.service';
import { ToastService } from '../../services/toast.service';
import {
  getUserDesignation,
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
  getUserPhotoSrc,
} from '../../shared/user-profile.utils';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
})
export class ProfileComponent implements OnInit, OnDestroy {
  currentUser: HrUser | null = null;
  photoSrc: string | null = null;
  imageFailed = false;
  themeMode: ThemeMode = 'system';

  private readonly subs = new Subscription();

  constructor(
    private loginService: LoginService,
    private themeService: ThemeService,
    private toastService: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.themeService.init();
    this.subs.add(
      this.loginService.user$.subscribe(user => {
        this.currentUser = user;
        this.photoSrc = getUserPhotoSrc(user);
        this.imageFailed = false;
      })
    );
    this.subs.add(
      this.themeService.mode$.subscribe(mode => {
        this.themeMode = mode;
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  get displayName(): string {
    return getUserDisplayName(this.currentUser);
  }

  get userHandle(): string {
    return getUserHandle(this.currentUser);
  }

  get designation(): string {
    return getUserDesignation(this.currentUser);
  }

  get initials(): string {
    return getUserInitials(this.currentUser);
  }

  get staffId(): string | number | null {
    return this.currentUser?.staff_id ?? null;
  }

  setTheme(mode: ThemeMode): void {
    this.themeService.setMode(mode);
  }

  async copyValue(value: string | number | null | undefined, label: string): Promise<void> {
    if (value === null || value === undefined || value === '') return;
    try {
      await navigator.clipboard.writeText(String(value));
      this.toastService.presentToast(`${label} copied`);
    } catch {
      this.toastService.presentToastErrror(`Unable to copy ${label.toLowerCase()}`);
    }
  }

  goToChangePassword(): void {
    void this.router.navigate(['/login/passwordchange']);
  }

  logout(): void {
    this.loginService.logout();
    void this.router.navigate(['/login']);
  }
}
