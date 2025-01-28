import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LoadingSpinnerService {

  constructor() { }

  private loadingSubject: BehaviorSubject<boolean> = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  showLoading(): void {
    try {
      console.log("check",this.showLoading)
      this.loadingSubject.next(true);
    } catch (error) {
      console.error('Error while showing loading:', error);
    }
  }
  
  hideLoading(): void {
    try {
      this.loadingSubject.next(false);
    } catch (error) {
      console.error('Error while hiding loading:', error);
    }
  }
  
}
