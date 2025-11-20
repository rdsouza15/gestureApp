// src/components/CameraView.tsx
import React, { useRef, useEffect, useState } from "react";
import { View, StyleSheet, Text, ActivityIndicator } from "react-native";
import { Camera, useCameraDevice, CameraPermissionStatus, useFrameProcessor } from "react-native-vision-camera";
import { Tensor } from "onnxruntime-react-native";
import { loadModel, extractLandmarks } from "../inference/onnxModel";
import { extractLandmarksFromFrame } from "../utils/landmarks";  // ✅ no .js


interface CameraViewProps {
  onLandmarksDetected: (landmarks: any) => void;
}


export default function CameraView({ onLandmarksDetected }: CameraViewProps) {
  const [cameraPermission, setCameraPermission] = useState<CameraPermissionStatus>("not-determined");
  const [cameraReady, setCameraReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const device = useCameraDevice("front");
  const cameraRef = useRef<Camera>(null);

  // 30-frame buffer for gesture model
  const frameBufferRef = useRef<number[][]>([]);

  // ONNX session
  const sessionRef = useRef<any>(null);
  useEffect(() => {
    (async () => {
      sessionRef.current = await loadModel();
    })();
  }, []);

  // Request camera permission
  useEffect(() => {
    (async () => {
      const permission = await Camera.requestCameraPermission();
      setCameraPermission(permission);
    })();
  }, []);

  // Timer to capture frames at ~10 FPS
  useEffect(() => {
    const interval = setInterval(() => {
      if (device && cameraPermission === "granted" && cameraReady) {
        processFrame();
      }
    }, 100);
    return () => clearInterval(interval);
  }, [device, cameraPermission, cameraReady]);

  const processFrame = async () => {
    if (!cameraRef.current || !sessionRef.current) return;

    setIsProcessing(true);

    let photo;
    for (let i = 0; i < 3; i++) {
      try{
        photo = await cameraRef.current.takePhoto({
          qualityPrioritization: "speed",
        });
        break;
      } catch(e) {
        console.warn("retry takePhoto:", e);
        await new Promise(r => setTimeout(r, 50));
      }
    }

    if(!photo) {
      console.error("Failed to take photo");
      return;
    }

    try {
      // 1️⃣ Take photo

      // 2️⃣ Read base64 (or raw bytes)
      const base64 = `file://${photo.path}`;

      // 3️⃣ Extract landmarks (x,y,z normalized 0-1)
      // const landmarks =  extractLandmarks(sessionRef, base64);
      const landmarks = await extractLandmarksFromFrame(base64);

      // // // 4️⃣ Push to frame buffer
      frameBufferRef.current.push(landmarks.flat());

      if (frameBufferRef.current.length >= 30) {
        // 5️⃣ Prepare ONNX tensor [1, 30, 1530]
        const inputArray = frameBufferRef.current.flat();
        // const tensor = new Tensor("float32", Float32Array.from(inputArray), [1, 30, 1530]);

        // 6️⃣ Run inference
        // const output = await sessionRef.current.run({ input: tensor });
        const output = await extractLandmarks(sessionRef.current, inputArray);
        const firstKey = Object.keys(output)[0];
        onLandmarksDetected(output[firstKey].data);

        // 7️⃣ Slide buffer: remove oldest frame
        frameBufferRef.current.shift();
      }
    } catch (err) {
      console.error("Processing error:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Permission & loading UI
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
      <Camera 
        ref={cameraRef} 
        style={{ flex: 1 }} 
        device={device} 
        isActive={true} 
        photo={true}
        onInitialized={() => setCameraReady(true)}
      />

      <View style={styles.overlay}>
        <View style={styles.indicator}>
          <View style={[styles.dot, isProcessing && styles.dotActive]} />
          <Text style={styles.overlayText}>{isProcessing ? "Processing..." : "Ready"}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  text: { color: "#fff" },
  error: { color: "#f44336" },
  overlay: { position: "absolute", top: 20, left: 0, right: 0, alignItems: "center" },
  indicator: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)", padding: 8, borderRadius: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#666", marginRight: 8 },
  dotActive: { backgroundColor: "#4CAF50" },
  overlayText: { color: "#fff" },
});
