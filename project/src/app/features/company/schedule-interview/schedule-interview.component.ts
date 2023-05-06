import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-schedule-interview',
  templateUrl: './schedule-interview.component.html',
  styleUrls: ['./schedule-interview.component.scss']
})
export class ScheduleInterviewComponent {
  interviews: any[] = [
    { jobid: '001', jobtitle: 'Backend Developer', jobtype: 'Full Time',  Skills: 'HTML, CSS, Java Script, Figma', location: 'Bangalore' },
    { jobid: '002', jobtitle: 'Frontend Developer', jobtype: 'Full Time',  Skills: 'Python', location: 'Hyderabad'},
    { jobid: '003', jobtitle: 'Frontend Developer', jobtype: 'Part Time',  Skills: 'NodeJs, MongoDB', location: 'Hyderabad'},
    { jobid: '004', jobtitle: 'Backend Developer', jobtype: 'Part Time',  Skills: 'HTML, CSS, Java Script, Figma', location: 'Bangalore'},
    { jobid: '005', jobtitle: 'UI / UX Designer', jobtype: 'Full Time',  Skills: 'Wordpress, Magento, Shopify', location: 'Hyderabad'},
    { jobid: '006', jobtitle: 'Data Scientist', jobtype: 'Part Time',  Skills: 'Appian, Mendix', location: 'Hyderabad'},
    { jobid: '007', jobtitle: 'Python Developer', jobtype: 'Part Time',  Skills: 'HTML, CSS, Java Script', location: 'Bangalore'},
    { jobid: '008', jobtitle: 'Backend Developer', jobtype: 'Part Time',  Skills: 'NodeJs, MongoDB', location: 'Hyderabad'},
    { jobid: '009', jobtitle: 'Frontend Developer', jobtype: 'Full Time',  Skills: 'Wordpress, Magento, Shopify', location: 'Hyderabad'},
    { jobid: '010', jobtitle: 'Python Developer', jobtype: 'Part Time',  Skills: 'Appian, Mendix', location: 'Bangalore'},
    

  ];

 


}
