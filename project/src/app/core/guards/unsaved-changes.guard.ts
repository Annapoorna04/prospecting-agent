import { Injectable } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { Observable } from 'rxjs';

export interface CanComponentDeactivate {
  canDeactivate: () => Observable<boolean> | Promise<boolean> | boolean;
}

// @Injectable({
//   providedIn: 'root'
// })

// export class unsavedChangesGuard implements CanDeactivateFn<CanComponentDeactivate> {
//   canDeactivate(component: CanComponentDeactivate): Observable<boolean> | Promise<boolean> | boolean {
//     // Check if the component has unsaved changes
//   }
// }

export const unsavedChangesGuard: CanDeactivateFn<any> = (component, currentRoute, currentState, nextState) => {
  return component.canDeactivate ? component.canDeactivate() : true;
  // return true;
};
