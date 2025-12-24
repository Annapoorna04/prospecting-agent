import { Component, Input } from '@angular/core';

@Component({
  selector: 'hb-pdf-company-statistics',
  templateUrl: './pdf-company-statistics.component.html',
  styleUrls: ['./pdf-company-statistics.component.scss']
})
export class PdfCompanyStatisticsComponent {
  @Input() statistics: any;
  @Input() companyName?: string;
  @Input() hideCompanyName?: boolean = false;
}

