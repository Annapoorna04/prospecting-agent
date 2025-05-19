import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../services/company.service';

@Component({
  selector: 'app-view-recording',
  templateUrl: './view-recording.component.html'
})
export class ViewRecordingComponent implements OnInit {
  token: string | null = null;
  videoLinks: string[] | null = null;
  videoUrl: string = '';
  selectedVideoOption: number | null = 0;


  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef<HTMLVideoElement>;

  constructor(
    private route: ActivatedRoute,
    private companyService: CompanyService
  ) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');
    if (this.token) {
      this.companyService.getRecordingByToken(this.token).subscribe({
        next: (res: any) => {
          console.log('API response:', res);
          if (res.success && Array.isArray(res.data) && res.data.length > 0) {
            this.videoLinks = res.data;
            this.setVideo(res.data[0]);
          }
          
        },
        error: (err) => {
          console.error('Failed to load video recordings', err);
        }
      });
    }
  }

  setVideo(video: string): void {
    this.videoUrl = video;
    setTimeout(() => {
      const videoEl = this.interviewVideo?.nativeElement;
      if (videoEl) {
        videoEl.load();
        videoEl.play().catch(err => console.warn('Autoplay failed:', err));
      }
    }, 0);
  }

  onClickVideo(video: string, index: number): void {
    this.selectedVideoOption = index;
    this.setVideo(video);
  }
}
