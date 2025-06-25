import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-auth-left-section',
  templateUrl: './auth-left-section.component.html',
  styleUrls: ['./auth-left-section.component.scss']
})
export class AuthLeftSectionComponent {
  @Input() pageType!: string;
  // No additional logic needed as this is a presentational component
} 
