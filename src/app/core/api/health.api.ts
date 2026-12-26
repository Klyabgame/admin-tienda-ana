import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface HealthResult {
  status: 'UP' | 'DOWN';
  latencyMs: number;
  checkedAt: Date;
}

@Injectable({ providedIn: 'root' })
export class HealthApi {
  private readonly http = inject(HttpClient);

  check(): Observable<HealthResult> {
    const started = performance.now();
    const result = (status: HealthResult['status']): HealthResult => ({
      status,
      latencyMs: Math.round(performance.now() - started),
      checkedAt: new Date(),
    });
    return this.http.get<{ status: string }>(environment.healthUrl).pipe(
      map((body) => result(body.status === 'UP' ? 'UP' : 'DOWN')),
      catchError(() => of(result('DOWN'))),
    );
  }
}
