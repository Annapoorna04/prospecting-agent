import { Component, OnInit } from '@angular/core';
import { BrandTheme, BrandThemeService } from '../../../shared/services/brand-theme.service';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { CompanyService } from '../services/company.service';
import { CandidateService } from '../../candidate/candidate.service';
import { JobSearcher, SearchJobDataList, SearchJobResponse } from '../../candidate/candidate';

@Component({
  selector: 'hb-company-brand-config',
  templateUrl: './company-brand-config.component.html',
  styleUrls: ['./company-brand-config.component.scss']
})
export class CompanyBrandConfigComponent implements OnInit {
  companyId: number | null = null;
  companyLogoUrl: string | null = null;

  theme: BrandTheme = {
    primaryColor: '#22bd52',
    secondaryColor: '#004d73'
  };

  /** Live preview jobs pulled from candidate job board APIs for this company. */
  previewJobs: SearchJobDataList[] = [];
  previewLoading = false;

  isSaving = false;

  constructor(
    private readonly brandThemeService: BrandThemeService,
    private readonly userService: UserService,
    private readonly commonService: CommonService,
    private readonly loadingService: LoadingSpinnerService,
    private readonly toastService: MessageService,
    private readonly companyService: CompanyService,
    private readonly candidateService: CandidateService
  ) {}

  ngOnInit(): void {
    const loginData = this.userService.getLoginData() as any;
    this.companyId = loginData?.companyID ?? null;
    const companyCode = loginData?.companyCode ?? null;

    const existing = this.brandThemeService.loadTheme(this.companyId, {
      primaryColor: loginData?.themeColour || undefined
    });
    this.theme = { ...existing };

    if (companyCode) {
      this.companyService.getBrandingByCompanyCode(companyCode).subscribe({
        next: (response: any) => {
          const data = response?.data;
          if (!data) {
            return;
          }

          const fallbackPrimary = '#22bd52';
          const fallbackSecondary = '#004d73';

          const apiPrimary = data.themePrimaryColor as string | null | undefined;
          const apiSecondary = data.themeSecondaryColor as string | null | undefined;

          const primary =
            (apiPrimary && apiPrimary.trim()) ||
            existing.primaryColor ||
            fallbackPrimary;
          const secondary =
            (apiSecondary && apiSecondary.trim()) ||
            existing.secondaryColor ||
            fallbackSecondary;

          const theme: BrandTheme = {
            primaryColor: primary,
            secondaryColor: secondary
          };

          this.theme = theme;
          this.brandThemeService.updateTheme(theme, this.companyId);
        },
        error: () => {
        }
      });
    } else if (this.companyId) {
      this.companyService.getBrandingByCompanyId(this.companyId).subscribe({
        next: (response: any) => {
          const data = response?.data;
          if (!data) {
            return;
          }

          const fallbackPrimary = '#22bd52';
          const fallbackSecondary = '#004d73';

          const apiPrimary = data.themePrimaryColor as string | null | undefined;
          const apiSecondary = data.themeSecondaryColor as string | null | undefined;

          const primary =
            (apiPrimary && apiPrimary.trim()) ||
            existing.primaryColor ||
            fallbackPrimary;
          const secondary =
            (apiSecondary && apiSecondary.trim()) ||
            existing.secondaryColor ||
            fallbackSecondary;

          const theme: BrandTheme = {
            primaryColor: primary,
            secondaryColor: secondary
          };

          this.theme = theme;
          this.brandThemeService.updateTheme(theme, this.companyId);
        },
        error: () => {
        }
      });
    }

    const logoPath = loginData?.companyLogoPath;
    if (logoPath) {
      this.commonService.getFiles(logoPath).subscribe({
        next: (blob: Blob) => {
          this.companyLogoUrl = URL.createObjectURL(blob);
        },
        error: () => {
          this.companyLogoUrl = null;
        }
      });
    }

    this.loadPreviewJobs(loginData);
  }

  /** Fallback-friendly skills list for preview (supports multiple API shapes). */
  getPreviewSkills(job: any): string[] {
    if (!job) {
      return [];
    }

    const fromJobPost = Array.isArray(job.jobPostSkills) ? job.jobPostSkills : [];
    const fromJobSkills = Array.isArray((job as any).jobSkills) ? (job as any).jobSkills : [];

    return fromJobPost.length ? fromJobPost : fromJobSkills;
  }

