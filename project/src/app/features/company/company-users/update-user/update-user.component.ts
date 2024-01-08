import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'hb-update-user',
  templateUrl: './update-user.component.html',
  styleUrl: './update-user.component.scss'
})
export class UpdateUserComponent implements OnInit {

  statusValue :any
  
  roleList = [
    { name: 'Hiring Manager', value: 'Hiring Manager' },
    { name: 'Company Admin', value: 'Company Admin' },
    { name: 'Scheduling', value: 'Scheduling' },
    { name: 'Interviewer', value: 'Interviewer' },
    { name: 'User', value: 'User' },
    { name: 'Recruitment', value: 'Recruitment' }
  ]

  constructor(){

  }

  ngOnInit(): void {
  }

}
