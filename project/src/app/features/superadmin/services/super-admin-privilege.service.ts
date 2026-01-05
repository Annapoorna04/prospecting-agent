import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface UserFeatureActivityDTO {
  featureID: number;
  featureName: string;
  activityID?: number;
  activityName: string;
}

export interface SuperAdminLoginDetailsDTO {
  userID?: number;
  email?: string;
  firstName?: string;
  lastName?: string;
  isVerified: boolean;
  isActive: boolean;
  isDeletedUser: boolean;
  userPrevilegeForCache: string[];  // Array of "FeatureName-ActivityName" strings
  userFeatureActivityDTOs: UserFeatureActivityDTO[];
}

@Injectable({
  providedIn: 'root'
})
export class SuperAdminPrivilegeService {

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  /**
   * Helper to check if current user is SUPER_ADMIN
   */
  private isSuperAdmin(): boolean {
    if (isPlatformBrowser(this.platformId)) {
      const loginData = localStorage.getItem('loginData');
      if (loginData) {
        try {
          const parsedData = JSON.parse(loginData);
          const roleName = parsedData?.roleName;
          const userType = parsedData?.userType?.[0];
          
          return (roleName && (
            roleName.toUpperCase() === 'SUPER_ADMIN' ||
            roleName.toUpperCase() === 'SUPER ADMIN' ||
            roleName.toUpperCase().replace(/\s+/g, '_') === 'SUPER_ADMIN'
          )) || (userType && userType.toUpperCase() === 'SUPER_ADMIN');
        } catch {
          return false;
        }
      }
    }
    return false;
  }

  /**
   * Get privilege cache from localStorage
   */
  private getPrivilegeCache(): string[] {
    if (isPlatformBrowser(this.platformId)) {
      const loginData = localStorage.getItem('loginData');
      if (loginData) {
        try {
          const parsedData = JSON.parse(loginData);
          return parsedData?.userPrevilegeForCache || [];
        } catch {
          return [];
        }
      }
    }
    return [];
  }

  /**
   * Get privilege details from localStorage
   */
  private getPrivilegeDetails(): UserFeatureActivityDTO[] {
    if (isPlatformBrowser(this.platformId)) {
      const loginData = localStorage.getItem('loginData');
      if (loginData) {
        try {
          const parsedData = JSON.parse(loginData);
          return parsedData?.userFeatureActivityDTOs || [];
        } catch {
          return [];
        }
      }
    }
    return [];
  }

  /**
   * Check if user has a specific privilege
   * @param featureName - Feature name (e.g., "Dashboard", "Companies Management")
   * @param activityName - Activity name (e.g., "View", "Update", "Update/Delete")
   * @returns boolean - True if user has the privilege (not "No Access")
   */
  hasPrivilege(featureName: string, activityName: string): boolean {
    // "No Access" should never return true
    if (activityName === 'No Access') {
      return false;
    }

    // SUPER_ADMIN has full access by default
    if (this.isSuperAdmin()) {
      // But verify they don't have explicit "No Access"
      const privilegeCache = this.getPrivilegeCache();
      const noAccessKey = `${featureName}-No Access`;
      if (privilegeCache.includes(noAccessKey)) {
        return false;
      }
      return true;
    }
    
    const privilegeCache = this.getPrivilegeCache();
    const privilegeKey = `${featureName}-${activityName}`;
    const hasPrivilege = privilegeCache.includes(privilegeKey);
    
    // Also check if user has "No Access" - if so, deny all other privileges
    const noAccessKey = `${featureName}-No Access`;
    if (privilegeCache.includes(noAccessKey)) {
      return false;
    }
    
    return hasPrivilege;
  }

  /**
   * Check if user has any activity for a feature (excluding "No Access")
   * @param featureName - Feature name
   * @returns boolean - True if user has any access to the feature (not "No Access")
   */
  hasFeatureAccess(featureName: string): boolean {
    // SUPER_ADMIN has full access by default
    if (this.isSuperAdmin()) {
      // But verify they don't have explicit "No Access"
      const privilegeCache = this.getPrivilegeCache();
      const noAccessKey = `${featureName}-No Access`;
      if (privilegeCache.includes(noAccessKey)) {
        return false;
      }
      return true;
    }

    const privilegeCache = this.getPrivilegeCache();
    const featurePrivileges = privilegeCache.filter(privilege => 
      privilege.startsWith(`${featureName}-`)
    );
    
    // If user only has "No Access", return false
    if (featurePrivileges.length === 1 && featurePrivileges[0] === `${featureName}-No Access`) {
      return false;
    }
    
    // Return true if user has any privilege other than "No Access"
    return featurePrivileges.some(privilege => 
      !privilege.endsWith('-No Access')
    );
  }

