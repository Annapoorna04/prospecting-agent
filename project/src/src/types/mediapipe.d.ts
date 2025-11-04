/**
 * TypeScript declarations for MediaPipe packages
 * Since these packages may not have TypeScript definitions
 */

declare module '@mediapipe/face_mesh' {
  export class FaceMesh {
    constructor(options?: {
      locateFile?: (file: string) => string;
    });
    setOptions(options: {
      maxNumFaces?: number;
      refineLandmarks?: boolean;
      minDetectionConfidence?: number;
      minTrackingConfidence?: number;
      selfieMode?: boolean;
    }): void;
    onResults(callback: (results: FaceMeshResults) => void): void;
    send(options: { 
      image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement 
    }): Promise<void>;
    close(): void;
  }

  export interface FaceMeshResults {
    multiFaceLandmarks?: Array<Array<{ x: number; y: number; z: number }>>;
    image?: HTMLCanvasElement;
  }
}

declare module '@mediapipe/camera_utils' {
  export class Camera {
    constructor(
      video: HTMLVideoElement, 
      options: {
        onFrame: () => void | Promise<void>;
        width?: number;
        height?: number;
      }
    );
    start(): Promise<void>;
    stop(): void;
  }
}

declare module '@mediapipe/control_utils' {
  export function FPS(): {
    tick: () => void;
    getFPS: () => number;
  };
}

declare module '@mediapipe/drawing_utils' {
  export function drawLandmarks(
    ctx: CanvasRenderingContext2D,
    landmarks: Array<{ x: number; y: number }>,
    connections?: Array<[number, number]>
  ): void;
}

