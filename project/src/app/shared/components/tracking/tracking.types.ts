export type ViolationSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface BaseViolation {
  type: string;
  timestamp: Date;
  severity: ViolationSeverity;
  description?: string;
  metadata?: Record<string, any>;
}

export type FaceViolationType = 
  | 'NO_FACE'
  | 'MULTIPLE_FACES'
  | 'LOOKING_AWAY'
  | 'LOOKING_UP'
  | 'LOOKING_DOWN'
  | 'LOOKING_LEFT'
  | 'LOOKING_RIGHT'
  | 'EYES_CLOSED'
  | 'FACE_OBSCURED';

export interface FaceTrackingViolation extends BaseViolation {
  type: FaceViolationType;
  confidenceScore: number;
  eyePosition?: { x: number; y: number };
  facePosition?: { x: number; y: number };
  eyeClosureRatio?: number;
  focusScore?: number;
  gazeDeviation?: number;
  headPose?: { yaw: number; pitch: number; roll: number };
}

export interface FaceTrackingData {
  faceDetected: boolean;
  multipleFaces: boolean;
  faceCount: number;
  isLookingAtScreen: boolean;
  gazeDirection: { x: number; y: number };
  eyesOpen: boolean;
  confidence: number;
  gazeDeviation?: number;
  headPose?: { yaw: number; pitch: number; roll: number };
  gazeDirectionViolation?: 'up' | 'right' | 'down' | 'left' | 'none';
  consecutiveGazeDirectionFrames: number;
  attentionScore?: number;
  timestamp: Date;
}

export interface FaceTrackingConfig {
  enabled: boolean;
  confidenceThreshold: number;
  faceDetectionInterval: number;
  gazeDeviationThreshold: number;
  consecutiveFramesForViolation: number;
  targetFPS: number;
  skipFrames: number;
  noFaceDurationThreshold: number;
  lookingAwayDurationThreshold: number;
  customViolationHandler?: (violation: FaceTrackingViolation) => void;
}

export type VoiceViolationType =
  | 'VOICE_DETECTED'
  | 'MULTIPLE_VOICES'
  | 'LOUD_NOISE'
  | 'BACKGROUND_NOISE'
  | 'SUSPICIOUS_PATTERN';

export interface VoiceTrackingViolation extends BaseViolation {
  type: VoiceViolationType;
  audioLevel: number;
  confidence: number;
  duration: number;
  frequencyData?: number[];
  voiceCharacteristics?: {
    dominantFrequency: number;
    hasVoiceFrequencies: boolean;
    suspiciousPattern: boolean;
  };
}

export interface VoiceTrackingData {
  isVoiceDetected: boolean;
  multipleVoices: boolean;
  audioLevel: number;
  confidence: number;
  duration: number;
  timestamp: Date;
  characteristics?: {
    dominantFrequency: number;
    hasVoiceFrequencies: boolean;
    suspiciousPattern: boolean;
  };
}

export interface VoiceTrackingConfig {
  enabled: boolean;
  voiceThreshold: number;
  silenceThreshold: number;
  voiceDurationThreshold: number;
  consecutiveFramesThreshold: number;
  multipleVoiceSensitivity: number;
  suspiciousPatternThreshold: number;
  analysisInterval: number;
  customViolationHandler?: (violation: VoiceTrackingViolation) => void;
}

export type KeyboardViolationType =
  | 'TAB_SWITCHING'
  | 'COPYING_ATTEMPT'
  | 'PASTE_ATTEMPT'
  | 'SCREENSHOT_ATTEMPT'
  | 'DEVELOPER_TOOLS'
  | 'FORBIDDEN_KEY'
  | 'SAVE_ATTEMPT'
  | 'PRINT_ATTEMPT'
  | 'FULLSCREEN_EXIT';

export interface KeyboardTrackingViolation extends BaseViolation {
  type: KeyboardViolationType;
  keyCombination: string;
  prevented: boolean;
  detectionMethod?: string;
  attemptCount?: number;
}

export interface KeyboardTrackingData {
  lastKeyEvent: string;
  isActive: boolean;
  violationCount: number;
  violationsByType: Map<KeyboardViolationType, number>;
  timestamp: Date;
}

export interface KeyboardTrackingConfig {
  enabled: boolean;
  detectTabSwitching: boolean;
  detectCopyPaste: boolean;
  detectScreenshots: boolean;
  detectDevTools: boolean;
  detectForbiddenKeys: boolean;
  preventRefresh: boolean;
  preventCopyPaste: boolean;
  preventScreenshots: boolean;
  forbiddenKeys?: string[];
  violationCooldown: number;
  customViolationHandler?: (violation: KeyboardTrackingViolation) => void;
}

export type TrackingViolation = 
  | FaceTrackingViolation 
  | VoiceTrackingViolation 
  | KeyboardTrackingViolation;

export type TrackingSystem = 'face' | 'voice' | 'keyboard';

export interface GenericViolationEvent {
  system: TrackingSystem;
  violation: TrackingViolation;
  sessionId?: string;
  userId?: string;
}

export type ViolationHandler = (event: GenericViolationEvent) => void;

export type WarningHandler = (message: string, severity: ViolationSeverity) => void;

export interface TrackingSession {
  sessionId: string;
  userId?: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  systems: {
    face: boolean;
    voice: boolean;
    keyboard: boolean;
  };
  violationSummary: {
    total: number;
    bySystem: Record<TrackingSystem, number>;
    bySeverity: Record<ViolationSeverity, number>;
  };
  metadata?: Record<string, any>;
}

export type SessionStatus = 'active' | 'paused' | 'ended' | 'error';

export interface TrackingConfiguration {
  sessionId?: string;
  userId?: string;
  faceTracking?: FaceTrackingConfig;
  voiceTracking?: VoiceTrackingConfig;
  keyboardTracking?: KeyboardTrackingConfig;
  autoStart?: boolean;
  enableWarnings?: boolean;
  saveViolations?: boolean;
  onViolation?: ViolationHandler;
  onWarning?: WarningHandler;
  onSessionEnd?: (session: TrackingSession) => void;
}

export const DEFAULT_FACE_TRACKING_CONFIG: FaceTrackingConfig = {
  enabled: true,
  confidenceThreshold: 0.7,
  faceDetectionInterval: 100,
  gazeDeviationThreshold: 30,
  consecutiveFramesForViolation: 30,
  targetFPS: 30,
  skipFrames: 1,
  noFaceDurationThreshold: 3000,
  lookingAwayDurationThreshold: 2000
};

export const DEFAULT_VOICE_TRACKING_CONFIG: VoiceTrackingConfig = {
  enabled: true,
  voiceThreshold: 50,
  silenceThreshold: 25,
  voiceDurationThreshold: 2000,
  consecutiveFramesThreshold: 1,
  multipleVoiceSensitivity: 0.6,
  suspiciousPatternThreshold: 5,
  analysisInterval: 100
};

export const DEFAULT_KEYBOARD_TRACKING_CONFIG: KeyboardTrackingConfig = {
  enabled: true,
  detectTabSwitching: true,
  detectCopyPaste: true,
  detectScreenshots: true,
  detectDevTools: true,
  detectForbiddenKeys: true,
  preventRefresh: true,
  preventCopyPaste: false,
  preventScreenshots: false,
  violationCooldown: 3000
};
