import { Component } from '@angular/core';

const IMAGEDATA = [
  {
    "id": "1000",
    "title": "Matching developers with great companies.",
    "description": "360 Interview is designed for organizations, institutions, and recruiters to substantially improve their screening processes, hire faster, and save hundreds of hours.",
    "image": "home-bg.jpg",
  },
  {
    "id": "1001",
    "title": "For Job seeker",
    "description": "Looking for ways to save money and time on hiring? 360 Interview is among the most popular skill assessment tools for hiring job-fit candidates.",
    "image": "banner3.jpg",
  },
  {
    "id": "1002",
    "title": "For the Interviewer",
    "description": "Practice coding, prepare for interviews, and get hired.",
    "image": "banner2.jpg",
  }
];

@Component({
  selector: 'hb-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent {
  imagesData = IMAGEDATA;
}
