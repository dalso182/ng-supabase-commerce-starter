import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SeoService } from '../../../core/seo/seo.service';

@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Acerca de</h1>`,
})
export class About {
  constructor() {
    inject(SeoService).set({
      title: 'Acerca de',
      description: 'Conoce más sobre Mi Aplicación.',
    });
  }
}
