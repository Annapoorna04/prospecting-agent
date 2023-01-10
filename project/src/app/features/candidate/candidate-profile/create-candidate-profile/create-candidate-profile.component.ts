import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'hb-create-candidate-profile',
  templateUrl: './create-candidate-profile.component.html',
  styleUrls: ['./create-candidate-profile.component.scss']
})
export class CreateCandidateProfileComponent {
  @Output() selectStep: EventEmitter<number> = new EventEmitter<number>();

  onSave() {
    this.selectStep.emit(2);
  }
}
