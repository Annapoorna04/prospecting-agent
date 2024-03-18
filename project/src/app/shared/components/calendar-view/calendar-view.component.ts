import { Component, OnInit } from '@angular/core';

import { MbscCalendarEvent, MbscEventcalendarOptions, Notifications, setOptions } from '@mobiscroll/angular-ivy';

setOptions({
  theme: 'ios',
  themeVariant: 'light',
});

@Component({
  selector: 'hb-calendar-view',
  templateUrl: './calendar-view.component.html',
  styleUrl: './calendar-view.component.scss',
  providers: [Notifications],
})
export class CalendarViewComponent implements OnInit {
  constructor(
    private notify: Notifications,
  ) {}

  myEvents: MbscCalendarEvent[] = [];

  eventSettings: MbscEventcalendarOptions = {
    clickToCreate: false,
    dragToCreate: false,
    dragToMove: false,
    dragToResize: false,
    eventDelete: false,
    view: {
      calendar: {
        labels: true,
      },
    },
    onEventClick: (args) => {
      this.notify.toast({
        message: args.event.title,
      });
    },
  };

  ngOnInit(): void {
    console.log('here', window)
    this.myEvents = [
      { 
        "start": "2024-03-18T08:00:00.000Z", 
        "end": "2024-03-21T17:00:00.000Z", 
        "title": "Business of Software Conference", 
        "color": "#ff6d42" 
      }, 
      { 
        "start": "2024-03-23T12:00:00.000Z",
        "end": "2024-03-24T20:00:00.000Z",
        "title": "Friends binge marathon",
        "color": "#7bde83" 
      },
      { 
        "start": "2024-03-30T12:00:00.000Z", 
        "end": "2024-03-31T19:00:00.000Z", 
        "title": "Friends binge marathon", 
        "color": "#7bde83" 
      }, 
      { 
        "start": "2024-03-17T08:00:00.000Z",
        "end": "2024-03-17T09:00:00.000Z", 
        "title": "Product team mtg.", 
        "color": "#913aa7" 
      }, 
      { 
        "start": "2024-03-17T10:00:00.000Z", 
        "end": "2024-03-17T11:00:00.000Z", 
        "title": "Green box to post office", "color": "#6e7f29"
      },
      { 
        "start": "2024-03-17T13:00:00.000Z",
        "end": "2024-03-17T14:00:00.000Z",
        "title": "Lunch @ Butcher's", 
        "color": "#bb0000" 
      },
      { 
        "start": "2024-03-17T15:00:00.000Z", 
        "end": "2024-03-17T16:00:00.000Z", 
        "title": "Status Update Meeting", 
        "color": "#00aabb" 
      },];
  }
}
