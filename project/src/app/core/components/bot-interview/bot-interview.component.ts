import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';

@Component({
  selector: 'hb-bot-interview',
  templateUrl: './bot-interview.component.html',
  styleUrl: './bot-interview.component.scss'
})
export class BotInterviewComponent {

  images = {
    logo: `${environment.imageSrc}/logo.png`,
    white_logo: `${environment.imageSrc}/logo-white.png`,
  }

  @ViewChild("videoElement") public videoElement!: ElementRef;
  private stream: MediaStream | null = null;
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;

  skillset = [{
    label: 'JAVA',
    number: 5
  }, {
    label: 'JavaScript',
    number: 5
  }, {
    label: 'Angular',
    number: 5
  }, {
    label: 'Dot NET',
    number: 5
  }, {
    label: 'Ruby',
    number: 5
  }]

  questions= [{
    choice: 'int num',
    value: '01'
  },{
    choice: 'num int',
    value: '02'
  },{
    choice: 'integer num',
    value: '03'
  },{
    choice: 'Number int',
    value: '04'
  }]

  isCameraOn: boolean = false;

  constructor(
    private rotuer: Router,
    private userService: UserService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
  ) {
  }

  async ngAfterViewInit() {
    // await this.setupDevicesid();
  }

  async setupDevicesid() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: true
        });
        if (this.stream) {
          this.videoElement.nativeElement.srcObject = this.stream;
          this.videoElement.nativeElement.play();
          this.videoElement.nativeElement.controls = false;
          this.videoElement.nativeElement.style.transform = 'scaleX(-1)';
          this.isCameraOn = true;
          // this.error = null;
        } else {
          console.log("You have no output video device")
          this.isCameraOn = false;
          this.stream = null;
        }
      } catch (e) {
        // alert("Please enable video to continue with interview!")
        this.isCameraOn = false;
        this.stream = null;
        console.log("You have no output video device", e)


      }
    }
  }

  checkCameraStatus() {
    if (!this.stream) {
      return false;
    }
    const videoTracks = this.stream.getVideoTracks();
    return videoTracks.length > 0 && videoTracks[0].readyState === 'live';

  }
  startInterview() {
    if (!this.checkCameraStatus()) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Please enable video to continue with the interivew!'
      });
      return;
    }
  }

  async acceptTandC(){
    this.viewTermAndConditions = false;
    await this.setupDevicesid();
  }
}
