import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {

  constructor(
    private router: Router
  ){

  }

  ngOnInit(){
    
  }

  onCardClick(){

  }
  navigateToCompanies() {
    this.router.navigateByUrl('/superAdmin/company');
  }
  navigateToJobseekers(){
    this.router.navigateByUrl('/superAdmin/jobseekers')
  }
 

}
