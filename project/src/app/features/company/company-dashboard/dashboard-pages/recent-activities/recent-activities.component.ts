import { Component, Input } from '@angular/core';

@Component({
  selector: 'hb-recent-activities',
  templateUrl: './recent-activities.component.html',
  styleUrl: './recent-activities.component.scss'
})
export class RecentActivitiesComponent {
  @Input() notifications: any[] = [];
  @Input() notificationData: { [key: string]: any[] } = {};
}
