
// src/utils/landmarks.ts
import { Frame } from "react-native-vision-camera";

// Placeholder Holistic landmarks (33 body points, simplified)
export function getMockLandmarks() {
  return Array.from({length: 10}, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    z: Math.random(),
    visibility: 0.99,
    name: `landmark_${i}`
  }));
}

/**
 * Returns normalized landmark array from a camera frame.
 * For now, uses mock landmarks. Replace with MediaPipe WASM inference later.
 * Each landmark is {x, y, z}, normalized 0-1.
 */
export function extractLandmarksFromFrame(frame: Frame): number[][] {
  // MOCK: 51 keypoints * 3 (x,y,z) = 153
  // For gestures we need 30 frames -> the buffer handles this
  const numLandmarks = 510; 
  const landmarks: number[][] = [];

  for (let i = 0; i < numLandmarks; i++) {
    landmarks.push([
      Math.random(), // x normalized 0-1
      Math.random(), // y normalized 0-1
      Math.random(), // z normalized 0-1
    ]);
  }

  return landmarks; //[510, 3]
}
