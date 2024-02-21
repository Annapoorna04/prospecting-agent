import { CanDeactivate } from '@angular/router';
import { ViewCompanyProfileComponent } from '../../features/company/view-company-profile/view-company-profile.component';
import { Injectable } from '@angular/core';

@Injectable()
export class FormGuard implements CanDeactivate<ViewCompanyProfileComponent> {
  canDeactivate(component: ViewCompanyProfileComponent): boolean {
    if (!component.disableSaveButton()) {
      return confirm('Are you sure you want to navigate away and lose changes to the form?');
    }

    return true;
  }
}