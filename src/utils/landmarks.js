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
