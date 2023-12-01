import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'hb-verified',
  templateUrl: './verified.component.html',
  styleUrls: ['./verified.component.scss']
})
export class VerifiedComponent {
  images = {
    verified: `${environment.imageSrc}/verified-icon.png`,
  }

  userType: string = '';

  constructor( private route: ActivatedRoute, private router: Router){}

  ngOnInit(): void{
    this.userType = this.route.snapshot.queryParams['userType'];
  }

  onLogin(){
    if (this.userType == 'Company') {
      this.router.navigateByUrl('/login/company');
    } else if (this.userType == 'Candidate') {
      this.router.navigateByUrl('/login/candidate');
    } else {
      this.router.navigateByUrl('/login/interviewer');
    }
  }
}
