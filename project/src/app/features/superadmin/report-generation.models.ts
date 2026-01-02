export interface ReportGenerationRequestDTO {
  startDate: string | null;
  endDate: string | null;
  timeInterval: string;
  reportType: 'CompanySummary' | 'CompanyFinancial';
  companyIDs: number[]; // Empty array means "All"
  applyFilterToStats?: boolean; // Apply time filter to statistics (for CompanySummary)
  statsTimeInterval?: string | null; // Separate time interval for statistics filtering
  statsStartDate?: string | null; // Start date for statistics filtering
  statsEndDate?: string | null; // End date for statistics filtering
  applyFilterToFinancials?: boolean; // Apply time filter to financial data (for CompanyFinancial)
  companiesOnly?: boolean; // If true, return only company list without processing statistics/financials
  includeInactiveCompanies?: boolean; // Include inactive companies in the report
  reportFormat?: string; // "detailed" or "summary"
  groupBy?: string; // "none", "plan", "status", "location"
  enableEmail?: boolean;
  recipientEmails?: string[];
  recipientEmail?: string | null; // Single email address to send report to (for manual entry)
}

export interface EmailReportRequestDTO extends ReportGenerationRequestDTO {
  pdfBase64: string;
  fileName: string;
}

