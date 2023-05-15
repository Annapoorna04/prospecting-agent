import { Component, OnInit } from '@angular/core';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss']
})
export class CandidateProfileComponent implements OnInit {
  selectedStep = 0;
  steps: MenuItem[] = [];

  constructor() {}

  ngOnInit() {
    this.steps = [
      {label: 'Basic Details' },
      {label: 'Account Verification'}
    ];
  }
}
