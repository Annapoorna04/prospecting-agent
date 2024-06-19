import { Component } from '@angular/core';
import { MessageService } from 'primeng/api';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';

@Component({
  selector: 'hb-slot-selection',
  templateUrl: './slot-selection.component.html',
  styleUrl: './slot-selection.component.scss'
})
export class SlotSelectionComponent {

  images = {
    logo: `${environment.imageSrc}/logo.png`,
    white_logo: `${environment.imageSrc}/logo-white.png`,
  }

  slots = [ {
    date: 'June 17, 2024',
    time: [ '2:00PM' , '3:00PM']
  },{
    date: 'June 18, 2024',
    time: [ '9:00AM', '2:00PM' , '4:00PM']
  },{
    date: 'June 19, 2024',
    time: [ '2:00PM' , '3:00PM', '6:30PM']
  },{
    date: 'June 20, 2024',
    time: [ '2:00PM' , '3:00PM']
  }]

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private spinnerService: LoadingSpinnerService,
  ){

  }

  ngOnInit() {

  }

}
