import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

export interface VoiceAnalysisResult {
  audioLevel: number;
  isVoiceDetected: boolean;
  confidence: number;
  multipleVoices: boolean;
  characteristics: {
    hasVoiceFrequencies: boolean;
    dominantFrequency: number;
    suspiciousPattern: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class VoiceProcessingService {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private mediaStream: MediaStream | null = null;
  private dataArray: Uint8Array | null = null;
  
  private worker: Worker | null = null;
  private workerReady = new BehaviorSubject<boolean>(false);
  private analysisResults = new Subject<VoiceAnalysisResult>();
  
  public analysisResults$ = this.analysisResults.asObservable();
  public workerReady$ = this.workerReady.asObservable();
  
  private isProcessing = false;
  private animationFrame: number | null = null;
  
  private readonly VOICE_THRESHOLD = 50;
  private readonly ANALYSIS_THROTTLE = 50; // ms between analysis frames
  
  private lastAnalysisTime = 0;

  constructor(private ngZone: NgZone) {}

  async initialize(): Promise<void> {
    // Initialize worker in background
    await this.initializeWorker();
  }

  private async initializeWorker(): Promise<void> {
    if (this.worker) return;

    if (typeof Worker === 'undefined') {
      console.warn('Web Workers not supported, falling back to main thread');
      this.workerReady.next(false);
      return;
    }

    try {
      this.worker = new Worker(
        new URL('../../core/workers/voice-analysis.worker', import.meta.url),
        { type: 'module' }
      );

      this.worker.onmessage = (e: MessageEvent) => {
        this.ngZone.run(() => {
          if (e.data.type === 'analysis') {
            this.analysisResults.next(e.data.result);
          } else if (e.data.type === 'ready') {
            this.workerReady.next(true);
          } else if (e.data.type === 'error') {
            console.error('Worker analysis error:', e.data.error);
            // Fallback to main thread processing
            this.workerReady.next(false);
          }
        });
      };

      this.worker.onerror = (error) => {
        console.error('Voice analysis worker error:', error);
        this.ngZone.run(() => {
          this.workerReady.next(false);
        });
      };

      // Worker will be configured when startProcessing is called with audio context

    } catch (error) {
      console.error('Failed to initialize voice worker:', error);
      this.workerReady.next(false);
    }
  }

  async startProcessing(stream: MediaStream): Promise<void> {
    // AudioContext MUST be on main thread (Web Audio API requirement)
    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.8;

    this.mediaStream = stream;
    this.microphone = this.audioContext.createMediaStreamSource(stream);
    this.microphone.connect(this.analyser);

    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    // Initialize worker with correct sample rate
    await this.initializeWorker();
    
    if (this.worker) {
      this.worker.postMessage({
        type: 'configure',
        config: {
          voiceThreshold: this.VOICE_THRESHOLD,
          sampleRate: this.audioContext.sampleRate,
          fftSize: 256
        }
      });
    }

    // Start processing loop
    this.isProcessing = true;
    this.lastAnalysisTime = Date.now();
    this.processAudioLoop();
  }

  private processAudioLoop(): void {
    if (!this.isProcessing || !this.analyser || !this.dataArray) return;

    const now = Date.now();
    
    // Throttle processing to avoid overwhelming worker/main thread
    if (now - this.lastAnalysisTime < this.ANALYSIS_THROTTLE) {
      this.animationFrame = requestAnimationFrame(() => {
        this.processAudioLoop();
      });
      return;
    }

    this.lastAnalysisTime = now;

    // Get frequency data (fast, runs on main thread)
    (this.analyser as any).getByteFrequencyData(this.dataArray);

    // Send to worker for heavy processing (non-blocking)
    if (this.worker && this.workerReady.value) {
      // Create a copy of the array data for transfer to worker
      // We can't transfer the original TypedArray buffer as it's tied to the dataArray
      const frequencyDataCopy = new Uint8Array(this.dataArray);
      
      try {
        this.worker.postMessage({
          type: 'analyze',
          frequencyData: frequencyDataCopy.buffer,
          timestamp: Date.now()
        }, [frequencyDataCopy.buffer]);
      } catch (error) {
        console.warn('Failed to post message to worker, falling back to main thread:', error);
        this.processOnMainThread();
      }
    } else {
      // Fallback to main thread if worker not available
      this.processOnMainThread();
    }

    // Continue loop
    this.animationFrame = requestAnimationFrame(() => {
      this.processAudioLoop();
    });
  }

  private processOnMainThread(): void {
    // Fallback processing (if worker unavailable)
    if (!this.dataArray) return;

    const audioLevel = this.calculateAudioLevel(this.dataArray);
    const frequencyPeaks: Array<{ frequency: number; amplitude: number }> = [];
    const binSize = (this.audioContext?.sampleRate || 44100) / 256;
    
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
      if (this.dataArray[i] > this.VOICE_THRESHOLD) {
        const frequency = i * binSize;
        if (frequency >= 80 && frequency <= 400) {
          frequencyPeaks.push({
            frequency,
            amplitude: this.dataArray[i]
          });
        }
      }
    }
    
    const baseConfidence = Math.min(100, (frequencyPeaks.length / 5) * 100);
    const avgAudioLevel = sum / this.dataArray.length;
    let audioLevelBoost = 0;
    if (avgAudioLevel > this.VOICE_THRESHOLD) {
      audioLevelBoost = Math.min(40, (avgAudioLevel - this.VOICE_THRESHOLD) / 1.5);
    }
    const confidence = Math.min(100, baseConfidence + audioLevelBoost);
    
    const dominantPeak = frequencyPeaks.reduce(
      (best, cur) => (cur.amplitude > best.amplitude ? cur : best),
      { frequency: 0, amplitude: 0 }
    );
    
    const isVoiceDetected = audioLevel >= this.VOICE_THRESHOLD && 
                           frequencyPeaks.length > 0 && 
                           (confidence >= 20 || audioLevel >= 70);

    // Simplified result for main thread fallback
    this.analysisResults.next({
      audioLevel,
      isVoiceDetected,
      confidence,
      multipleVoices: false, // Skip complex multiple voice detection on main thread
      characteristics: {
        hasVoiceFrequencies: frequencyPeaks.length > 0,
        dominantFrequency: dominantPeak.frequency,
        suspiciousPattern: false
      }
    });
  }

  private calculateAudioLevel(dataArray: Uint8Array): number {
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    return sum / dataArray.length;
  }

  stopProcessing(): void {
    this.isProcessing = false;

    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.workerReady.next(false);
    }

    this.dataArray = null;
  }

  ngOnDestroy(): void {
    this.stopProcessing();
  }
}

