export interface ReportGenerationRequestDTO {
  startDate: string | null;
  endDate: string | null;
  timeInterval: string;
  reportType: 'CompanySummary' | 'CompanyFinancial';
  companyIDs: number[]; // Empty array means "All"
  applyFilterToStats: boolean;
  companiesOnly?: boolean; // If true, return only company list without processing statistics/financials
  enableEmail?: boolean;
  recipientEmails?: string[];
}

export interface EmailReportRequestDTO extends ReportGenerationRequestDTO {
  pdfBase64: string;
  fileName: string;
}

