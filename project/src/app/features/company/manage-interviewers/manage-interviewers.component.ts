import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-manage-interviewers',
  templateUrl: './manage-interviewers.component.html',
  styleUrls: ['./manage-interviewers.component.scss']
})
export class ManageInterviewersComponent {
  interviewer: string | undefined;
  scheduleinterview:string | undefined;
  interview: any[] = [
    { date: '11-03-2023', time: '10:00 - 11:00',  itype: 'Bot interview', status: 'Scheduled', interviewer: 'Balaji, Jhelum Bhasu...' },
    { date: '15-03-2023', time: '20:00 - 21:00', itype: 'Online Interview', status: 'Canceled', interviewer: 'Balaji, Jhelum Bhasu...' }
  ];
  stateOptions: any[];
  value1: string = "LView";
  constructor() {
    this.stateOptions = [{label: 'List View', value: 'LView'}, {label: 'Calendar View', value: 'CView'}];
}
selectedDays: string[] = [];
dateModalDisplay: boolean = false;
  showdateModal() {
    this.dateModalDisplay = true;
  }
  date14: Date | undefined;
  images = {
    internal: `${environment.imageSrc}/internal-interviewer.png`,
    external: `${environment.imageSrc}/pi-2.png`,
  }
}
