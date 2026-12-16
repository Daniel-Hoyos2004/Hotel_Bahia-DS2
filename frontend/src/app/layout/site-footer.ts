import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { APP_CONFIG } from '../core/app-config';
import { ApiService } from '../core/api.service';
import { BackendVersion } from '../core/models';

@Component({
  selector: 'app-site-footer',
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.css',
})
export class SiteFooter {
  protected readonly config = inject(APP_CONFIG);
  protected readonly year = new Date().getFullYear();
  protected readonly backend = signal<BackendVersion | null>(null);
  protected readonly backendState = signal<'loading' | 'ok' | 'error'>('loading');

  constructor() {
    inject(ApiService)
      .getBackendVersion()
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe({
        next: (v) => {
          this.backend.set(v);
          this.backendState.set('ok');
        },
        error: () => this.backendState.set('error'),
      });
  }
}
