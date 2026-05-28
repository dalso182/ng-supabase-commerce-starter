import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SeoService } from '../../../core/seo/seo.service';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Inicio</h1>`,
})
export class Home {
  constructor() {
    inject(SeoService).set({
      title: 'Inicio',
      description: 'Bienvenido a Mi Aplicación.',
    });
  }
}
