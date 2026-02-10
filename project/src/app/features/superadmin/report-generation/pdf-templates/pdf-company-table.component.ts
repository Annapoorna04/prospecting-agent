import { Component, Input } from '@angular/core';

@Component({
  selector: 'hb-pdf-company-table',
  templateUrl: './pdf-company-table.component.html',
  styleUrls: ['./pdf-company-table.component.scss']
})
export class PdfCompanyTableComponent {
  @Input() companies: any[] = [];

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return 'N/A';
    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
}

