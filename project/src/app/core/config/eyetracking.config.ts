/**
 * Eye Tracking Configuration
 * Centralized configuration for all thresholds and constants
 * This eliminates magic numbers scattered throughout the code
 */

export const EYETRACKING_CONFIG = {
  // Gaze direction thresholds
  GAZE: {
    HORIZONTAL_THRESHOLD: 0.08,  // 8% deviation from center
    VERTICAL_THRESHOLD: 0.06,     // 6% deviation from center
    DIRECTION_VIOLATION_THRESHOLD: 0.20,  // 20% for directional violations
    DIRECTION_VIOLATION_FRAMES: 4,        // 4 consecutive frames required
    WARNING_COOLDOWN: 5000                 // 5 seconds between warnings (ms)
  },
  
  // Head pose thresholds (degrees)
  HEAD_POSE: {
    YAW_VIOLATION_DEG_ENTER: 18,  // 18 degrees to enter violation
    YAW_VIOLATION_DEG_EXIT: 12,   // 12 degrees to exit violation
    PITCH_VIOLATION_DEG_ENTER: 12,  // For looking down
    PITCH_VIOLATION_DEG_EXIT: 8,    // For looking down
    PITCH_UP_VIOLATION_DEG_ENTER: 6,   // More sensitive for up (negative pitch)
    PITCH_UP_VIOLATION_DEG_EXIT: 3,
    TURN_THRESHOLD: 25,                // 25 degrees overall threshold
    DIRECTION_VIOLATION_FRAMES: 4      // 4 consecutive frames for head-based violations
  },
  
  // Processing configuration
  PROCESSING: {
    INTERVAL_MS: 100,             // ~10 FPS base rate (optimized for performance)
    SMOOTHING_ALPHA: 0.35,        // 35% new data, 65% old data for gaze
    HEAD_SMOOTHING_ALPHA: 0.25    // 25% new, 75% old for head pose (more responsive)
  },
  
  // Calibration settings
  CALIBRATION: {
    DURATION_MS: 5000,            // 5 seconds calibration period
    SAMPLES: 30,                   // 30 samples to collect
    THRESHOLD_MULTIPLIER: 1.5,    // 150% of base threshold after calibration
    FRAMES: 30                     // Number of frames for calibration
  },
  
  // Blink detection settings
  BLINK: {
    ASPECT_RATIO_THRESHOLD: 0.25,
    CONFIDENCE_THRESHOLD: 0.6,
    MAX_BLINK_FRAMES: 8,           // Maximum frames for a blink
    MIN_OPEN_FRAMES: 3,            // Minimum frames eyes must be open
    HISTORY_SIZE: 15                // Size of blink history buffer
  },
  
  // Eye corner proximity detection (extreme eye movement)
  EYE_CORNER: {
    PROXIMITY_THRESHOLD: 0.60,     // 60% of eye width
    DURATION_MS: 5000,             // 5 seconds sustained
    WARNING_COOLDOWN: 5000         // 5 seconds between warnings
  },
  
  // Face detection thresholds
  FACE_DETECTION: {
    MULTIPLE_FACE_FRAMES: 15,      // ~0.5 seconds at 30fps
    NO_FACE_FRAMES: 30,            // ~1 second at 30fps
    WARNING_COOLDOWN: 5000,         // 5 seconds between warnings
    MAX_FACES: 2                    // Maximum number of faces to detect
  },
  
  // Frame queue settings
  FRAME_QUEUE: {
    MAX_SIZE: 3,                   // Reduced for lower memory and faster processing
    PRIORITY_THRESHOLD: 2          // Threshold for high priority frames
  },
  
  // Performance monitoring
  PERFORMANCE: {
    MONITORING_ENABLED: true,
    ADAPTIVE_THROTTLING: true,     // Enable adaptive FPS based on performance
    LOW_FPS_THRESHOLD: 8,          // FPS below this triggers throttling (lowered)
    HIGH_FPS_THRESHOLD: 15,        // FPS above this allows faster processing (lowered)
    MEMORY_POOL_SIZE: 3,           // Size of object pool for ImageData reuse
    SKIP_FRAMES_ON_HIGH_LOAD: true, // Skip frames when CPU is struggling
    HIGH_LOAD_THRESHOLD_MS: 80     // If frame takes >80ms, start skipping
  }
} as const;

