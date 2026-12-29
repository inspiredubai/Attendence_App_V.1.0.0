import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { HrUser } from '../../models/auth.models';
import { LoginService } from '../../services/login.service';
import {
  getUserDesignation,
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
  getUserPhotoSrc,
} from '../user-profile.utils';

@Component({
  selector: 'app-user-profile-menu',
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <button
      type="button"
      class="erp-profile-trigger"
      (click)="openPopover($event)"
      [attr.aria-label]="'Open profile menu for ' + displayName"
    >
      <span class="erp-avatar-circle">
        <img
          *ngIf="photoSrc && !imageFailed"
          [src]="photoSrc"
          [alt]="displayName"
          (error)="imageFailed = true"
        />
        <span *ngIf="!photoSrc || imageFailed">{{ initials }}</span>
      </span>

      <span class="erp-profile-trigger-text">
        <span class="erp-profile-trigger-name">{{ displayName }}</span>
        <span class="erp-profile-trigger-role">{{ designation }}</span>
      </span>

      <ion-icon name="chevron-down-outline" class="erp-profile-chevron"></ion-icon>
    </button>

    <ion-popover
      class="erp-profile-popover"
      [isOpen]="popoverOpen"
      [event]="popoverEvent"
      (didDismiss)="popoverOpen = false"
      [dismissOnSelect]="true"
    >
      <ng-template>
        <div class="erp-profile-dropdown">
          <div class="erp-profile-summary">
            <span class="erp-avatar-circle erp-avatar-circle--lg">
              <img
                *ngIf="photoSrc && !imageFailed"
                [src]="photoSrc"
                [alt]="displayName"
                (error)="imageFailed = true"
              />
              <span *ngIf="!photoSrc || imageFailed">{{ initials }}</span>
            </span>

            <div class="erp-profile-summary-meta">
              <div class="erp-profile-summary-name">{{ displayName }}</div>
              <div class="erp-profile-summary-handle" *ngIf="userHandle">&#64;{{ userHandle }}</div>
              <div class="erp-profile-summary-role">{{ designation }}</div>
              <div class="erp-profile-summary-id" *ngIf="currentUser?.userId != null">
                ID: {{ currentUser?.userId }}
              </div>
            </div>
          </div>

          <ion-list lines="none" class="erp-popover-list">
            <ion-item button detail="false" class="erp-popover-item" (click)="goToChangePassword()">
              <ion-icon slot="start" name="key-outline"></ion-icon>
              <ion-label>Change Password</ion-label>
            </ion-item>
            <ion-item button detail="false" class="erp-popover-item danger" (click)="logout()">
              <ion-icon slot="start" name="log-out-outline"></ion-icon>
              <ion-label>Logout</ion-label>
            </ion-item>
          </ion-list>
        </div>
      </ng-template>
    </ion-popover>
  `,
})
export class UserProfileMenuComponent implements OnInit, OnDestroy {
  currentUser: HrUser | null = null;
  photoSrc: string | null = null;
  imageFailed = false;
  popoverOpen = false;
  popoverEvent: Event | null = null;

  private sub?: Subscription;

  constructor(
    private loginService: LoginService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.sub = this.loginService.user$.subscribe(user => {
      this.currentUser = user;
      this.photoSrc = getUserPhotoSrc(user);
      this.imageFailed = false;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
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

  openPopover(event: Event): void {
    this.popoverEvent = event;
    this.popoverOpen = true;
  }

  goToChangePassword(): void {
    this.popoverOpen = false;
    void this.router.navigate(['/login/passwordchange']);
  }

  logout(): void {
    this.popoverOpen = false;
    this.loginService.logout();
    void this.router.navigate(['/login']);
  }
}
