import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'hb-create-interviewer-profile',
  templateUrl: './create-interviewer-profile.component.html',
  styleUrls: ['./create-interviewer-profile.component.scss']
})
export class CreateInterviewerProfileComponent {
  @Output() selectStep: EventEmitter<number> = new EventEmitter<number>();

  onSave() {
    this.selectStep.emit(2);
  }
}
