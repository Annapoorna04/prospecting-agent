import { Component, ElementRef, OnInit } from '@angular/core';

@Component({
  selector: 'hb-company-set-availability',
  templateUrl: './company-set-availability.component.html',
  styleUrl: './company-set-availability.component.scss'
})
export class CompanySetAvailabilityComponent {
  timeZone = [{
    timeZoneName: 'Eastern Standard Time (EST)  ',
    timeZoneValue: 1
  },
  {
    timeZoneName: 'Central European Time (CET)  ',
    timeZoneValue: 2
  },
  {
    timeZoneName: 'Australian Eastern Standard Time (AEST)  ',
    timeZoneValue: 3
  },
  {
    timeZoneName: 'Indian Standard Time (IST)  ',
    timeZoneValue: 4
  },
  {
    timeZoneName: 'Japan Standard Time (JST)  ',
    timeZoneValue: 5
  }
  ];
  selectedTimeZone: string = '';
  index = 0

}
