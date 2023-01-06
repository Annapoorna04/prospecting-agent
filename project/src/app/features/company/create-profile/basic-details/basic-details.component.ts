import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'hb-basic-details',
  templateUrl: './basic-details.component.html',
  styleUrls: ['./basic-details.component.scss']
})
export class CompanyBasicDetailsComponent {
@Output() selectStep: EventEmitter<number> = new EventEmitter<number>();

  onSave() {
    this.selectStep.emit(2);
  }

}
