import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-verified',
  templateUrl: './verified.component.html',
  styleUrls: ['./verified.component.scss']
})
export class VerifiedComponent {
  images = {
    verified: `/assets/app-images/verified-icon.png`,
    emailConfirmation: `/assets/images-v2/EmailConfirmation.svg`,
    hbLogo: `/assets/images-v2/HBLogo.svg`,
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
