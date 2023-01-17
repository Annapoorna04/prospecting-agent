import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'hb-candidate-profile-create',
  templateUrl: './candidate-profile-create.component.html',
  styleUrls: ['./candidate-profile-create.component.scss']
})
export class CandidateProfileCreateComponent {
  @Output() selectStep: EventEmitter<number> = new EventEmitter<number>();

  onSave() {
    this.selectStep.emit(2);
  }
}
