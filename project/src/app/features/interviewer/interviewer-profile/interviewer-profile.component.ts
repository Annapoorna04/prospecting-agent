import { Component, OnInit } from '@angular/core';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'hb-interviewer-profile',
  templateUrl: './interviewer-profile.component.html',
  styleUrls: ['./interviewer-profile.component.scss']
})
export class InterviewerProfileComponent implements OnInit {
  selectedStep = 0;
  steps: MenuItem[] = [];

  constructor() {}

  ngOnInit() {
    this.steps = [
      {label: 'Basic Details' },
      {label: 'Complete Profile'},
      {label: 'Account Verification'}
    ];
  }
}

