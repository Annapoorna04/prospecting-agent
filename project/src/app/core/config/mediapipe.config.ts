/**
 * MediaPipe Configuration
 * Centralized configuration for MediaPipe FaceMesh settings
 */

export const MEDIAPIPE_CONFIG = {
  // MediaPipe version and base path
  VERSION: '0.4.1633559619',
  
  // Asset paths - points to local assets after npm installation
  ASSETS_BASE_PATH: '/assets/mediapipe',
  
  // Detection configuration
  DETECTION: {
    MAX_NUM_FACES: 2,
    REFINE_LANDMARKS: true,  // Keep enabled for iris tracking
    MIN_DETECTION_CONFIDENCE: 0.5,  // Lowered for faster initial detection
    MIN_TRACKING_CONFIDENCE: 0.5     // Lowered for faster tracking
  },
  
  // Component-specific configurations (can override defaults)
  EYETRACKING: {
    MIN_DETECTION_CONFIDENCE: 0.6,
    MIN_TRACKING_CONFIDENCE: 0.6
  },
  
  BOT_INTERVIEW: {
    MIN_DETECTION_CONFIDENCE: 0.6,  // Changed from 0.8 to match eyetracking
    MIN_TRACKING_CONFIDENCE: 0.6
  },
  
  // Retry configuration
  RETRY: {
    MAX_ATTEMPTS: 3,
    INITIAL_DELAY_MS: 300,
    MAX_DELAY_MS: 3000,
    EXPONENTIAL_BACKOFF: true
  },
  
  // WASM abort recovery
  WASM_RECOVERY: {
    MAX_RETRIES: 4,
    RETRY_DELAYS: [300, 1000, 3000, 5000],  // Exponential backoff delays with 5-second final retry
    TIMEOUT_MS: 5000                   // Timeout per recovery attempt
  },

  // Performance and concurrency configuration
  PERFORMANCE: {
    MAX_CONCURRENT_STREAMS: 3,        // Maximum concurrent detect() calls (pool size)
    TARGET_FPS: 15,                    // Target FPS for detection throttling
    FPS_THROTTLE_ENABLED: true,       // Enable FPS throttling
    QUEUE_MAX_SIZE: 100,               // Maximum queue size to prevent memory buildup
    CLEANUP_TIMEOUT_MS: 2000,          // Max time to wait for pending operations during cleanup
    PENDING_OPS_WARN_THRESHOLD: 10     // Warn if pending operations exceed this
  }
} as const;

