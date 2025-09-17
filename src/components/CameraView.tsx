// src/components/CameraView.tsx
import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, Alert } from 'react-native';
import {
  Camera,
  useCameraDevice,
  useFrameProcessor,
  CameraPermissionStatus,
} from 'react-native-vision-camera';
import { useSharedValue, runOnJS } from 'react-native-reanimated';
import { mediaProcessor, convertFrameForProcessing } from '../ml/MediaPipeProcessor';

// Types for landmarks
interface Landmark {
  x: number;
  y: number;
  z: number;
}

interface FrameLandmarks {
  face?: Landmark[];
  left?: Landmark[];
  right?: Landmark[];
}

interface CameraViewProps {
  onLandmarksDetected: (landmarks: FrameLandmarks) => void;
}

// MediaPipe Holistic Results interface
interface MediaPipeResults {
  faceLandmarks?: Array<{ x: number; y: number; z: number }>;
  leftHandLandmarks?: Array<{ x: number; y: number; z: number }>;
  rightHandLandmarks?: Array<{ x: number; y: number; z: number }>;
}

const CameraView: React.FC<CameraViewProps> = ({ onLandmarksDetected }) => {
  const [cameraPermission, setCameraPermission] = useState<CameraPermissionStatus>('not-determined');
  const [isProcessing, setIsProcessing] = useState(false);
  const device = useCameraDevice('front'); // Use front camera for selfie gestures
  
  const frameCount = useSharedValue(0);
  const lastProcessTime = useSharedValue(0);

  // Check camera permissions on mount
  useEffect(() => {
    checkCameraPermission();
  }, []);

  const checkCameraPermission = async () => {
    const permission = await Camera.getCameraPermissionStatus();
    setCameraPermission(permission);
    
    if (permission === 'not-determined') {
      const newPermission = await Camera.requestCameraPermission();
      setCameraPermission(newPermission);
    }
    
    if (permission === 'denied') {
      Alert.alert(
        'Camera Permission',
        'Camera access is required for gesture recognition. Please enable it in settings.',
        [{ text: 'OK' }]
      );
    }
  };

  // // Process frame with MediaPipe
  const processFrameWithMediaPipe = async (frame: any): Promise<FrameLandmarks> => {
    try {
      // Convert frame data for processing
      const frameData = convertFrameForProcessing(frame);
      
      // Process with MediaPipe
      const results = await mediaProcessor.processFrame(frameData);
      
      // Convert to our expected format
      const landmarks: FrameLandmarks = {
        face: results.faceLandmarks,
        left: results.leftHandLandmarks, 
        right: results.rightHandLandmarks,
      };
      
      return landmarks;
    } catch (error) {
      console.error('MediaPipe processing error:', error);
      return {};
    }
  };

  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    
    // Simple frame counting without complex logic
    frameCount.value += 1;
    
    // Don't do async operations in worklets - move to runOnJS
    if (frameCount.value % 10 === 0) { // Every 10th frame
      runOnJS(processFrame)(frame);
    }
  }, []);

  const processFrame = async (frame: any) => {
    try {
      setIsProcessing(true);
      
      // Process with MediaPipe
      const landmarks = await processFrameWithMediaPipe(frame);
      
      // Only send landmarks if we have valid data
      if (landmarks.face || landmarks.left || landmarks.right) {
        onLandmarksDetected(landmarks);
      }
      
    } catch (error) {
      console.error('Frame processing error:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Show loading while waiting for camera permission
  if (cameraPermission === 'not-determined') {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.statusText}>Requesting camera permission...</Text>
      </View>
    );
  }

  // Show error if permission denied
  if (cameraPermission === 'denied') {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Camera permission denied</Text>
        <Text style={styles.statusText}>Please enable camera access in settings</Text>
      </View>
    );
  }

  // Show loading if no device available
  if (!device) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.statusText}>Loading camera...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
    {device && cameraPermission ? (
      <Camera
        style={{ flex: 1 }}
        device={device}
        isActive={true}
        frameProcessor={frameProcessor}
      />
    ) : (
      // Render a placeholder or permission request message
      <Text>Camera permission not granted or device not found.</Text>
    )}
      {/* Overlay with processing indicator */}
      <View style={styles.overlay}>
        <View style={styles.statusIndicator}>
          <View style={[styles.processingDot, isProcessing && styles.processingActive]} />
          <Text style={styles.overlayText}>
            {isProcessing ? 'Processing...' : 'Ready'}
          </Text>
        </View>
        
        {/* Visual guides for hand placement */}
        <View style={styles.guideContainer}>
          <View style={[styles.handGuide, styles.leftHandGuide]}>
            <Text style={styles.guideText}>Left Hand</Text>
          </View>
          <View style={[styles.handGuide, styles.rightHandGuide]}>
            <Text style={styles.guideText}>Right Hand</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  processingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#666',
    marginRight: 8,
  },
  processingActive: {
    backgroundColor: '#4CAF50',
  },
  overlayText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  statusText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 10,
    textAlign: 'center',
  },
  errorText: {
    color: '#f44336',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  guideContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
  },
  handGuide: {
    width: 80,
    height: 80,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  leftHandGuide: {
    // Position for left hand
  },
  rightHandGuide: {
    // Position for right hand
  },
  guideText: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
});

export default CameraView;