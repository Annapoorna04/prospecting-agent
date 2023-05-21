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



  date1: Date | undefined;
  value: number = 0;
  ngOnInit(): void {
    let interval = setInterval(() => {
        this.value = this.value + Math.floor(Math.random() * 10) + 1;
        if (this.value >= 100) {
            this.value = 100;
            clearInterval(interval);
        }
    }, 2000);
}
}
