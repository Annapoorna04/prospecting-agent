import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'hb-choose-plan',
  templateUrl: './choose-plan.component.html',
  styleUrls: ['./choose-plan.component.scss']
})
export class ChoosePlanComponent {
  @Output() selectStep: EventEmitter<number> = new EventEmitter<number>();

  onBackClick() {
    this.selectStep.emit(1);
  }
}
