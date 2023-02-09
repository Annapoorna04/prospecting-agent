import { Component, EventEmitter, Output } from '@angular/core';
import { Router } from '@angular/router';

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
}
