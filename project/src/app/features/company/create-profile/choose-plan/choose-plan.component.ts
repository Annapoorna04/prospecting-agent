import { Component, EventEmitter, Output } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
@Component({
  selector: 'hb-choose-plan',
  templateUrl: './choose-plan.component.html',
  styleUrls: ['./choose-plan.component.scss']
})
export class ChoosePlanComponent {
  constructor(private router: Router) {}

  @Output() onStepSelection: EventEmitter<number> = new EventEmitter<number>();

  onBackClick() {
    this.onStepSelection.emit(1);
  }

  onSave() {
    this.router.navigate(['company', 'dashboard']);
  }
  images = {
    credit: `${environment.imageSrc}/credit.png`,
    chat: `${environment.imageSrc}/chat.png`,   
    bi: `${environment.imageSrc}/bi.png`, 
    oi: `${environment.imageSrc}/oi.png`, 
    oi2: `${environment.imageSrc}/oi-2.png`, 
    pi: `${environment.imageSrc}/pi.png`, 
    pi2: `${environment.imageSrc}/pi-2.png`, 
  }
}
