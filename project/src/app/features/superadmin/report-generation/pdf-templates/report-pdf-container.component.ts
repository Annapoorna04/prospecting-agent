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
  @Input() partNumber: number | null = null;
  @Input() totalParts: number | null = null;
  @Input() startDate: string | null = null;
  @Input() endDate: string | null = null;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    // Ensure change detection runs when component initializes
    this.cdr.detectChanges();
  }

  get reportTitle(): string {
    const baseTitle = this.reportType === 'CompanySummary' 
      ? 'Company Summary Report' 
      : 'Company Expenditure Report';
    
    // Add part number if this is a chunk
    if (this.partNumber !== null && this.totalParts !== null && this.totalParts > 1) {
      return `${baseTitle} - Part ${this.partNumber}`;
    }
    
    return baseTitle;
  }

  get formattedDateInterval(): string {
    if (this.startDate && this.endDate) {
      try {
        const start = new Date(this.startDate);
        const end = new Date(this.endDate);
        const startFormatted = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const endFormatted = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        return `${startFormatted} - ${endFormatted}`;
      } catch {
        return this.timeInterval || '';
      }
    }
    return this.timeInterval || '';
  }

  // Group companies with their statistics and financials
  get groupedCompanyData(): any[] {
    if (!this.reportData?.companies) {
      console.warn('groupedCompanyData: No companies found');
      return [];
    }

    const result = this.reportData.companies.map((company: any) => {
      const companyID = company.companyID;
      
      // Find matching statistics - try multiple property name variations
      const statistics = this.reportData?.companyStatistics?.find(
        (stat: any) => {
          const statID = stat.companyID ?? stat.CompanyID;
          const companyIDNum = Number(companyID);
          const statIDNum = Number(statID);
          
          return (statIDNum === companyIDNum) || 
                 (stat.companyName === company.companyName) ||
                 (stat.CompanyName === company.companyName);
        }
      );
      
      // Find matching financials - try multiple property name variations
      const financials = this.reportData?.companyFinancials?.find(
        (fin: any) => {
          const finID = fin.companyID ?? fin.CompanyID;
          const companyIDNum = Number(companyID);
          const finIDNum = Number(finID);
          
          return (finIDNum === companyIDNum) || 
                 (fin.companyName === company.companyName) ||
                 (fin.CompanyName === company.companyName);
        }
      );

      return {
        company: company,
        statistics: statistics,
        financials: financials
      };
    });
    
    // Debug logging for large datasets
    if (this.reportData.companies.length > 10) {
      const matchedCount = result.filter((r: any) => r.statistics || r.financials).length;
      console.log('groupedCompanyData for large dataset:', {
        totalCompanies: this.reportData.companies.length,
        totalStatistics: this.reportData?.companyStatistics?.length || 0,
        totalFinancials: this.reportData?.companyFinancials?.length || 0,
        matchedCount: matchedCount,
        unmatchedCount: result.length - matchedCount
      });
      
      // Log first few mismatches for debugging
      if (matchedCount < result.length) {
        const unmatched = result.filter((r: any) => !r.statistics && !r.financials).slice(0, 3);
        console.warn('Sample unmatched companies:', unmatched.map((u: any) => ({
          companyID: u.company.companyID,
          companyName: u.company.companyName,
          availableStatIDs: this.reportData?.companyStatistics?.map((s: any) => s.companyID ?? s.CompanyID).slice(0, 5)
        })));
      }
    }
    
    return result;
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

