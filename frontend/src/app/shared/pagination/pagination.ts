import { Component, computed, input, output } from '@angular/core';
import { Pagination } from '../../core/models/api-response.model';

@Component({
  selector: 'app-pagination',
  imports: [],
  templateUrl: './pagination.html',
  styleUrl: './pagination.css',
})
export class PaginationComponent {
  pagination = input.required<Pagination>();
  pageChange = output<number>();

  hasPrev = computed(() => this.pagination().page > 1);
  hasNext = computed(() => this.pagination().page < this.pagination().totalPages);

  goTo(page: number): void {
    if (page < 1 || page > this.pagination().totalPages) return;
    this.pageChange.emit(page);
  }
}
