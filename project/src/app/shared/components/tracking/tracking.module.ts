import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FaceTrackerComponent } from './face-tracker/face-tracker.component';
import { VoiceTrackerComponent } from './voice-tracker/voice-tracker.component';
import { KeyboardTrackerComponent } from './keyboard-tracker/keyboard-tracker.component';

import { MediaPipeService } from '../../services/mediapipe.service';
import { FaceDetectionWorkerService } from '../../services/face-detection-worker.service';
import { VoiceProcessingService } from '../../services/voice-processing.service';

@NgModule({
  declarations: [
    FaceTrackerComponent,
    VoiceTrackerComponent,
    KeyboardTrackerComponent
  ],
  imports: [
    CommonModule
  ],
  exports: [
    FaceTrackerComponent,
    VoiceTrackerComponent,
    KeyboardTrackerComponent
  ],
  providers: [
    MediaPipeService,
    FaceDetectionWorkerService,
    VoiceProcessingService
  ]
})
export class TrackingModule { }
