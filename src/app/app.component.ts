import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { HrUser } from './models/auth.models';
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

  readonly bottomNav: BottomNavItem[] = [
    { label: 'Home', icon: 'grid-outline', activeIcon: 'grid', route: '/home', exact: true },
    { label: 'Leave', icon: 'document-text-outline', activeIcon: 'document-text', route: '/leaveentry' },
    { label: 'Profile', icon: 'person-outline', activeIcon: 'person', route: '/profile' },
  ];

  private readonly subs = new Subscription();

  constructor(
    private router: Router,
    private loginService: LoginService,
    private themeService: ThemeService
  ) {}

  ngOnInit(): void {
    this.themeService.init();
    this.subs.add(
      this.loginService.user$.subscribe(user => {
        this.currentUser = user;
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

  private updateShellVisibility(url: string): void {
    const path = (url || '').split('?')[0].split('#')[0];
    const isLoginRoot = path === '' || path === '/' || path === '/login';
    this.showShell = !isLoginRoot && !!this.currentUser;
  }
}