  /**
   * Get all activities for a specific feature
   * @param featureName - Feature name
   * @returns Array of activity names
   */
  getFeatureActivities(featureName: string): string[] {
    const privilegeDetails = this.getPrivilegeDetails();
    return privilegeDetails
      .filter(p => p.featureName === featureName)
      .map(p => p.activityName);
  }

  /**
   * Check if user can perform a specific action
   * @param featureName - Feature name
   * @param requiredActivity - Required activity (e.g., "Update", "Update/Delete")
   * @returns boolean
   */
  canPerformAction(featureName: string, requiredActivity: string): boolean {
    // Check exact match first
    if (this.hasPrivilege(featureName, requiredActivity)) {
      return true;
    }
    
    // For "Update/Delete", also check if user has "Update" or "Delete"
    if (requiredActivity === "Update/Delete") {
      return this.hasPrivilege(featureName, "Update") ||
             this.hasPrivilege(featureName, "Delete");
    }
    
    return false;
  }

  /**
   * Check privilege by feature ID and activity name (similar to CompanyService.getRoleManagementPrivilege)
   * @param featureID - Feature ID
   * @param activityName - Activity name (e.g., "View", "Update", "Update/Delete", "No Access")
   * @returns boolean
   */
  getPrivilege(featureID: number, activityName?: string): boolean {
    if (isPlatformBrowser(this.platformId)) {
      const loginData = localStorage.getItem('loginData');
      if (loginData) {
        try {
          const parsedData = JSON.parse(loginData);
          
          // Check if user is SUPER_ADMIN
          const isSuperAdminUser = this.isSuperAdmin();
          
          // SUPER_ADMIN has full access (except "No Access")
          if (isSuperAdminUser && activityName !== 'No Access') {
            // But check if they have explicit "No Access" privilege
            const privilegeDetails = parsedData?.userFeatureActivityDTOs;
            if (privilegeDetails && Array.isArray(privilegeDetails)) {
              const noAccessPrivilege = privilegeDetails.find(
                (e: UserFeatureActivityDTO) => e.featureID === featureID && e.activityName === 'No Access'
              );
              if (noAccessPrivilege) {
                return false; // Even SUPER_ADMIN with "No Access" should be denied
              }
            }
            return true;
          }
          
          // Check privileges from userFeatureActivityDTOs
          const privilegeDetails = parsedData?.userFeatureActivityDTOs;
          if (privilegeDetails && Array.isArray(privilegeDetails)) {
            const featurePrivileges = privilegeDetails.filter(
              (e: UserFeatureActivityDTO) => e.featureID === featureID
            );
            
            if (featurePrivileges.length === 0) {
              return false;
            }
            
            // Check if user has "No Access" - if so, deny all other privileges
            const hasNoAccess = featurePrivileges.some(
              (e: UserFeatureActivityDTO) => e.activityName === 'No Access'
            );
            if (hasNoAccess) {
              return false; // "No Access" means no access
            }
            
            if (activityName) {
              // "No Access" should never return true
              if (activityName === 'No Access') {
                return false;
              }
              return featurePrivileges.some(
                (e: UserFeatureActivityDTO) => e.activityName === activityName
              );
            }
            
            // If no activity specified, return true if user has any access to the feature (not "No Access")
            return featurePrivileges.some(
              (e: UserFeatureActivityDTO) => e.activityName !== 'No Access'
            );
          }
        } catch {
          return false;
        }
      }
    }
    return false;
  }

  /**
   * Get all privileges as cache array
   */
  getPrivilegeCacheArray(): string[] {
    return this.getPrivilegeCache();
  }

  /**
   * Get all privileges as details array
   */
  getPrivilegeDetailsArray(): UserFeatureActivityDTO[] {
    return this.getPrivilegeDetails();
  }
}

