import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="contenedor vacio">
      <h1>No encontramos esa página</h1>
      <p>La dirección no existe o cambió de lugar.</p>
      <a class="btn" routerLink="/">Volver al inicio</a>
    </section>
  `,
  styles: `.vacio { padding: 5rem 0; text-align: center; } .vacio p { margin-inline: auto; }`,
})
export class NotFound {}
