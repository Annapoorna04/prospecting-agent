import { Component, Input } from '@angular/core';

@Component({
  selector: 'hb-pdf-company-financial',
  templateUrl: './pdf-company-financial.component.html',
  styleUrls: ['./pdf-company-financial.component.scss']
})
export class PdfCompanyFinancialComponent {
  @Input() accountDetails: any;
  @Input() pointsUsage: any;
  @Input() companyName?: string;
  @Input() hideCompanyName?: boolean = false;

  get creditsUsedPercentage(): number {
    if (!this.accountDetails?.totalPoints || this.accountDetails.totalPoints === 0) {
      return 0;
    }
    return (this.accountDetails.creditsUsed || 0) / this.accountDetails.totalPoints * 100;
  }

  // Get credit usage by feature (same as Account Details tab)
  getCreditUsageByFeature(): any[] {
    if (!this.accountDetails) return [];
    // Handle both camelCase and PascalCase property names
    return this.accountDetails.creditUsageByFeature || this.accountDetails.CreditUsageByFeature || [];
  }

  // Get activity name - use FeatureName to match terminology from credit-point component's Activity column
  getActivityName(activity: any): string {
    // Use FeatureName directly (matches the terminology used in credit-point component's Activity column)
    // FeatureName comes from the backend and maps to the same service names shown in credit-point usage
    return activity.featureName || activity.FeatureName || activity.featureCode || activity.FeatureCode || 'Unknown Activity';
  }

  getFeaturePointsUsed(feature: any): number {
    // Handle both camelCase and PascalCase, and ensure 0 is returned (not treated as falsy)
    const pointsUsed = feature?.pointsUsed ?? feature?.PointsUsed ?? 0;
    return pointsUsed;
  }

  getFeatureUsageCount(feature: any): number {
    // Handle both camelCase and PascalCase, and ensure 0 is returned (not treated as falsy)
    const usageCount = feature?.usageCount ?? feature?.UsageCount ?? 0;
    return usageCount;
  }

  getFeatureUsagePercentage(feature: any): string {
    const pointsUsed = this.getFeaturePointsUsed(feature);
    const totalUsed = this.accountDetails?.creditsUsed ?? this.accountDetails?.CreditsUsed ?? 0;
    
    if (totalUsed === 0) {
      return '0.0% of total usage';
    }
    
    const percentage = (pointsUsed / totalUsed) * 100;
    return `${percentage.toFixed(1)}% of total usage`;
  }

  getFeatureCostPerUse(feature: any): number {
    return feature?.costPerUse ?? feature?.CostPerUse ?? 0;
  }

  getFeatureAveragePoints(feature: any): string {
    const avg = feature?.averagePointsPerUse ?? feature?.AveragePointsPerUse ?? 0;
    // Match calculation format: PointsUsed / UsageCount (same as backend)
    if (avg > 0) {
      return avg.toFixed(2);
    }
    return '0.00';
  }

  getSubscriptionPlanDetails(): any {
    return this.accountDetails?.subscriptionPlanDetails || this.accountDetails?.SubscriptionPlanDetails;
  }

  getDaysRemaining(): number {
    const details = this.getSubscriptionPlanDetails();
    return details?.daysRemaining ?? details?.DaysRemaining ?? 0;
  }

  getAutoRenewal(): boolean {
    const details = this.getSubscriptionPlanDetails();
    return details?.autoRenewal ?? details?.AutoRenewal ?? false;
  }

  getOnHold(): boolean {
    const details = this.getSubscriptionPlanDetails();
    return details?.onHold ?? details?.OnHold ?? false;
  }

  getFeaturePercentage(feature: any): number {
    const pointsUsed = this.getFeaturePointsUsed(feature);
    const totalUsed = this.accountDetails?.creditsUsed ?? this.accountDetails?.CreditsUsed ?? 0;
    
    if (totalUsed === 0) {
      return 0;
    }
    
    return (pointsUsed / totalUsed) * 100;
  }

  getFeatureColor(index: number): string {
    const colors = [
      '#22BD52', // Green
      '#3B82F6', // Blue
      '#F59E0B', // Amber
      '#8B5CF6', // Purple
      '#EC4899', // Pink
      '#10B981', // Emerald
      '#F97316', // Orange
      '#06B6D4', // Cyan
    ];
    return colors[index % colors.length];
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

