import { Component,OnInit } from '@angular/core';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'hb-create-profile',
  templateUrl: './create-profile.component.html',
  styleUrls: ['./create-profile.component.scss']
})
export class CompanyProfileComponent implements OnInit {
  selectedStep = 1;
  steps: MenuItem[] = [];
  
  constructor() {}

  ngOnInit() {
    this.steps = [
      {label: 'Basic Details' },
      {label: 'Payment'}
    ];
  }
}
