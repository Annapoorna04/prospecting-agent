import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AvailabilityCommunicationService {
  private saveAvailabilitySource = new Subject<void>();
  saveAvailability$ = this.saveAvailabilitySource.asObservable();

  triggerSaveAvailability() {
    this.saveAvailabilitySource.next();
  }
}
