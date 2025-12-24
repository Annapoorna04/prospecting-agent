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
    { label: 'Custom Range', value: 'custom' }
  ];

  reportTypes = [
    { label: 'Company Summary Report', value: 'CompanySummary' },
    { label: 'Company Expenditure Report', value: 'CompanyFinancial' }
  ];

  companies: any[] = [];
  superAdmins: any[] = [];

  selectedCompanies: any[] = [];
  selectedSuperAdmins: any[] = [];

  showCustomDateRange = false;
  isGenerating = false;
  generatedReportData: any = null;
  pdfBlobUrl: string | null = null;
  pdfSafeUrl: SafeResourceUrl | null = null;
  pdfFileName: string = '';

  // Async job tracking
  reportJobId: number | null = null;
  reportProgress = {
    status: '',
    progressPercentage: 0,
    totalCompanies: 0,
    processedCompanies: 0
  };
  pollingInterval: any = null;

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
      companySelection: ['all']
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
    this.reportForm.get('timeInterval')?.valueChanges.subscribe(value => {
      this.showCustomDateRange = value === 'custom';
      if (value !== 'custom') {
        this.reportForm.patchValue({ startDate: null, endDate: null }, { emitEvent: false });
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

    const payload: ReportGenerationRequestDTO = {
      startDate: startDate ? startDate.toISOString() : null,
      endDate: endDate ? endDate.toISOString() : null,
      timeInterval: formValue.timeInterval,
      reportType: formValue.reportType,
      companyIDs: formValue.companySelection === 'all' ? [] : this.selectedCompanies.map(c => c.value || c),
      applyFilterToStats: false
    };

    this.isGenerating = true;
    // No spinner needed - progress UI handles visual feedback

    // Check if we should use async approach (for large datasets)
    const totalCompanies = formValue.companySelection === 'all' 
      ? this.companies.length 
      : this.selectedCompanies.length;
    const shouldUseAsync = totalCompanies > 5 || 
                          ['6months', '1year'].includes(formValue.timeInterval) ||
                          formValue.companySelection === 'all';
    
    if (shouldUseAsync) {
      // Use async job approach for large datasets
      await this.startAsyncReportGeneration(payload, formValue);
    } else {
      // Use the original synchronous approach for smaller requests
    const isAllCompanies = formValue.companySelection === 'all';
    const isLargeTimeInterval = ['6months', '1year'].includes(formValue.timeInterval);
    
    if (isAllCompanies || isLargeTimeInterval) {
      // Fetch companies first, then fetch individually
      await this.generateReportWithIndividualFetch(payload, formValue);
    } else {
      // Use the original approach for smaller requests
      this.generateReportOriginal(payload, formValue);
      }
    }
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
        this.messageService.add({
          severity: 'warn',
          summary: 'No Data',
          detail: 'No companies found for the selected criteria'
        });
        this.isGenerating = false;
        return;
      }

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
            
            // Show progress toast every 10 companies or at the end
            if (processedCount % 10 === 0 || processedCount === totalCompanies) {
              this.messageService.add({
                severity: 'info',
                summary: 'Progress',
                detail: `Details fetched for ${processedCount} of ${totalCompanies} companies`,
                life: 3000
              });
            }
          } catch (error: any) {
            errors.push(`Company ${company.companyName} (ID: ${company.companyID}): ${error?.message || 'Unknown error'}`);
            processedCount++;
          }
        });

        await Promise.all(batchPromises);
      }

      // Show completion message
      if (errors.length > 0) {
        this.messageService.add({
          severity: 'warn',
          summary: 'Partial Success',
          detail: `Completed with ${errors.length} error(s). ${processedCount} of ${totalCompanies} companies processed.`,
          life: 5000
        });
      } else {
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: `Details fetched for all ${processedCount} companies`,
          life: 3000
        });
      }

      // Step 3: Generate PDF with merged data
      this.generatePDFFromData(mergedData, payload, formValue);

    } catch (error: any) {
      this.isGenerating = false;
      console.error('Error generating report:', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: error?.message || 'Error generating report. Please try again.'
      });
    }
  }

  private generateReportOriginal(payload: ReportGenerationRequestDTO, formValue: any): void {
    this.superAdminService.generateReport(payload).subscribe({
      next: (response: any) => {
        this.isGenerating = false;

        if (response.success && response.data) {
          this.generatePDFFromData(response.data, payload, formValue);
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: response.message || 'Error generating report'
          });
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
        
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: errorDetail
        });
      }
    });
  }

  private generatePDFFromData(reportData: any, payload: ReportGenerationRequestDTO, formValue: any): void {
    this.generatedReportData = reportData;
    
    // Log for debugging
    console.log('generatePDFFromData called with:', {
      reportDataKeys: Object.keys(reportData || {}),
      companiesCount: reportData?.companies?.length || 0,
      companyStatisticsCount: reportData?.companyStatistics?.length || 0,
      companyFinancialsCount: reportData?.companyFinancials?.length || 0,
      payload: payload
    });

    this.reportPdfService.generateReportPDF(reportData, payload).then((pdfBlob: Blob) => {
      // Only execute browser-specific code if running in browser
      if (isPlatformBrowser(this.platformId)) {
      // Clean up previous PDF URL if exists
      if (this.pdfBlobUrl) {
        window.URL.revokeObjectURL(this.pdfBlobUrl);
      }
      
      // Create blob URL for viewing
      const url = window.URL.createObjectURL(pdfBlob);
      this.pdfBlobUrl = url;
      this.pdfSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      this.pdfFileName = `Hiperbrains_Report_${new Date().toISOString().split('T')[0]}.pdf`;
      
      // Scroll to PDF viewer section
        if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        const pdfViewerElement = document.getElementById('pdf-viewer-section');
        if (pdfViewerElement) {
          pdfViewerElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
        }
      }

      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Report generated successfully'
      });

      // Email sending temporarily disabled
      // if (formValue.enableEmail && this.selectedSuperAdmins.length > 0) {
      //   this.sendEmailReport(pdfBlob, this.pdfFileName, payload);
      // }

      this.isGenerating = false;
    }).catch((error) => {
      console.error('Error generating PDF:', error);
     
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: error?.message || 'Error generating PDF report. Check console for details.'
      });
      this.isGenerating = false;
    });
  }

  downloadPDF(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return; // Can't download on server
    }
    
    if (this.pdfBlobUrl && this.pdfFileName) {
      const a = document.createElement('a');
      a.href = this.pdfBlobUrl;
      a.download = this.pdfFileName;
      a.click();
      
      this.messageService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Report downloaded successfully'
      });
    }
  }

  ngOnDestroy(): void {
    // Clean up blob URL to prevent memory leaks (only in browser)
    if (isPlatformBrowser(this.platformId) && this.pdfBlobUrl) {
      window.URL.revokeObjectURL(this.pdfBlobUrl);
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
      
      // Show job started message
      this.messageService.add({
        severity: 'success',
        summary: 'Report Generation Started',
        detail: `Job ID: ${this.reportJobId}. Processing in background...`,
        life: 5000
      });
      
      // Start polling for status
      await this.pollReportStatus(formValue);
      
    } catch (error: any) {
      this.isGenerating = false;
      console.error('Error starting async report generation:', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: error?.message || 'Error starting report generation. Please try again.'
      });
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
        
        // Update UI with progress
        this.reportProgress = {
          status: status.status,
          progressPercentage: status.progressPercentage || 0,
          totalCompanies: status.totalCompanies || 0,
          processedCompanies: status.processedCompanies || 0
        };
        
        // Check if completed
        if (status.status === 'Completed' || status.status === 'CompletedWithErrors') {
          // Download the report - don't set isGenerating to false here
          // Let generatePDFFromData handle it after PDF is generated
          this.stopPolling();
          await this.downloadCompletedReport(formValue);
          // isGenerating will be set to false in generatePDFFromData after PDF generation
          return;
        }
        
        // Check if failed
        if (status.status === 'Failed') {
          this.stopPolling();
          this.isGenerating = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Report Generation Failed',
            detail: status.errorMessage || 'Unknown error occurred',
            life: 5000
          });
          return;
        }

        // Check if cancelled
        if (status.status === 'Cancelled') {
          this.stopPolling();
          this.isGenerating = false;
          this.messageService.add({
            severity: 'warn',
            summary: 'Report Generation Cancelled',
            detail: 'Report generation was cancelled',
            life: 3000
          });
          return;
        }
        
        // Still processing - poll again
        setTimeout(() => poll(), pollInterval);
        
      } catch (error: any) {
        this.stopPolling();
        this.isGenerating = false;
        console.error('Error polling report status:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: error.message || 'Error checking report status',
          life: 5000
        });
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
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: `Failed to download report: ${error.message || 'Unknown error'}`,
        life: 5000
      });
    }
  }

  private stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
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

