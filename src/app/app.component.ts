import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { HrUser } from './models/auth.models';
import { DataService } from './services/data.service';
import { LoginService } from './services/login.service';
import { ThemeService } from './services/theme.service';

interface BottomNavItem {
  label: string;
  icon: string;
  activeIcon: string;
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
  currentUser: HrUser | null = null;
  isApprover = false;
  bottomNav: BottomNavItem[] = [];

  private readonly baseNav: BottomNavItem[] = [
    { label: 'Home', icon: 'grid-outline', activeIcon: 'grid', route: '/home', exact: true },
    { label: 'Leave', icon: 'document-text-outline', activeIcon: 'document-text', route: '/leaveentry' },
  ];

  private readonly approvalNavItem: BottomNavItem = {
    label: 'Approvals',
    icon: 'checkmark-done-outline',
    activeIcon: 'checkmark-done',
    route: '/leave-approval',
  };

  private readonly profileNavItem: BottomNavItem = {
    label: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person',
    route: '/profile',
  };

  private lastCheckedUserId: number | null = null;
  private readonly subs = new Subscription();

  constructor(
    private router: Router,
    private loginService: LoginService,
    private dataService: DataService,
    private themeService: ThemeService
  ) {
    this.rebuildNav();
  }

  ngOnInit(): void {
    this.themeService.init();

    this.subs.add(
      this.loginService.user$.subscribe(user => {
        this.currentUser = user;
        this.updateShellVisibility(this.router.url);
        this.checkApproverAccess(user);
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

  private checkApproverAccess(user: HrUser | null): void {
    const userId = Number(user?.userId || 0);
    if (!userId) {
      this.lastCheckedUserId = null;
      this.isApprover = false;
      this.rebuildNav();
      return;
    }

    if (this.lastCheckedUserId === userId) {
      return;
    }
    this.lastCheckedUserId = userId;

    forkJoin({
      configs: this.dataService.getApprovalConfigs().pipe(catchError(() => of([]))),
      leaves: this.dataService.GetAlLeaveRequest(userId).pipe(catchError(() => of([]))),
    }).subscribe(({ configs, leaves }) => {
      const activeConfigs = Array.isArray(configs) ? configs.filter(c => c?.isActive) : [];
      const inConfigs = activeConfigs.some(c => Number(c?.approverUserId) === userId);
      const hasAssignedLeaves = Array.isArray(leaves) && leaves.length > 0;
      this.isApprover = inConfigs || hasAssignedLeaves;
      this.rebuildNav();
    });
  }

  private rebuildNav(): void {
    this.bottomNav = this.isApprover
      ? [...this.baseNav, this.approvalNavItem, this.profileNavItem]
      : [...this.baseNav, this.profileNavItem];
  }

  private updateShellVisibility(url: string): void {
    const path = (url || '').split('?')[0].split('#')[0];
    const isLoginRoot = path === '' || path === '/' || path === '/login';
    this.showShell = !isLoginRoot && !!this.currentUser;
  }
}