  /** Match candidate-jobs behaviour for \"x minutes/hours/days ago\" label. */
  formatPostedDate(postedDate: string | undefined): string {
    if (!postedDate) return 'Recently posted';

    try {
      const date = new Date(postedDate);
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffInSeconds < 60) {
        return 'Just now';
      }

      const diffInMinutes = Math.floor(diffInSeconds / 60);
      if (diffInMinutes < 60) {
        return `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`;
      }

      const diffInHours = Math.floor(diffInMinutes / 60);
      if (diffInHours < 24) {
        return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
      }

      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) {
        return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
      }

      const diffInWeeks = Math.floor(diffInDays / 7);
      if (diffInWeeks < 4) {
        return `${diffInWeeks} ${diffInWeeks === 1 ? 'week' : 'weeks'} ago`;
      }

      const diffInMonths = Math.floor(diffInDays / 30);
      if (diffInMonths < 12) {
        return `${diffInMonths} ${diffInMonths === 1 ? 'month' : 'months'} ago`;
      }

      const diffInYears = Math.floor(diffInDays / 365);
      return `${diffInYears} ${diffInYears === 1 ? 'year' : 'years'} ago`;
    } catch {
      return 'Recently posted';
    }
  }

  /** Map modeOfWork number to label for preview (On-site / Remote / Hybrid). */
  getModeOfWorkLabel(modeOfWork?: number): string {
    switch (modeOfWork) {
      case 1:
        return 'On-site';
      case 2:
        return 'Remote';
      case 3:
        return 'Hybrid';
      default:
        return '';
    }
  }

  /** Load a small slice of the real job board data for this company to show in the branding preview. */
  private loadPreviewJobs(loginData: any): void {
    const companyCode = loginData?.companyCode;
    if (!companyCode) {
      this.previewJobs = [];
      return;
    }

    const payload: JobSearcher = {
      jobTitle: null,
      cityID: [],
      countryID: 0,
      minSalary: 0,
      maxSalary: null,
      maxExp: null,
      minExp: 0,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: 1,
      sortByNew: false,
      companyCode,
      userID: 0,
      searchParam: '',
      jobPostedTime: '6months',
      sortBy: 'postedDate',
      sortOrder: 'desc',
      pageSize: 5
    };

    this.previewLoading = true;
    this.candidateService.searchPostedJWithParamForJobMatches(payload).subscribe({
      next: (res: SearchJobResponse) => {
        this.previewLoading = false;
        const list = res?.data?.searchJobDataList || [];
        this.previewJobs = list.slice(0, 4);
      },
      error: () => {
        this.previewLoading = false;
        this.previewJobs = [];
      }
    });
  }

  onPrimaryColorChange(value: string): void {
    this.theme = { ...this.theme, primaryColor: value };
    this.brandThemeService.updateTheme({ primaryColor: value }, this.companyId);
  }

  onSecondaryColorChange(value: string): void {
    this.theme = { ...this.theme, secondaryColor: value };
    this.brandThemeService.updateTheme({ secondaryColor: value }, this.companyId);
  }

  onSaveBranding(): void {
    if (this.isSaving) {
      return;
    }
    this.isSaving = true;
    this.loadingService.showLoading();

    const primary = this.theme.primaryColor;
    const secondary = this.theme.secondaryColor;

    // Ensure we have a companyID (fallback to fresh login data if needed)
    const loginData = this.userService.getLoginData() as any;
    const companyID = this.companyId ?? loginData?.companyID ?? null;

    if (!companyID) {
      this.isSaving = false;
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Branding',
        detail: 'Company ID is missing. Please reload the page and try again.'
      });
      return;
    }

    this.companyService.updateBranding(companyID, primary, secondary).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        this.loadingService.hideLoading();

        if (res?.success) {
          // Keep frontend theme in sync with saved values
          this.brandThemeService.updateTheme(
            { primaryColor: primary, secondaryColor: secondary },
            companyID
          );

          this.toastService.add({
            severity: 'success',
            summary: 'Branding',
            detail: 'Branding saved successfully.'
          });
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Branding',
            detail: res?.message || 'Failed to save branding.'
          });
        }
      },
      error: () => {
        this.isSaving = false;
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Branding',
          detail: 'Something went wrong while saving branding.'
        });
      }
    });
  }

  onResetToDefault(): void {
    this.theme = {
      primaryColor: '#22bd52',
      secondaryColor: '#004d73'
    };
    this.brandThemeService.updateTheme(this.theme, this.companyId);
  }
}

