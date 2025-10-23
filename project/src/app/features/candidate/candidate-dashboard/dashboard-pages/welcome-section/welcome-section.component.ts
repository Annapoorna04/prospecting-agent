import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-welcome-section',
  templateUrl: './welcome-section.component.html',
  styleUrls: ['./welcome-section.component.scss']
})
export class WelcomeSectionComponent {
  @Input() user: any = {};
  
  // Open to work status
  isOpenToWork: boolean = true; // Default to open to work

  constructor(private router: Router) {}

  get currentTimeGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  // Toggle open to work status
  toggleOpenToWork(): void {
    this.isOpenToWork = !this.isOpenToWork;
    // Here you can add API call to update user's availability status
    console.log('Open to work status:', this.isOpenToWork ? 'Active' : 'Inactive');
  }

  // Handle verify profile button click
  handleVerifyProfile(): void {
    // Navigate to profile verification page or open verification modal
    console.log('Navigate to profile verification');
    this.router.navigate(['/jobseeker/profile-verification']);
  }
}