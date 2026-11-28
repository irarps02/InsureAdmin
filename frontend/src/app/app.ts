import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ConfirmDialogComponent, ToastContainerComponent } from './shared/shared.components';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ConfirmDialogComponent, ToastContainerComponent],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark app-navbar shadow-sm">
      <div class="container-fluid px-4">
        <a class="navbar-brand d-flex align-items-center gap-2" routerLink="/dashboard">
          <i class="bi bi-shield-check fs-4"></i>
          <span><strong>InsureAdmin</strong><small class="opacity-75 d-none d-sm-inline ms-2">Policy &amp; Claims</small></span>
        </a>
        <button class="navbar-toggler" type="button" aria-label="Toggle navigation" (click)="menuOpen.set(!menuOpen())">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" [class.show]="menuOpen()">
          <ul class="navbar-nav ms-auto">
            @for (item of nav; track item.path) {
              <li class="nav-item">
                <a class="nav-link" [routerLink]="item.path" routerLinkActive="active" (click)="menuOpen.set(false)">
                  <i class="bi me-1" [class]="item.icon"></i>{{ item.label }}
                </a>
              </li>
            }
          </ul>
        </div>
      </div>
    </nav>

    <main class="container-fluid px-4 py-4">
      <router-outlet />
    </main>

    <footer class="text-center text-muted small py-3 border-top bg-white">
      Insurance Policy and Claims Administration System &middot; Angular + Spring Boot + MySQL
    </footer>

    <app-toast-container />
    <app-confirm-dialog />
  `,
})
export class App {
  protected readonly menuOpen = signal(false);
  protected readonly nav = [
    { path: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
    { path: '/customers', label: 'Customers', icon: 'bi-people' },
    { path: '/products', label: 'Products', icon: 'bi-box-seam' },
    { path: '/policies', label: 'Policies', icon: 'bi-file-earmark-text' },
    { path: '/claims', label: 'Claims', icon: 'bi-clipboard2-pulse' },
    { path: '/documents', label: 'Documents', icon: 'bi-folder2-open' },
  ];
}
