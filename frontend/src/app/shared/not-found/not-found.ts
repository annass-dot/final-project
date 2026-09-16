import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="container not-found">
      <h1>404</h1>
      <p class="text-muted">This page doesn't exist.</p>
      <a routerLink="/" class="btn btn-primary">Back to Home</a>
    </div>
  `,
  styles: [
    `
      .not-found {
        text-align: center;
        padding: 5rem 1rem;
      }
      h1 {
        font-size: 3rem;
        color: var(--primary);
      }
    `,
  ],
})
export class NotFound {}
