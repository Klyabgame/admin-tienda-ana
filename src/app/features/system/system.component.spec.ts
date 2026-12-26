import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import SystemComponent from './system.component';

describe('SystemComponent', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(SystemComponent);
    fixture.detectChanges();
    return { fixture, backend: TestBed.inject(HttpTestingController) };
  }

  it('muestra UP con la latencia', async () => {
    const { fixture, backend } = setup();
    backend.expectOne(environment.healthUrl).flush({ status: 'UP' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('operativa');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('ms');
  });

  it('muestra DOWN si la petición falla', async () => {
    const { fixture, backend } = setup();
    backend.expectOne(environment.healthUrl).error(new ProgressEvent('error'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('sin respuesta');
  });
});
