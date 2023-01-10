import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'hb-candidate-account-verification',
  templateUrl: './candidate-account-verification.component.html',
  styleUrls: ['./candidate-account-verification.component.scss']
})
export class CandidateAccountVerificationComponent {
  @Output() selectStep: EventEmitter<number> = new EventEmitter<number>();

  onSave() {
    this.selectStep.emit(1);
  }

  onBackClick() {
    this.selectStep.emit(1);
  }
}
