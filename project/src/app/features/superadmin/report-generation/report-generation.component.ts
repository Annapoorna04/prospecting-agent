import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ReportPdfService } from '../../../shared/services/report-pdf.service';
import { ReportGenerationRequestDTO, EmailReportRequestDTO } from '../report-generation.models';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { isPlatformBrowser } from '@angular/common';
import { SuperAdminPrivilegeService } from '../services/super-admin-privilege.service';
import { Router } from '@angular/router';
import { Subject, interval } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';

@Component({
  selector: 'hb-report-generation',
  templateUrl: './report-generation.component.html',
  styleUrls: ['./report-generation.component.scss']
})
export class ReportGenerationComponent implements OnInit, OnDestroy {
  reportForm: FormGroup;
  
  timeIntervals = [
    { label: 'Last 1 Day', value: '1day' },
    { label: 'Last 1 Week', value: '1week' },
    { label: 'Last 1 Month', value: '1month' },
    { label: 'Last 3 Months', value: '3months' },
    { label: 'Last 6 Months', value: '6months' },
    { label: 'Last 1 Year', value: '1year' },
    { label: 'All from Beginning', value: 'all' },
    { label: 'Custom Range', value: 'custom' }
  ];

  reportTypes = [
    { label: 'Company Summary Report', value: 'CompanySummary' },
    { label: 'Company Expenditure Report', value: 'CompanyFinancial' },
    { label: 'Total Interview Report', value: 'TotalInterview' }
  ];

  groupByOptions = [
    { label: 'No Grouping', value: 'none' },
    { label: 'By Subscription Plan', value: 'plan' },
    { label: 'By Company Status', value: 'status' },
    { label: 'By Location', value: 'location' }
  ];

  companies: any[] = [];
  superAdmins: any[] = [];

  selectedCompanies: any[] = [];
  selectedSuperAdmins: any[] = [];

  showCustomDateRange = false;
  showStatsCustomDateRange = false;
  isGenerating = false;
  generatedReportData: any = null;
  pdfBlobUrl: string | null = null;
  pdfSafeUrl: SafeResourceUrl | null = null;
  pdfFileName: string = '';
  // For multiple PDFs (chunked generation)
  pdfBlobs: Array<{ url: string, safeUrl: SafeResourceUrl, fileName: string, blob: Blob }> = [];

  // Async job tracking
  reportJobId: number | null = null;
  reportProgress = {
    status: '', // 'Pending' | 'Processing' | 'GeneratingPDF' | 'Completed' | 'Failed' | 'Cancelled'
    progressPercentage: 0,
    totalCompanies: 0,
    processedCompanies: 0,
    currentStep: '', // Current step description
    pdfGenerationProgress: {
      currentChunk: 0,
      totalChunks: 0,
      message: ''
    }
  };
  private destroy$ = new Subject<void>();
  private pollingSubscription: any = null;

  // Privilege checks
  canView: boolean = false;
  canUpdate: boolean = false;
  canDelete: boolean = false;

  constructor(
    private fb: FormBuilder,
    private superAdminService: SuperAdminServiceService,
    private messageService: MessageService,
    private spinnerService: LoadingSpinnerService,
    private reportPdfService: ReportPdfService,
    private sanitizer: DomSanitizer,
    private privilegeService: SuperAdminPrivilegeService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.reportForm = this.fb.group({
      timeInterval: ['1week', Validators.required],
      startDate: [null],
      endDate: [null],
      reportType: ['CompanySummary', Validators.required],
      enableEmail: [false],
      companySelection: ['all'],
      showAdvancedOptions: [false], // Toggle to show/hide advanced options
      applyFilterToStats: [false], // Apply date filter to statistics (for CompanySummary)
      statsTimeInterval: ['1week'], // Separate time interval for statistics filtering
      statsStartDate: [null],
      statsEndDate: [null],
      applyFilterToFinancials: [false], // Apply date filter to financial data (for CompanyFinancial)
      includeInactiveCompanies: [false], // Include inactive companies in report
      groupBy: ['none'], // 'none', 'plan', 'status', 'location'
      recipientEmail: [null] // Email address to send report to (optional)
    });
  }

  ngOnInit(): void {
    // Check privileges
    this.checkPrivileges();
    
    // If user doesn't have View permission, redirect or show access denied
    if (!this.canView) {
      this.messageService.add({
        severity: 'error',
        summary: 'Access Denied',
        detail: 'You do not have permission to view Generate Report.',
        life: 5000
      });
      this.router.navigate(['/superAdmin/dashboard']);
      return;
    }

    this.loadSuperAdmins();
    this.setupFormWatchers();
  }

  /**
   * Check user privileges for Generate Report feature
   */
  checkPrivileges(): void {
    this.canView = this.privilegeService.hasPrivilege('Generate Report', 'View');
    this.canUpdate = this.privilegeService.hasPrivilege('Generate Report', 'Update');
    this.canDelete = this.privilegeService.hasPrivilege('Generate Report', 'Update/Delete');
  }

