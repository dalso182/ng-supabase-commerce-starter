import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SeoService } from '../../../core/seo/seo.service';

@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Página no encontrada</h1>`,
})
export class NotFound {
  constructor() {
    inject(SeoService).set({
      title: 'Página no encontrada',
      description: 'La página que buscas no existe.',
    });
  }
}
