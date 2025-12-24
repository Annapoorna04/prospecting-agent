import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'app-a404-page',
  templateUrl: './a404-page.component.html',
  styleUrls: ['./a404-page.component.scss']
})
export class A404PageComponent implements OnInit {
  constructor(
    private router: Router,
    private userService: UserService
  ) { }

  ngOnInit() {
    // Immediately redirect if we're in post-login navigation flow
    const postLoginNavigation = sessionStorage.getItem('postLoginNavigation');
    if (postLoginNavigation === 'true') {
      // Get the redirect URL or default to candidate dashboard
      const redirectUrl = sessionStorage.getItem('redirectLink');
      if (redirectUrl) {
        // Clear flags and navigate immediately
        sessionStorage.removeItem('postLoginNavigation');
        sessionStorage.removeItem('redirectLink');
        this.router.navigateByUrl(redirectUrl).catch(() => {
          // If navigation fails, go to candidate dashboard
          const loginData = this.userService.getLoginData();
          if (loginData && typeof loginData === 'object' && loginData.userType && Array.isArray(loginData.userType) && loginData.userType[0] === 'CANDIDATE') {
            this.router.navigate(['/jobseeker/candidate-dashboard']);
          } else {
            this.router.navigate(['/home']);
          }
        });
        return;
      }
      
      // If no redirect URL, go to candidate dashboard if logged in as candidate
      const loginData = this.userService.getLoginData();
      if (loginData && typeof loginData === 'object' && loginData.userType && Array.isArray(loginData.userType) && loginData.userType[0] === 'CANDIDATE') {
        sessionStorage.removeItem('postLoginNavigation');
        this.router.navigate(['/jobseeker/candidate-dashboard']);
        return;
      }
    }
  }

  navigateToHome() {
    this.router.navigate(['/']);
  }
  goBack() {
    window.history.back();
  }
}
