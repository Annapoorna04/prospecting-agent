import { Component,OnInit, ViewEncapsulation } from '@angular/core';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'hb-create-profile',
  templateUrl: './create-profile.component.html',
  styleUrls: ['./create-profile.component.scss']
})
export class CompanyProfileComponent implements OnInit {
  selectedStep = 1;
  steps: MenuItem[] = [
    {label: 'Basic Details' },
    {label: 'Payment'}
  ];
  
  constructor() {}

  ngOnInit() {
    
  }
}
