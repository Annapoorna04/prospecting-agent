import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CommonService {

  sidebarCollapsed$: BehaviorSubject<boolean> = new BehaviorSubject(false);

  constructor() { }

  handleSidebarCollpase() {
    this.sidebarCollapsed$.next(!this.sidebarCollapsed$.getValue());
  }
}
