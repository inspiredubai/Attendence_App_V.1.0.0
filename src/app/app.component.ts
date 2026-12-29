import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { MenuController } from '@ionic/angular';
import { Subscription, filter } from 'rxjs';
import { HrUser } from './models/auth.models';
import { LoginService } from './services/login.service';
import {
  getUserDesignation,
  getUserDisplayName,
  getUserHandle,
  getUserInitials,
  getUserPhotoSrc,
} from './shared/user-profile.utils';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  exact?: boolean;
}

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit, OnDestroy {
  showShell = false;
  isCollapsed = false;
  currentUser: HrUser | null = null;
  photoSrc: string | null = null;
  imageFailed = false;

  readonly primaryNav: NavItem[] = [
    { label: 'Dashboard', icon: 'grid-outline', route: '/home', exact: true },
    { label: 'Leave Entry', icon: 'document-text-outline', route: '/leaveentry' },
    // Hidden while check-in/check-out is disabled; re-enable in a future release
    // { label: 'Attendance Summary', icon: 'calendar-outline', route: '/attendancesummary' },
    // { label: 'Smart Punch', icon: 'finger-print-outline', route: '/smartpunch' },
  ];

  readonly attendanceNav: NavItem[] = [
    { label: 'Check-In Details', icon: 'log-in-outline', route: '/attendancedetail' },
    { label: 'Check-Out Details', icon: 'log-out-outline', route: '/Check-Out' },
  ];

  readonly accountNav: NavItem[] = [
    { label: 'Change Password', icon: 'key-outline', route: '/login/passwordchange' },
  ];

  private readonly subs = new Subscription();

  constructor(
    private router: Router,
    private loginService: LoginService,
    private menuController: MenuController
  ) {}

  ngOnInit(): void {
    try {
      this.isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
    } catch {
      this.isCollapsed = false;
    }

    this.subs.add(
      this.loginService.user$.subscribe(user => {
        this.currentUser = user;
        this.photoSrc = getUserPhotoSrc(user);
        this.imageFailed = false;
        this.updateShellVisibility(this.router.url);
      })
    );

    this.subs.add(
      this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(event => {
          this.updateShellVisibility(event.urlAfterRedirects || event.url);
        })
    );

    this.updateShellVisibility(this.router.url);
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

  get displayRole(): string {
    return getUserDesignation(this.currentUser);
  }

  get userInitials(): string {
    return getUserInitials(this.currentUser);
  }

  toggleSidebar(): void {
    this.isCollapsed = !this.isCollapsed;
    try {
      localStorage.setItem('sidebarCollapsed', String(this.isCollapsed));
    } catch {
      // ignore storage errors
    }
  }

  async closeMenu(): Promise<void> {
    await this.menuController.close('erp-main-menu');
  }

  async navigateTo(route: string): Promise<void> {
    await this.menuController.close('erp-main-menu');
    void this.router.navigate([route]);
  }

  async logout(): Promise<void> {
    await this.menuController.close('erp-main-menu');
    this.loginService.logout();
    void this.router.navigate(['/login']);
  }

  private updateShellVisibility(url: string): void {
    const path = (url || '').split('?')[0].split('#')[0];
    const isLoginRoot = path === '' || path === '/' || path === '/login';
    this.showShell = !isLoginRoot && !!this.currentUser;
    void this.menuController.enable(this.showShell, 'erp-main-menu');
  }
}
