import { Component, OnInit } from '@angular/core';
import { BrandTheme, BrandThemeService } from '../../../shared/services/brand-theme.service';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { CompanyService } from '../services/company.service';

@Component({
  selector: 'hb-company-brand-config',
  templateUrl: './company-brand-config.component.html',
  styleUrls: ['./company-brand-config.component.scss']
})
export class CompanyBrandConfigComponent implements OnInit {
  companyId: number | null = null;
  companyLogoUrl: string | null = null;

  theme: BrandTheme = {
    primaryColor: '#0195DA',
    secondaryColor: '#FFA41B'
  };

  isSaving = false;

  constructor(
    private readonly brandThemeService: BrandThemeService,
    private readonly userService: UserService,
    private readonly commonService: CommonService,
    private readonly loadingService: LoadingSpinnerService,
    private readonly toastService: MessageService,
    private readonly companyService: CompanyService
  ) {}

  ngOnInit(): void {
    const loginData = this.userService.getLoginData() as any;
    this.companyId = loginData?.companyID ?? null;

    const existing = this.brandThemeService.loadTheme(this.companyId, {
      primaryColor: loginData?.themeColour || undefined
    });
    this.theme = { ...existing };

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
      primaryColor: '#0195DA',
      secondaryColor: '#FFA41B'
    };
    this.brandThemeService.updateTheme(this.theme, this.companyId);
  }
}

