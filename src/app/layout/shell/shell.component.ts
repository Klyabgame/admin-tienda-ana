import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ROLE_LABELS } from '../../core/models/auth.model';
import { ThemeService } from '../../core/theme/theme.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  adminOnly?: boolean;
}

const MOBILE_QUERY = '(max-width: 1023px)';

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
  { label: 'Productos', path: '/productos', icon: 'inventory_2' },
  { label: 'Categorías', path: '/categorias', icon: 'category' },
  { label: 'Usuarios', path: '/usuarios', icon: 'group', adminOnly: true },
  { label: 'Estado del sistema', path: '/sistema', icon: 'monitor_heart' },
];

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a
      class="focus:bg-primary focus:text-on-primary sr-only z-50 rounded px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      href="#contenido"
    >
      Saltar al contenido
    </a>
    <mat-sidenav-container class="h-dvh">
      <mat-sidenav
        [mode]="isMobile() ? 'over' : 'side'"
        [(opened)]="sidenavOpen"
        [attr.aria-label]="'Navegación principal'"
      >
        <div class="flex w-64 flex-col gap-1 p-3">
          <div class="text-primary px-3 py-4 text-xl font-medium">Tienda Ana</div>
          <nav aria-label="Secciones">
            <mat-nav-list>
              @for (item of navItems(); track item.path) {
                <a
                  mat-list-item
                  [routerLink]="item.path"
                  routerLinkActive="bg-secondary-container"
                  #active="routerLinkActive"
                  [attr.aria-current]="active.isActive ? 'page' : null"
                  (click)="onNavigate()"
                >
                  <mat-icon matListItemIcon [fontIcon]="item.icon" />
                  <span matListItemTitle>{{ item.label }}</span>
                </a>
              }
            </mat-nav-list>
          </nav>
        </div>
      </mat-sidenav>
      <mat-sidenav-content class="flex flex-col">
        <mat-toolbar class="sticky top-0 z-10 gap-2">
          <button
            mat-icon-button
            type="button"
            aria-label="Mostrar u ocultar el menú"
            (click)="sidenavOpen.set(!sidenavOpen())"
          >
            <mat-icon fontIcon="menu" />
          </button>
          <h1 class="flex-1 truncate text-lg font-medium">{{ sectionTitle() }}</h1>
          <button
            mat-icon-button
            type="button"
            [attr.aria-label]="theme.isDark() ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'"
            [matTooltip]="theme.isDark() ? 'Tema claro' : 'Tema oscuro'"
            (click)="theme.toggle()"
          >
            <mat-icon [fontIcon]="theme.isDark() ? 'light_mode' : 'dark_mode'" />
          </button>
          <button
            mat-button
            type="button"
            [matMenuTriggerFor]="userMenu"
            aria-label="Menú de usuario"
          >
            <mat-icon fontIcon="account_circle" />
            <span class="hidden sm:inline">{{ auth.user()?.fullName }}</span>
          </button>
          <mat-menu #userMenu="matMenu">
            <div class="px-4 py-2" role="presentation">
              <div class="font-medium">{{ auth.user()?.fullName }}</div>
              <div class="text-on-surface-variant text-sm">{{ roleLabel() }}</div>
            </div>
            <button mat-menu-item type="button" (click)="logout()">
              <mat-icon fontIcon="logout" />
              <span>Cerrar sesión</span>
            </button>
          </mat-menu>
        </mat-toolbar>
        <main id="contenido" class="flex-1 p-4 sm:p-6" tabindex="-1">
          <router-outlet />
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
})
export default class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe(MOBILE_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  protected readonly sidenavOpen = linkedSignal(() => !this.isMobile());

  protected readonly navItems = computed(() =>
    NAV_ITEMS.filter((item) => !item.adminOnly || this.auth.isAdmin()),
  );
  protected readonly roleLabel = computed(() => {
    const role = this.auth.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly sectionTitle = computed(
    () => NAV_ITEMS.find((item) => this.currentUrl().startsWith(item.path))?.label ?? '',
  );

  protected onNavigate(): void {
    if (this.isMobile()) {
      this.sidenavOpen.set(false);
    }
  }

  protected logout(): void {
    this.auth.logout().subscribe();
  }
}
