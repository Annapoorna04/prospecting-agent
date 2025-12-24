import { Component, Input, ChangeDetectorRef, OnInit } from '@angular/core';

@Component({
  selector: 'hb-report-pdf-container',
  templateUrl: './report-pdf-container.component.html',
  styleUrls: ['./report-pdf-container.component.scss', './pdf-styles.scss']
})
export class ReportPdfContainerComponent implements OnInit {
  @Input() reportData: any;
  @Input() reportType: 'CompanySummary' | 'CompanyFinancial' = 'CompanySummary';
  @Input() isSingleCompany: boolean = false;
  @Input() timeInterval: string = '';

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    // Ensure change detection runs when component initializes
    this.cdr.detectChanges();
  }

  get reportTitle(): string {
    if (this.reportType === 'CompanySummary') {
      return 'Company Summary Report';
    } else {
      return 'Company Expenditure Report';
    }
  }

  // Group companies with their statistics and financials
  get groupedCompanyData(): any[] {
    if (!this.reportData?.companies) {
      return [];
    }

    return this.reportData.companies.map((company: any) => {
      const companyID = company.companyID;
      
      // Find matching statistics
      const statistics = this.reportData?.companyStatistics?.find(
        (stat: any) => stat.companyID === companyID || stat.companyName === company.companyName
      );
      
      // Find matching financials
      const financials = this.reportData?.companyFinancials?.find(
        (fin: any) => fin.companyID === companyID || fin.companyName === company.companyName
      );

      return {
        company: company,
        statistics: statistics,
        financials: financials
      };
    });
  }

  // Check if we have multiple companies
  get hasMultipleCompanies(): boolean {
    return (this.reportData?.companies?.length || 0) > 1;
  }

  formatDate(date: string | Date | null | undefined): string {
    if (!date) {
      return 'N/A';
    }
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      if (isNaN(dateObj.getTime())) {
        return 'N/A';
      }
      return dateObj.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'N/A';
    }
  }
}

