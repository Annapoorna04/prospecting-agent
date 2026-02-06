import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

export interface BrandTheme {
  primaryColor: string;
  secondaryColor: string;
}

const DEFAULT_THEME: BrandTheme = {
  primaryColor: '#0195DA',
  secondaryColor: '#FFA41B'
};

const STORAGE_KEY_PREFIX = 'hb_brand_theme_company_';

@Injectable({
  providedIn: 'root'
})
export class BrandThemeService {
  private readonly themeSubject = new BehaviorSubject<BrandTheme>(DEFAULT_THEME);
  readonly theme$ = this.themeSubject.asObservable();

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      // Apply defaults on startup
      this.applyThemeToDocument(DEFAULT_THEME);
    }
  }

  /**
   * Load theme from localStorage for a given company (if available),
   * otherwise fall back to provided defaults.
   */
  loadTheme(companyId?: number | null, fallback?: Partial<BrandTheme>): BrandTheme {
    let theme: BrandTheme = {
      ...DEFAULT_THEME,
      ...(fallback ?? {})
    };

    if (isPlatformBrowser(this.platformId) && companyId) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_PREFIX + companyId);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<BrandTheme>;
          theme = {
            ...theme,
            ...parsed
          };
        }
      } catch {
        // ignore parsing errors and keep fallback/default theme
      }
    }

    this.themeSubject.next(theme);
    this.applyThemeToDocument(theme);
    return theme;
  }

  /**
   * Update current theme, persist it (if companyId supplied)
   * and push CSS variables for immediate visual changes.
   */
  updateTheme(theme: Partial<BrandTheme>, companyId?: number | null): void {
    const current = this.themeSubject.value;
    const merged: BrandTheme = {
      ...current,
      ...theme
    };

    this.themeSubject.next(merged);
    this.applyThemeToDocument(merged);

    if (isPlatformBrowser(this.platformId) && companyId) {
      try {
        localStorage.setItem(STORAGE_KEY_PREFIX + companyId, JSON.stringify(merged));
      } catch {
        // localStorage may be unavailable or full – fail silently
      }
    }
  }

  /**
   * Push CSS variables to the root document element so that
   * any component can style itself using brand colors.
   */
  private applyThemeToDocument(theme: BrandTheme): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', theme.primaryColor);
    root.style.setProperty('--brand-secondary', theme.secondaryColor);

    // Derived tokens used across pages
    root.style.setProperty('--brand-primary-soft', this.applyAlpha(theme.primaryColor, 0.1));
    root.style.setProperty('--brand-secondary-soft', this.applyAlpha(theme.secondaryColor, 0.1));
  }

  /**
   * Utility: convert hex color into rgba with alpha.
   */
  private applyAlpha(hex: string, alpha: number): string {
    const cleaned = hex.replace('#', '');
    if (cleaned.length !== 6) {
      return hex;
    }
    const r = parseInt(cleaned.substring(0, 2), 16);
    const g = parseInt(cleaned.substring(2, 4), 16);
    const b = parseInt(cleaned.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}

