import { Component } from '@angular/core';
import { environment } from 'src/environments/environment';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { Observable } from 'rxjs';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';

const IMAGEDATA = [
  {
    "id": "1000",
    "title": "Matching developers with great companies.",
    "description": "HiperBrains is designed for organizations, institutions, and recruiters to substantially improve their screening processes, hire faster, and save hundreds of hours.",
    "image": "home-bg.jpg",
  },
  {
    "id": "1001",
    "title": "Monetize Your Expertise & Schedule remote interviews",
    "description": "Use your interviewing expertise on the HiperBrains Freelance Interviewers Platform and get paid for each interview.",
    "image": "banner3.jpg",
  },
  {
    "id": "1002",
    "title": "Find matching vacancies, Practice interviews",
    "description": "Create your profile and get ahead of the competition. Practice Interview- In-person, online, or with a bot.",
    "image": "banner2.jpg",
  }
];

@Component({
  selector: 'hb-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent {
  currentUser$: Observable<ICurrentUser | null>;
  imagesData = IMAGEDATA;
  imagePath = environment.imageSrc;
  images = {
    banner2: `${environment.imageSrc}/logo.png`,
    companyDown: `${environment.imageSrc}/dwn-comp-icon.png`,   
    jobDown: `${environment.imageSrc}/dwn-job-icon.png`, 
    interviewerDown: `${environment.imageSrc}/dwn-inter-icon.png`, 
  }
  userData:any;
  constructor(
                private store: Store<IAppState>,
            ) { 
      this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    }
    ngOnInit(): void {
      this.currentUser$.subscribe(userData =>{
         this.userData = userData;
       })
    }
}
