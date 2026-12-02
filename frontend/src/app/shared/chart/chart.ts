import { Component, ElementRef, OnDestroy, afterRenderEffect, input, viewChild } from '@angular/core';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  Filler,
} from 'chart.js';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
);

export interface ChartSeries {
  label: string;
  data: number[];
}

/** Colour-blind-safe palette with sufficient contrast on white. */
export const CHART_COLORS = ['#c0392b', '#1f5fa8', '#2e7d32', '#b26a00', '#6a3d9a', '#00838f', '#ad1457', '#455a64'];

/**
 * Reusable, accessible Chart.js wrapper.
 * The canvas is exposed as role="img" with a summary label, and the same data is
 * rendered as a visually-hidden table for screen-reader users (WCAG 1.1.1).
 */
@Component({
  selector: 'app-chart',
  template: `
    <figure class="chart-figure">
      <figcaption class="chart-title">{{ title() }}</figcaption>
      <div class="chart-box" [style.height.px]="height()">
        <canvas #canvas role="img" [attr.aria-label]="ariaSummary()"></canvas>
      </div>
      <table class="sr-only">
        <caption>{{ title() }}</caption>
        <thead>
          <tr>
            <th scope="col">Label</th>
            @for (s of series(); track s.label) {
              <th scope="col">{{ s.label }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (label of labels(); track $index; let i = $index) {
            <tr>
              <th scope="row">{{ label }}</th>
              @for (s of series(); track s.label) {
                <td>{{ s.data[i] }}</td>
              }
            </tr>
          }
        </tbody>
      </table>
    </figure>
  `,
  styles: [
    `
      .chart-figure {
        margin: 0;
        background: var(--card-bg);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 1rem;
        min-width: 0;
      }
      .chart-title {
        font-weight: 700;
        margin-bottom: 0.75rem;
      }
      .chart-box {
        position: relative;
        width: 100%;
      }
    `,
  ],
})
export class ChartComponent implements OnDestroy {
  type = input<'bar' | 'line' | 'doughnut'>('bar');
  title = input.required<string>();
  labels = input.required<string[]>();
  series = input.required<ChartSeries[]>();
  height = input(260);
  horizontal = input(false);

  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart | null = null;

  constructor() {
    afterRenderEffect(() => this.render());
  }

  ariaSummary(): string {
    const parts = this.series().map(
      (s) => `${s.label}: ${this.labels().map((l, i) => `${l} ${s.data[i]}`).join(', ')}`
    );
    return `${this.title()}. ${parts.join('. ')}`;
  }

  private render(): void {
    const type = this.type();
    const isDoughnut = type === 'doughnut';
    const config: ChartConfiguration = {
      type,
      data: {
        labels: this.labels(),
        datasets: this.series().map((s, i) => ({
          label: s.label,
          data: s.data,
          backgroundColor: isDoughnut ? CHART_COLORS : type === 'line' ? `${CHART_COLORS[i]}22` : CHART_COLORS[i],
          borderColor: isDoughnut ? '#fff' : CHART_COLORS[i],
          borderWidth: isDoughnut ? 2 : type === 'line' ? 2 : 0,
          fill: type === 'line',
          tension: 0.3,
          borderRadius: type === 'bar' ? 4 : 0,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: this.horizontal() ? 'y' : 'x',
        plugins: {
          legend: { display: isDoughnut || this.series().length > 1, position: 'bottom' },
        },
        scales: isDoughnut ? {} : { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    };

    this.chart?.destroy();
    this.chart = new Chart(this.canvas().nativeElement, config);
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}
