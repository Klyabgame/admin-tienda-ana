import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'ana-admin-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly window = this.document.defaultView;
  private readonly modeState = signal<ThemeMode>(this.initialMode());

  readonly mode = this.modeState.asReadonly();
  readonly isDark = computed(() => this.mode() === 'dark');

  constructor() {
    this.apply(this.modeState());
  }

  toggle(): void {
    const next: ThemeMode = this.isDark() ? 'light' : 'dark';
    this.modeState.set(next);
    this.window?.localStorage.setItem(STORAGE_KEY, next);
    this.apply(next);
  }

  private initialMode(): ThemeMode {
    const stored = this.window?.localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
    return this.window?.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light';
  }

  private apply(mode: ThemeMode): void {
    this.document.documentElement.style.colorScheme = mode;
  }
}
