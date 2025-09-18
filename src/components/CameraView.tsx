// src/components/CameraView.tsx - Remove all frame processing
import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, Alert } from 'react-native';
import {
  Camera,
  useCameraDevice,
  CameraPermissionStatus,
} from 'react-native-vision-camera';
import { getMockLandmarks } from "../utils/landmarks"; // placeholder or real processor
// Remove: useFrameProcessor, useSharedValue, runOnJS imports

interface CameraViewProps { 
  onLandmarksDetected: (landmarks: any) => void;
}

export default function CameraView({ onLandmarksDetected }: CameraViewProps) {
  const [cameraPermission, setCameraPermission] = useState<CameraPermissionStatus>('not-determined');
  const [isProcessing, setIsProcessing] = useState(false);
  const device = useCameraDevice('front');

  // 🔑 Request permission once when the component mounts
  useEffect(() => {
    (async () => {
      const permission = await Camera.requestCameraPermission();
      setCameraPermission(permission);
    })();
  }, []);
  
  // Use timer instead of frame processor
  useEffect(() => {
    const interval = setInterval(() => {
      if (device && cameraPermission === 'granted') {
        processTimerFrame();
      }
    }, 100); // 10 FPS equivalent

    return () => clearInterval(interval);
  }, [device, cameraPermission]);

  const processTimerFrame = async () => {
    try {
      setIsProcessing(true);
      
      // Generate mock landmarks (simulate real processing)
      const landmarks = await getMockLandmarks();
      onLandmarksDetected(landmarks);
      
    } catch (error) {
      console.error('Processing error:', error);
    } finally {
      setIsProcessing(false);
    }
  };

    if (cameraPermission === "not-determined") {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.text}>Requesting camera permission...</Text>
      </View>
    );
  }
  if (cameraPermission === "denied") {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Camera permission denied</Text>
      </View>
    );
  }
  if (!device) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.text}>Loading camera...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {device && cameraPermission === 'granted' ? (
        <Camera
          style={{ flex: 1 }}
          device={device}
          isActive={true}
        />
      ) : (
        <Text style={styles.errorText}>Camera not available</Text>
      )}
      {/* Your overlay UI */}
      <View style={styles.overlay}>
        <View style={styles.indicator}>
          <View style={[styles.dot, isProcessing && styles.dotActive]} />
          <Text style={styles.overlayText}>{isProcessing ? "Processing..." : "Ready"}</Text>
        </View>
      </View>   
    </View>
    
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1, 
    backgroundColor: '#000'
  },
  title: {
    color: '#fff', 
    fontSize: 22, 
    textAlign: 'center', 
    marginVertical: 10,
    fontWeight: 'bold'
  },
  statusContainer: {
    padding: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 10,
    marginBottom: 10,
    borderRadius: 8
  },
  statusText: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 5
  },
  predictionText: {
    color: '#4CAF50',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10
  },
  confidenceText: {
    color: '#2196F3',
    fontSize: 16,
    marginTop: 5
  },
  cameraWrapper: {
    flex: 1,
    marginHorizontal: 10,
    borderRadius: 12,
    overflow: 'hidden'
  },
  controlsContainer: {
    padding: 20,
    alignItems: 'center'
  },
  button: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: 200,
    alignItems: 'center'
  },
  buttonActive: {
    backgroundColor: '#f44336'
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold'
  },
  overlay: { 
    position: "absolute", 
    top: 20, 
    left: 0, 
    right: 0, 
    alignItems: "center" 
  },
  indicator: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)", padding: 8, borderRadius: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#666", marginRight: 8 },
  dotActive: { backgroundColor: "#4CAF50" },
  overlayText: { color: "#fff" },
});