  setupFormWatchers(): void {
    this.reportForm.get('timeInterval')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        // Only show custom date range if not selecting specific companies
        if (this.reportForm.get('companySelection')?.value !== 'selected') {
          this.showCustomDateRange = value === 'custom';
          if (value !== 'custom' && value !== 'all') {
            this.reportForm.patchValue({ startDate: null, endDate: null }, { emitEvent: false });
          } else if (value === 'all') {
            // For "all", explicitly set dates to null
            this.reportForm.patchValue({ startDate: null, endDate: null }, { emitEvent: false });
          }
        }
      });

    // Watch for company selection changes
    this.reportForm.get('companySelection')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        if (value === 'selected') {
          // When selecting specific companies, disable time interval
          // Reset time interval to default and clear custom dates
          this.reportForm.patchValue({ 
            timeInterval: '1week',
            startDate: null, 
            endDate: null 
          }, { emitEvent: false });
          this.showCustomDateRange = false;
        }
      });

    // Watch for statistics time interval changes
    this.reportForm.get('statsTimeInterval')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        this.showStatsCustomDateRange = value === 'custom';
        if (value !== 'custom' && value !== 'all') {
          this.reportForm.patchValue({ statsStartDate: null, statsEndDate: null }, { emitEvent: false });
        } else if (value === 'all') {
          this.reportForm.patchValue({ statsStartDate: null, statsEndDate: null }, { emitEvent: false });
        }
      });

    // Load companies on init since we always need them
    this.loadCompanies();
  }

  getCurrentDate(): Date {
    return new Date();
  }

  getMaxDateForStartDate(): Date {
    return this.reportForm.get('endDate')?.value || new Date();
  }

  loadSuperAdmins(): void {
    this.superAdminService.getSupportUsers().subscribe({
      next: (response: any) => {
        if (response.success && response.data?.supportUsers) {
          this.superAdmins = response.data.supportUsers.map((admin: any) => ({
            label: `${admin.firstName} ${admin.lastName} (${admin.email})`,
            value: admin.email,
            userId: admin.userID
          }));
        }
      },
      error: (error) => {
        console.error('Error loading super admins:', error);
      }
    });
  }

  loadCompanies(): void {
    const payload = {
      searchParameter: '',
      startDate: null,
      endDate: null,
      status: [],
      planType: [],
      sortByNew: false,
      pageOffSet: 1,
      pageSize: 10000
    };

    this.superAdminService.getSuperAdminProfile(payload).subscribe({
      next: (response: any) => {
        if (response.success && response.data?.companyProfiles) {
          this.companies = response.data.companyProfiles.map((company: any) => ({
            label: `${company.companyName} (${company.companyID})`,
            value: company.companyID,
            name: company.companyName
          }));
        }
      },
      error: (error) => {
        console.error('Error loading companies:', error);
      }
    });
  }


  calculateDateRange(interval: string): { startDate: Date | null, endDate: Date | null } {
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    let startDate = new Date();

    switch (interval) {
      case '1day':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case '1week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '1month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(startDate.getMonth() - 6);
        break;
      case '1year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      case 'all':
        // For "all", return null dates to include all data from beginning
        return { startDate: null, endDate: null };
      default:
        return { startDate: null, endDate: null };
    }

    startDate.setHours(0, 0, 0, 0);
    return { startDate, endDate };
  }

  async generateReport(): Promise<void> {
    // Check if user has Update permission
    if (!this.canUpdate) {
      this.messageService.add({
        severity: 'error',
        summary: 'Access Denied',
        detail: 'You do not have permission to generate reports.',
        life: 5000
      });
      return;
    }

    // RESET STATE: Stop any existing polling and clean up previous state
    this.stopPolling();
    this.reportJobId = null;
    
    // Clean up previous PDF URLs
    if (isPlatformBrowser(this.platformId)) {
      if (this.pdfBlobUrl) {
        window.URL.revokeObjectURL(this.pdfBlobUrl);
        this.pdfBlobUrl = null;
        this.pdfSafeUrl = null;
        this.pdfFileName = '';
      }
      this.pdfBlobs.forEach(pdf => {
        window.URL.revokeObjectURL(pdf.url);
      });
      this.pdfBlobs = [];
    }
    
    // Reset generated report data
    this.generatedReportData = null;

    if (this.reportForm.invalid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation Error',
        detail: 'Please fill all required fields'
      });
      return;
    }

    const formValue = this.reportForm.value;
    let startDate: Date | null = null;
    let endDate: Date | null = null;

    if (formValue.timeInterval === 'custom') {
      startDate = formValue.startDate;
      endDate = formValue.endDate;
      if (!startDate || !endDate) {
        this.messageService.add({
          severity: 'warn',
          summary: 'Validation Error',
          detail: 'Please select custom date range'
        });
        return;
      }
    } else {
      const dateRange = this.calculateDateRange(formValue.timeInterval);
      startDate = dateRange.startDate;
      endDate = dateRange.endDate;
    }

    // Calculate statistics date range if applyFilterToStats is enabled
    let statsStartDate: Date | null = null;
    let statsEndDate: Date | null = null;
    if (formValue.applyFilterToStats && formValue.reportType === 'CompanySummary') {
      if (formValue.statsTimeInterval === 'custom') {
        statsStartDate = formValue.statsStartDate;
        statsEndDate = formValue.statsEndDate;
        if (!statsStartDate || !statsEndDate) {
          this.messageService.add({
            severity: 'warn',
            summary: 'Validation Error',
            detail: 'Please select custom date range for statistics filter'
          });
          return;
        }
      } else {
        const statsDateRange = this.calculateDateRange(formValue.statsTimeInterval);
        statsStartDate = statsDateRange.startDate;
        statsEndDate = statsDateRange.endDate;
      }
    }

    const payload: ReportGenerationRequestDTO = {
      startDate: startDate ? startDate.toISOString() : null,
      endDate: endDate ? endDate.toISOString() : null,
      timeInterval: formValue.timeInterval,
      reportType: formValue.reportType,
      companyIDs: formValue.companySelection === 'all' ? [] : this.selectedCompanies.map(c => c.value || c),
      applyFilterToStats: formValue.reportType === 'CompanySummary' ? formValue.applyFilterToStats : false,
      statsTimeInterval: formValue.applyFilterToStats && formValue.reportType === 'CompanySummary' ? formValue.statsTimeInterval : null,
      statsStartDate: statsStartDate ? statsStartDate.toISOString() : null,
      statsEndDate: statsEndDate ? statsEndDate.toISOString() : null,
      applyFilterToFinancials: formValue.reportType === 'CompanyFinancial' ? formValue.applyFilterToFinancials : false,
      includeInactiveCompanies: formValue.includeInactiveCompanies || false,
      groupBy: formValue.groupBy || 'none',
      recipientEmail: formValue.recipientEmail || null // Email address to send report to
    };

    this.isGenerating = true;
    
    // Initialize progress tracking
    this.reportProgress = {
      status: 'Pending',
      progressPercentage: 0,
      totalCompanies: formValue.companySelection === 'all' ? this.companies.length : this.selectedCompanies.length,
      processedCompanies: 0,
      currentStep: 'Initializing report generation...',
      pdfGenerationProgress: {
        currentChunk: 0,
        totalChunks: 0,
        message: ''
      }
    };
    
    // No spinner needed - progress UI handles visual feedback

    // Check if we should use async approach (for large datasets)
    const totalCompanies = formValue.companySelection === 'all' 
      ? this.companies.length 
      : this.selectedCompanies.length;
    const shouldUseAsync = totalCompanies > 5 || 
                          ['6months', '1year'].includes(formValue.timeInterval) ||
                          formValue.companySelection === 'all';
    
    // Always use backend PDF generation (async approach)
    await this.generateReportWithBackendPdf(payload, formValue);
  }

  private async generateReportWithIndividualFetch(payload: ReportGenerationRequestDTO, formValue: any): Promise<void> {
    try {
      // Step 1: Fetch list of companies ONLY (without processing statistics)
      const companiesPayload: ReportGenerationRequestDTO = {
        startDate: payload.startDate,
        endDate: payload.endDate,
        timeInterval: payload.timeInterval,
        reportType: 'CompanySummary' as 'CompanySummary' | 'CompanyFinancial',
        companyIDs: payload.companyIDs, // Empty array means all companies
        applyFilterToStats: false,
        companiesOnly: true // NEW: Flag to skip statistics processing
      };

      const companiesResponse = await this.superAdminService.generateReport(companiesPayload).toPromise();
      
      if (!companiesResponse?.success || !companiesResponse?.data?.companies) {
        throw new Error('Failed to fetch companies list');
      }

      const companies = companiesResponse.data.companies;
      const totalCompanies = companies.length;

      if (totalCompanies === 0) {
        this.reportProgress.status = 'Failed';
        this.reportProgress.currentStep = 'No companies found for the selected criteria';
        this.isGenerating = false;
        return;
      }
      
      // Update progress
      this.reportProgress.status = 'Processing';
      this.reportProgress.totalCompanies = totalCompanies;
      this.reportProgress.currentStep = `Found ${totalCompanies} companies. Fetching detailed data...`;

      // Step 2: Fetch each company's data individually
      const mergedData: any = {
        companies: companies,
        totalCompanyCount: totalCompanies,
        companyStatistics: payload.reportType === 'CompanySummary' ? [] : undefined,
        companyFinancials: payload.reportType === 'CompanyFinancial' ? [] : undefined
      };

      let processedCount = 0;
      const errors: string[] = [];

      // Process companies in batches to avoid overwhelming the server
      const batchSize = 5;
      for (let i = 0; i < companies.length; i += batchSize) {
        const batch = companies.slice(i, i + batchSize);
        
        // Process batch in parallel
        const batchPromises = batch.map(async (company: any) => {
          try {
            const singleCompanyPayload = {
              companyID: company.companyID,
              startDate: payload.startDate,
              endDate: payload.endDate,
              timeInterval: payload.timeInterval,
              reportType: payload.reportType,
              applyFilterToStats: payload.applyFilterToStats
            };

            const response = await this.superAdminService.getSingleCompanyReportData(singleCompanyPayload).toPromise();
            
            if (response?.success && response?.data) {
              // Handle both camelCase and PascalCase property names
              const statistics = response.data.statistics || response.data.Statistics;
              const financial = response.data.financial || response.data.Financial;
              
              if (payload.reportType === 'CompanySummary' && statistics) {
                mergedData.companyStatistics.push(statistics);
              } else if (payload.reportType === 'CompanyFinancial' && financial) {
                // Normalize property names to camelCase for consistency
                const accountDetails = financial.accountDetails || financial.AccountDetails;
                
                const normalizedAccountDetails = accountDetails ? {
                  // Normalize top-level properties
                  currentPlan: accountDetails.currentPlan || accountDetails.CurrentPlan || '',
                  amountPaid: accountDetails.amountPaid ?? accountDetails.AmountPaid ?? 0,
                  paymentMethod: accountDetails.paymentMethod || accountDetails.PaymentMethod || '',
                  totalPoints: accountDetails.totalPoints ?? accountDetails.TotalPoints ?? 0,
                  creditsUsed: accountDetails.creditsUsed ?? accountDetails.CreditsUsed ?? 0,
                  creditsRemaining: accountDetails.creditsRemaining ?? accountDetails.CreditsRemaining ?? 0,
                  // Normalize nested CreditUsageByFeature array
                  creditUsageByFeature: (accountDetails.creditUsageByFeature || accountDetails.CreditUsageByFeature || []).map((feature: any) => ({
                    featureCode: feature.featureCode || feature.FeatureCode || '',
                    featureName: feature.featureName || feature.FeatureName || '',
                    pointsUsed: feature.pointsUsed ?? feature.PointsUsed ?? 0,
                    usageCount: feature.usageCount ?? feature.UsageCount ?? 0,
                    costPerUse: feature.costPerUse ?? feature.CostPerUse ?? 0,
                    averagePointsPerUse: feature.averagePointsPerUse ?? feature.AveragePointsPerUse ?? 0
                  })),
                  // Normalize SubscriptionPlanDetails
                  subscriptionPlanDetails: accountDetails.subscriptionPlanDetails || accountDetails.SubscriptionPlanDetails ? {
                    planStartDate: accountDetails.subscriptionPlanDetails?.planStartDate || accountDetails.SubscriptionPlanDetails?.PlanStartDate,
                    planEndDate: accountDetails.subscriptionPlanDetails?.planEndDate || accountDetails.SubscriptionPlanDetails?.PlanEndDate,
                    paymentCycle: accountDetails.subscriptionPlanDetails?.paymentCycle || accountDetails.SubscriptionPlanDetails?.PaymentCycle || '',
                    autoRenewal: accountDetails.subscriptionPlanDetails?.autoRenewal ?? accountDetails.SubscriptionPlanDetails?.AutoRenewal ?? false,
                    onHold: accountDetails.subscriptionPlanDetails?.onHold ?? accountDetails.SubscriptionPlanDetails?.OnHold ?? false,
                    daysRemaining: accountDetails.subscriptionPlanDetails?.daysRemaining ?? accountDetails.SubscriptionPlanDetails?.DaysRemaining ?? 0
                  } : undefined
                } : {
                  // Provide default empty structure if accountDetails is missing
                  currentPlan: '',
                  amountPaid: 0,
                  paymentMethod: '',
                  totalPoints: 0,
                  creditsUsed: 0,
                  creditsRemaining: 0,
                  creditUsageByFeature: [],
                  subscriptionPlanDetails: undefined
                };
                
                const normalizedFinancial = {
                  companyID: financial.companyID || financial.CompanyID,
                  companyName: financial.companyName || financial.CompanyName,
                  accountDetails: normalizedAccountDetails,
                  pointsUsage: financial.pointsUsage || financial.PointsUsage
                };
                mergedData.companyFinancials.push(normalizedFinancial);
              }
            }
            
            processedCount++;
            
            // Update progress bar
            // Progress range: Data fetching = 0-60%, PDF generation = 60-100%
            this.reportProgress.processedCompanies = processedCount;
            const dataFetchProgress = processedCount / totalCompanies; // 0 to 1
            this.reportProgress.progressPercentage = Math.round(dataFetchProgress * 60); // Map to 0-60%
            this.reportProgress.currentStep = `Fetching data for company ${processedCount} of ${totalCompanies}...`;
          } catch (error: any) {
            errors.push(`Company ${company.companyName} (ID: ${company.companyID}): ${error?.message || 'Unknown error'}`);
            processedCount++;
          }
        });

        await Promise.all(batchPromises);
      }

      // Update progress - data fetching complete
      if (errors.length > 0) {
        this.reportProgress.currentStep = `Data fetched with ${errors.length} error(s). ${processedCount} of ${totalCompanies} companies processed. Preparing PDF...`;
      } else {
        this.reportProgress.currentStep = `Data fetched successfully for all ${totalCompanies} companies. Preparing PDF...`;
      }
      
      // Step 3: Generate PDF with merged data
      this.generatePDFFromData(mergedData, payload, formValue);

    } catch (error: any) {
      this.isGenerating = false;
      this.reportProgress.status = 'Failed';
      this.reportProgress.currentStep = error?.message || 'Error fetching report data. Please try again.';
      console.error('Error generating report:', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: error?.message || 'Error generating report. Please try again.'
      });
    }
  }

  private generateReportOriginal(payload: ReportGenerationRequestDTO, formValue: any): void {
    this.reportProgress.status = 'Processing';
    this.reportProgress.currentStep = 'Fetching report data from server...';
    
    this.superAdminService.generateReport(payload).subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          this.reportProgress.currentStep = 'Data received. Preparing PDF generation...';
          this.generatePDFFromData(response.data, payload, formValue);
        } else {
          this.reportProgress.status = 'Failed';
          this.reportProgress.currentStep = response.message || 'Error generating report';
          this.isGenerating = false;
        }
      },
      error: (error: any) => {
        this.isGenerating = false;
        console.error('Error generating report (full error):', error);
        console.error('Error generating report (error.error):', error?.error);
        
        // Show more detailed error message if available
        // Handle both HttpErrorResponse and string errors
        let errorDetail = 'Error generating report. Please try again.';
        
        if (typeof error === 'string') {
          errorDetail = error;
        } else if (error?.error) {
          // HttpErrorResponse with error body
          if (typeof error.error === 'string') {
            errorDetail = error.error;
          } else if (error.error?.message) {
            errorDetail = error.error.message;
          } else if (error.error?.Message) {
            errorDetail = error.error.Message;
          } else if (error.error?.error) {
            errorDetail = error.error.error;
          }
        } else if (error?.status === 400) {
          errorDetail = 'Invalid request. The selected time interval may be too large or contain invalid data. Please try a shorter time period.';
        } else if (error?.status === 500) {
          errorDetail = 'Server error. Please try again later.';
        }
        
        this.reportProgress.status = 'Failed';
        this.reportProgress.currentStep = errorDetail;
      }
    });
  }

  private generatePDFFromData(reportData: any, payload: ReportGenerationRequestDTO, formValue: any): void {
    this.generatedReportData = reportData;
    
    const companyCount = reportData?.companies?.length || 0;
    const isChunked = companyCount > 5;
    
    // Update progress to show PDF generation has started
    // Progress range: Data processing = 0-60%, PDF generation = 60-100%
    this.reportProgress.status = 'GeneratingPDF';
    this.reportProgress.currentStep = isChunked 
      ? `Preparing to generate ${companyCount} companies in chunks...`
      : 'Generating PDF report...';
    // Start PDF generation at 60% (data processing is complete)
    this.reportProgress.progressPercentage = 60;
    
    // Log for debugging
    console.log('generatePDFFromData called with:', {
      reportDataKeys: Object.keys(reportData || {}),
      companiesCount: companyCount,
      companyStatisticsCount: reportData?.companyStatistics?.length || 0,
      companyFinancialsCount: reportData?.companyFinancials?.length || 0,
      payload: payload,
      isChunked: isChunked
    });

    // Progress callback for PDF generation - update progress bar
    // Progress range: Data processing = 0-60%, PDF generation = 60-100%
    const progressCallback = isChunked ? (progress: { currentChunk: number, totalChunks: number, message: string }) => {
      // Calculate chunk progress as percentage (0-100%)
      const chunkProgress = progress.currentChunk / progress.totalChunks;
      // Map to overall progress: 60% (start) + 40% (range) * chunkProgress
      const overallProgress = 60 + Math.round(chunkProgress * 40);
      this.reportProgress.pdfGenerationProgress = {
        currentChunk: progress.currentChunk,
        totalChunks: progress.totalChunks,
        message: progress.message
      };
      this.reportProgress.currentStep = progress.message;
      this.reportProgress.progressPercentage = Math.min(overallProgress, 99); // Cap at 99% until complete
    } : undefined; // Single PDF doesn't use progress callback, will show 60% until complete

    this.reportPdfService.generateReportPDF(reportData, payload, progressCallback).then((result: any) => {
      // Only execute browser-specific code if running in browser
      if (isPlatformBrowser(this.platformId)) {
        // Clean up previous PDF URLs if exist
        if (this.pdfBlobUrl) {
          window.URL.revokeObjectURL(this.pdfBlobUrl);
        }
        this.pdfBlobs.forEach(pdf => {
          window.URL.revokeObjectURL(pdf.url);
        });
        
        // Check if result is object with individual and merged PDFs (new format)
        if (result && typeof result === 'object' && 'individual' in result && 'merged' in result) {
          // New format: { individual: Blob[], merged: Blob | null }
          const { individual, merged } = result;
          
          // Handle individual PDFs
          this.pdfBlobs = individual.map((blob: Blob, index: number) => {
            const url = window.URL.createObjectURL(blob);
            return {
              url: url,
              safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl(url),
              fileName: `Hiperbrains_Report_Part${index + 1}_${new Date().toISOString().split('T')[0]}.pdf`,
              blob: blob
            };
          });
          
          // Handle merged PDF if available
          if (merged) {
            const mergedUrl = window.URL.createObjectURL(merged);
            this.pdfBlobUrl = mergedUrl;
            this.pdfSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(mergedUrl);
            this.pdfFileName = `Hiperbrains_Report_Merged_${new Date().toISOString().split('T')[0]}.pdf`;
          } else {
            this.pdfBlobUrl = null;
            this.pdfSafeUrl = null;
            this.pdfFileName = '';
          }
          
          // Update progress to completed
          this.reportProgress.status = 'Completed';
          this.reportProgress.currentStep = merged 
            ? `Successfully generated ${individual.length} PDF parts and 1 merged PDF`
            : `Successfully generated ${individual.length} PDF report(s)`;
          this.reportProgress.progressPercentage = 100;
        }
        // Check if result is array (multiple PDFs) - legacy format
        else if (Array.isArray(result)) {
          // Multiple PDFs - chunked generation (legacy)
          this.pdfBlobs = result.map((blob, index) => {
            const url = window.URL.createObjectURL(blob);
            return {
              url: url,
              safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl(url),
              fileName: `Hiperbrains_Report_Part${index + 1}_${new Date().toISOString().split('T')[0]}.pdf`,
              blob: blob
            };
          });
          // Clear single PDF properties
          this.pdfBlobUrl = null;
          this.pdfSafeUrl = null;
          this.pdfFileName = '';
          
          // Update progress to completed
          this.reportProgress.status = 'Completed';
          this.reportProgress.currentStep = `Successfully generated ${result.length} PDF report(s)`;
          this.reportProgress.progressPercentage = 100;
        } else {
          // Single PDF
          const url = window.URL.createObjectURL(result);
          this.pdfBlobUrl = url;
          this.pdfSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
          this.pdfFileName = `Hiperbrains_Report_${new Date().toISOString().split('T')[0]}.pdf`;
          // Clear multiple PDFs
          this.pdfBlobs = [];
          
          // Update progress to completed
          this.reportProgress.status = 'Completed';
          this.reportProgress.currentStep = 'PDF report generated successfully';
          this.reportProgress.progressPercentage = 100;
        }
        
        // Scroll to PDF viewer section
        setTimeout(() => {
          const pdfViewerElement = document.getElementById('pdf-viewer-section');
          if (pdfViewerElement) {
            pdfViewerElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }

      // Email sending temporarily disabled
      // if (formValue.enableEmail && this.selectedSuperAdmins.length > 0) {
      //   const pdfToEmail = Array.isArray(result) ? result[0] : result;
      //   this.sendEmailReport(pdfToEmail, this.pdfFileName, payload);
      // }

      this.isGenerating = false;
    }).catch((error) => {
      console.error('Error generating PDF:', error);
     
      // Update progress to show error
      this.reportProgress.status = 'Failed';
      this.reportProgress.currentStep = error?.message || 'Error generating PDF report. Please try again.';
      this.reportProgress.progressPercentage = 0;
      
      this.isGenerating = false;
    });
  }

  downloadPDF(pdfIndex?: number): void {
    if (!isPlatformBrowser(this.platformId)) {
      return; // Can't download on server
    }
    
    // If pdfIndex is provided, download specific PDF from array
    if (pdfIndex !== undefined && this.pdfBlobs[pdfIndex]) {
      const pdf = this.pdfBlobs[pdfIndex];
      const a = document.createElement('a');
      a.href = pdf.url;
      a.download = pdf.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: `Part ${pdfIndex + 1} downloaded successfully`
      });
    } else if (this.pdfBlobUrl && this.pdfFileName) {
      // Merged PDF or single PDF download
      const a = document.createElement('a');
      a.href = this.pdfBlobUrl;
      a.download = this.pdfFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Report downloaded successfully'
      });
    }
  }

  downloadAllIndividualPDFs(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return; // Can't download on server
    }
    
    if (this.pdfBlobs.length > 0) {
      // Download all PDFs (staggered to avoid browser blocking)
      this.pdfBlobs.forEach((pdf, index) => {
        setTimeout(() => {
          const a = document.createElement('a');
          a.href = pdf.url;
          a.download = pdf.fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }, index * 200); // Stagger downloads by 200ms
      });
      
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: `Downloading ${this.pdfBlobs.length} PDF report(s)...`
      });
    }
  }

  ngOnDestroy(): void {
    // Clean up all subscriptions
    this.destroy$.next();
    this.destroy$.complete();
    
    // Clean up blob URL to prevent memory leaks (only in browser)
    if (isPlatformBrowser(this.platformId)) {
      if (this.pdfBlobUrl) {
        window.URL.revokeObjectURL(this.pdfBlobUrl);
      }
      // Clean up multiple PDF URLs
      this.pdfBlobs.forEach(pdf => {
        window.URL.revokeObjectURL(pdf.url);
      });
    }
    
    // Stop polling if active
    this.stopPolling();
  }

  private async startAsyncReportGeneration(payload: ReportGenerationRequestDTO, formValue: any): Promise<void> {
    try {
      // Start async job - get JobID immediately
      const response = await this.superAdminService.startReportGeneration(payload).toPromise();
      
      if (!response?.success || !response?.data) {
        throw new Error('Failed to start report generation');
      }
      
      this.reportJobId = response.data;
      
      // Update progress
      this.reportProgress.status = 'Pending';
      this.reportProgress.currentStep = `Report generation started. Processing in background...`;
      
      // Start polling for status
      await this.pollReportStatus(formValue);
      
    } catch (error: any) {
      this.isGenerating = false;
      console.error('Error starting async report generation:', error);
      this.reportProgress.status = 'Failed';
      this.reportProgress.currentStep = error?.message || 'Error starting report generation. Please try again.';
    }
  }

  private async pollReportStatus(formValue: any): Promise<void> {
    if (!this.reportJobId) return;
    
    const maxPollTime = 15 * 60 * 1000; // 15 minutes max
    const pollInterval = 3000; // Poll every 3 seconds
    const startTime = Date.now();
    
    const poll = async (): Promise<void> => {
      try {
        // Check if we've exceeded max time
        if (Date.now() - startTime > maxPollTime) {
          throw new Error('Report generation timeout. Please check later or try with a smaller dataset.');
        }
        
        // Get current status
        const statusResponse = await this.superAdminService.getReportStatus(this.reportJobId!).toPromise();
        
        if (!statusResponse?.success || !statusResponse?.data) {
          throw new Error('Failed to get report status');
        }
        
        const status = statusResponse.data;
        
        // Check if completed - but don't show Completed status yet, PDF generation is next
        if (status.status === 'Completed' || status.status === 'CompletedWithErrors') {
          // Backend processing is complete, but PDF generation hasn't started yet
          // Reserve progress: Data processing = 0-60%, PDF generation = 60-100%
          // Set to 60% to indicate data is ready, PDF generation is starting (will use 60-100%)
          this.reportProgress.status = 'GeneratingPDF';
          this.reportProgress.currentStep = 'Data processing complete. Generating PDF report...';
          this.reportProgress.progressPercentage = 60; // Data processing complete, PDF generation will use 60-100%
          this.reportProgress.pdfGenerationProgress = {
            currentChunk: 0,
            totalChunks: 0,
            message: ''
          };
          
          // Download the report - don't set isGenerating to false here
          // Let generatePDFFromData handle it after PDF is generated
          this.stopPolling();
          await this.downloadCompletedReport(formValue);
          // isGenerating will be set to false in generatePDFFromData after PDF generation
          return;
        }
        
        // Update UI with progress for other statuses
        // Progress range: Data processing = 0-60%, PDF generation = 60-100%
        // Map backend progress (0-100%) to data processing range (0-60%)
        const backendProgress = status.progressPercentage || 0;
        const mappedProgress = Math.round(backendProgress * 0.6); // Map 0-100% to 0-60%
        
        this.reportProgress = {
          status: status.status,
          progressPercentage: mappedProgress,
          totalCompanies: status.totalCompanies || 0,
          processedCompanies: status.processedCompanies || 0,
          currentStep: status.status === 'Processing' 
            ? `Processing ${status.processedCompanies || 0} of ${status.totalCompanies || 0} companies...`
            : status.status === 'Pending'
            ? 'Waiting for processing to start...'
            : status.status || 'Processing...',
          pdfGenerationProgress: {
            currentChunk: 0,
            totalChunks: 0,
            message: ''
          }
        };
        
        // Check if failed
        if (status.status === 'Failed') {
          this.stopPolling();
          this.isGenerating = false;
          this.reportProgress.currentStep = status.errorMessage || 'Unknown error occurred';
          return;
        }

        // Check if cancelled
        if (status.status === 'Cancelled') {
          this.stopPolling();
          this.isGenerating = false;
          this.reportProgress.currentStep = 'Report generation was cancelled';
          return;
        }
        
        // Still processing - poll again
        setTimeout(() => poll(), pollInterval);
        
      } catch (error: any) {
        this.stopPolling();
        this.isGenerating = false;
        console.error('Error polling report status:', error);
        this.reportProgress.status = 'Failed';
        this.reportProgress.currentStep = error.message || 'Error checking report status';
      }
    };
    
    // Start polling
    await poll();
  }

  private async downloadCompletedReport(formValue: any): Promise<void> {
    if (!this.reportJobId) {
      this.isGenerating = false;
      return;
    }
    
    try {
      // Fetch the report data
      const reportResponse = await this.superAdminService.downloadReport(this.reportJobId).toPromise();
      
      if (!reportResponse?.success || !reportResponse?.data) {
        throw new Error('Failed to download report');
      }
      
      const reportData = reportResponse.data;
      
      // Build proper payload object from form values (matching generateReport logic)
      const formVal = this.reportForm.value;
      let startDate: Date | null = null;
      let endDate: Date | null = null;

      if (formVal.timeInterval === 'custom') {
        startDate = formVal.startDate;
        endDate = formVal.endDate;
      } else {
        const dateRange = this.calculateDateRange(formVal.timeInterval);
        startDate = dateRange.startDate;
        endDate = dateRange.endDate;
      }

      const payload: ReportGenerationRequestDTO = {
        startDate: startDate ? startDate.toISOString() : null,
        endDate: endDate ? endDate.toISOString() : null,
        timeInterval: formVal.timeInterval,
        reportType: formVal.reportType,
        companyIDs: formVal.companySelection === 'all' ? [] : this.selectedCompanies.map(c => c.value || c),
        applyFilterToStats: false
      };
      
      // Log the data structure for debugging
      console.log('Downloaded report data:', {
        companies: reportData?.companies?.length || 0,
        companyStatistics: reportData?.companyStatistics?.length || 0,
        companyFinancials: reportData?.companyFinancials?.length || 0,
        totalCompanyCount: reportData?.totalCompanyCount || 0,
        reportDataKeys: Object.keys(reportData || {})
      });
      
      // Generate PDF from data (use existing method that properly handles the data)
      // This method already handles email sending and success messages
      // Note: generatePDFFromData sets isGenerating = false after PDF is generated
      this.generatePDFFromData(reportData, payload, formValue);
      
    } catch (error: any) {
      console.error('Error downloading completed report:', error);
      this.isGenerating = false;
      this.reportProgress.status = 'Failed';
      this.reportProgress.currentStep = `Failed to download report: ${error.message || 'Unknown error'}`;
    }
  }

  private stopPolling(): void {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
      this.pollingSubscription = null;
    }
  }

  /**
   * Generate report using backend PDF generation (QuestPDF)
   * This method calls the backend endpoint that generates PDF server-side
   */
  private async generateReportWithBackendPdf(payload: ReportGenerationRequestDTO, formValue: any): Promise<void> {
    try {
      // Start async job
      const response = await this.superAdminService.startReportGenerationWithQuest(payload).toPromise();
      
      if (!response?.success || !response?.data) {
        throw new Error('Failed to start report generation');
      }
      
      this.reportJobId = response.data;
      this.reportProgress.status = 'Pending';
      this.reportProgress.currentStep = `Report generation started. Processing in background...`;
      this.reportProgress.progressPercentage = 0;
      
      // Start polling
      await this.pollReportStatusForQuest(formValue);
      
    } catch (error: any) {
      console.error('Error generating backend PDF:', error);
      this.reportProgress.status = 'Failed';
      this.reportProgress.currentStep = error?.message || 'Error generating backend PDF report. Please try again.';
      this.reportProgress.progressPercentage = 0;
      this.isGenerating = false;
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: error?.message || 'Error generating backend PDF report. Please try again.'
      });
    }
  }

  private async pollReportStatusForQuest(formValue: any): Promise<void> {
    if (!this.reportJobId) return;
    
    const maxPollTime = 15 * 60 * 1000; // 15 minutes max
    const startTime = Date.now();
    
    // Use RxJS interval with takeUntil for proper cleanup
    this.pollingSubscription = interval(3000) // Poll every 3 seconds
      .pipe(
        takeUntil(this.destroy$),
        switchMap(async () => {
          try {
            if (Date.now() - startTime > maxPollTime) {
              throw new Error('Report generation timeout. Please check later or try with a smaller dataset.');
            }
            
            const statusResponse = await this.superAdminService.getReportStatus(this.reportJobId!).toPromise();
            
            if (!statusResponse?.success || !statusResponse?.data) {
              throw new Error('Failed to get report status');
            }
            
            const status = statusResponse.data;
            
            // Update progress
            this.reportProgress.status = status.status;
            this.reportProgress.progressPercentage = status.progressPercentage || 0;
            this.reportProgress.currentStep = status.status === 'Processing' 
              ? `Processing ${status.processedCompanies || 0} of ${status.totalCompanies || 0} companies...`
              : status.status === 'GeneratingPDF'
              ? 'Generating PDF report...'
              : status.status === 'Completed'
              ? 'PDF generation complete. Downloading...'
              : status.status || 'Processing...';
            
            if (status.status === 'Completed') {
              this.stopPolling();
              
              // Check if there's an error message (e.g., "No companies found")
              if (status.errorMessage) {
                this.isGenerating = false;
                this.reportProgress.currentStep = status.errorMessage;
                this.messageService.add({
                  severity: 'warn',
                  summary: 'No Companies Found',
                  detail: status.errorMessage
                });
                return null;
              }
              
              // Download PDF
              const pdfBlob = await this.superAdminService.downloadReportPdf(this.reportJobId!).toPromise();
              
              if (pdfBlob) {
                if (isPlatformBrowser(this.platformId)) {
                  if (this.pdfBlobUrl) {
                    window.URL.revokeObjectURL(this.pdfBlobUrl);
                  }
                  this.pdfBlobs = [];
                  
                  const url = window.URL.createObjectURL(pdfBlob);
                  this.pdfBlobUrl = url;
                  this.pdfSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
                  this.pdfFileName = `Hiperbrains_Report_Backend_${new Date().toISOString().split('T')[0]}.pdf`;
                  
                  this.reportProgress.status = 'Completed';
                  this.reportProgress.currentStep = 'Backend PDF report generated successfully';
                  this.reportProgress.progressPercentage = 100;
                  
                  setTimeout(() => {
                    const pdfViewerElement = document.getElementById('pdf-viewer-section');
                    if (pdfViewerElement) {
                      pdfViewerElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }, 100);
                }
                
                this.messageService.add({
                  severity: 'success',
                  summary: 'Success',
                  detail: 'Report generated by backend and downloaded successfully'
                });
              }
              
              this.isGenerating = false;
              return null; // Stop polling
            }
            
            if (status.status === 'Failed' || status.status === 'Cancelled') {
              this.stopPolling();
              this.isGenerating = false;
              this.reportProgress.currentStep = status.errorMessage || 'Report generation failed';
              this.messageService.add({
                severity: 'error',
                summary: 'Error',
                detail: status.errorMessage || 'Report generation failed'
              });
              return null; // Stop polling
            }
            
            // Continue polling
            return status;
          } catch (error: any) {
            this.stopPolling();
            this.isGenerating = false;
            console.error('Error polling report status:', error);
            this.reportProgress.status = 'Failed';
            this.reportProgress.currentStep = error?.message || 'Error checking report status';
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: error?.message || 'Error checking report status'
            });
            throw error; // Stop polling on error
          }
        })
      )
      .subscribe({
        next: (status) => {
          // Polling continues if status is not null
        },
        error: (error) => {
          // Error already handled in switchMap
        }
      });
  }

  cancelReportGeneration(): void {
    // Check if user has Update/Delete permission
    if (!this.canDelete) {
      this.messageService.add({
        severity: 'error',
        summary: 'Access Denied',
        detail: 'You do not have permission to cancel report generation.',
        life: 5000
      });
      return;
    }

    if (!this.reportJobId) return;
    
    this.superAdminService.cancelReportGeneration(this.reportJobId).subscribe({
      next: (response: any) => {
        if (response?.success) {
          this.stopPolling();
          this.isGenerating = false;
          this.messageService.add({
            severity: 'success',
            summary: 'Cancelled',
            detail: 'Report generation cancelled successfully',
            life: 3000
          });
        }
      },
      error: (error) => {
        console.error('Error cancelling report:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to cancel report generation',
          life: 3000
        });
      }
    });
  }

  sendEmailReport(pdfBlob: Blob, fileName: string, payload: ReportGenerationRequestDTO): void {
    const reader = new FileReader();
    reader.readAsDataURL(pdfBlob);
    reader.onloadend = () => {
      const base64data = reader.result as string;
      const emailPayload: EmailReportRequestDTO = {
        ...payload,
        pdfBase64: base64data.split(',')[1],
        fileName: fileName,
        enableEmail: true,
        recipientEmails: this.selectedSuperAdmins.map(a => a.value || a)
      };

      this.superAdminService.emailReport(emailPayload).subscribe({
        next: (response: any) => {
          if (response.success) {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Report sent via email successfully'
            });
          }
        },
        error: (error) => {
          console.error('Error sending email:', error);
          this.messageService.add({
            severity: 'warn',
            summary: 'Warning',
            detail: 'Report downloaded but email sending failed'
          });
        }
      });
    };
  }

}

