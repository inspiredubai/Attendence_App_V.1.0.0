import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'appThemeMode';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly modeSubject = new BehaviorSubject<ThemeMode>('system');
  readonly mode$ = this.modeSubject.asObservable();

  private mediaQuery: MediaQueryList | null = null;
  private initialized = false;

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    let saved: ThemeMode = 'system';
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === 'light' || raw === 'dark' || raw === 'system') {
        saved = raw;
      }
    } catch {
      saved = 'system';
    }

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this.mediaQuery.addEventListener('change', () => {
        if (this.modeSubject.value === 'system') {
          this.applyTheme('system');
        }
      });
    }

    this.modeSubject.next(saved);
    this.applyTheme(saved);
  }

  get currentMode(): ThemeMode {
    return this.modeSubject.value;
  }

  setMode(mode: ThemeMode): void {
    this.modeSubject.next(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
    this.applyTheme(mode);
  }

  private applyTheme(mode: ThemeMode): void {
    const isDark =
      mode === 'dark' || (mode === 'system' && !!this.mediaQuery?.matches);
    const root = document.documentElement;
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.classList.toggle('dark-theme', isDark);
    document.body.classList.toggle('dark', isDark);
  }
}
