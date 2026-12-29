import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { HrUser } from 'src/app/models/auth.models';
import { LoginService } from 'src/app/services/login.service';
import {
  getUserDesignation,
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
  getUserPhotoSrc,
} from 'src/app/shared/user-profile.utils';

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.scss'],
  standalone: false,
})
export class AttendanceComponent implements OnInit, OnDestroy {
  currentUser: HrUser | null = null;
  photoSrc: string | null = null;
  imageFailed = false;
  private sub?: Subscription;

  constructor(private loginService: LoginService) {}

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
}
