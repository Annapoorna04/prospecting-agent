import { Component, OnInit } from '@angular/core';
import { MenuItem, MessageService } from 'primeng/api';

@Component({
  selector: 'hb-company',
  templateUrl: './company.component.html',
  styleUrls: ['./company.component.scss']
})
export class CompanyComponent implements OnInit {
selectedStep = 1;
steps: MenuItem[] = [];

constructor(private messageService: MessageService) {

}

ngOnInit() {
  this.steps = [
    {label: 'Basic Details' },
    {label: 'Payment'}
  ];
}
}
