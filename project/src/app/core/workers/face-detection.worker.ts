/**
 * Face Detection Web Worker
 * Runs face detection computations in a separate thread to avoid blocking UI
 */

interface FaceDetectionMessage {
  type: 'detect' | 'configure';
  imageData?: ImageData;
  width?: number;
  height?: number;
  config?: any;
}

interface FaceDetectionResult {
  type: 'result' | 'error';
  faceDetected: boolean;
  gazeDirection?: { x: number; y: number };
  confidence?: number;
  faceCenter?: { x: number; y: number };
  error?: string;
}

/**
 * Optimized skin tone detection (runs in worker thread)
 */
function detectSkinTone(
  data: Uint8ClampedArray, 
  width: number, 
  height: number
): { 
  detected: boolean; 
  faceCenter: { x: number; y: number }; 
  skinRatio: number;
} {
  let skinPixels = 0;
  let totalX = 0;
  let totalY = 0;
  const totalPixels = width * height;
  
  // Use more aggressive sampling for better performance
  const sampleSize = 8; // Sample every 8th pixel
  
  for (let i = 0; i < data.length; i += (sampleSize * 4)) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    if (isSkinTone(r, g, b)) {
      const pixelIndex = i / 4;
      const x = pixelIndex % width;
      const y = Math.floor(pixelIndex / width);
      
      skinPixels++;
      totalX += x;
      totalY += y;
    }
  }
  
  const skinRatio = (skinPixels * sampleSize * sampleSize) / totalPixels;
  
  return {
    detected: skinRatio > 0.05,
    faceCenter: skinPixels > 0 ? {
      x: totalX / skinPixels,
      y: totalY / skinPixels
    } : { x: width / 2, y: height / 2 },
    skinRatio
  };
}

/**
 * Skin tone detection algorithm
 */
function isSkinTone(r: number, g: number, b: number): boolean {
  return (
    r > 60 && g > 30 && b > 15 &&
    r > g && r > b &&
    Math.abs(r - g) > 8 &&
    Math.abs(r - b) > 8 &&
    r < 250 && g < 250 && b < 250 &&
    (r + g + b) > 100 && (r + g + b) < 700 &&
    r / (r + g + b) > 0.35 &&
    g / (r + g + b) > 0.25 &&
    b / (r + g + b) < 0.4
  );
}

/**
 * Detect gaze direction from face position
 */
function detectGazeDirection(
  imageData: Uint8ClampedArray, 
  width: number, 
  height: number, 
  faceCenter: { x: number; y: number }
): { x: number; y: number } {
  const centerX = width / 2;
  const centerY = height / 2;
  
  const gazeX = (faceCenter.x - centerX) / centerX;
  const gazeY = (faceCenter.y - centerY) / centerY;
  
  return { x: gazeX, y: gazeY };
}

// Worker message handler
self.onmessage = function(e: MessageEvent<FaceDetectionMessage>) {
  const { type, imageData, width, height, config } = e.data;
  
  if (type === 'configure') {
    // Handle configuration updates if needed
    return;
  }
  
  if (type === 'detect' && imageData && width && height) {
    try {
      const detection = detectSkinTone(imageData.data, width, height);
      
      const result: FaceDetectionResult = {
        type: 'result',
        faceDetected: detection.detected,
        confidence: Math.min(1.0, detection.skinRatio * 2),
        faceCenter: detection.faceCenter,
        gazeDirection: detection.detected 
          ? detectGazeDirection(imageData.data, width, height, detection.faceCenter)
          : { x: 0, y: 0 }
      };
      
      self.postMessage(result);
    } catch (error) {
      self.postMessage({
        type: 'error',
        faceDetected: false,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
};

