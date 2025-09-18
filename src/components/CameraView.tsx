// src/components/CameraView.tsx - Remove all frame processing
import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, Alert } from 'react-native';
import {
  Camera,
  useCameraDevice,
  CameraPermissionStatus,
} from 'react-native-vision-camera';
import { Tensor } from "onnxruntime-react-native";
import { loadModel } from "../inference/onnxModel";
import { getMockLandmarks } from "../utils/landmarks"; // placeholder or real processor
import RNFS from 'react-native-fs';
// Remove: useFrameProcessor, useSharedValue, runOnJS imports

interface CameraViewProps { 
  onLandmarksDetected: (landmarks: any) => void;
}

export async function runOnnxInference(inputData: Tensor): Promise<any> {
  const session = await loadModel();
  
  // const tensor = new Tensor
  // Create tensor with correct shape [1, 30, 1530]
  // const tensor = new Tensor('float32', Float32Array.from(inputData), [1, 30, 1530]);

  const output = await session.run({ input: inputData });
  const firstKey = Object.keys(output)[0];
  return output[firstKey].data;
}

export async function createTestGestureData() {
  // Create dummy gesture data that matches your model's expectations
  const numFrames = 30;
  const featuresPerFrame = 1530;
  const totalFeatures = numFrames * featuresPerFrame;
  
  // Create dummy data - in real use, this would come from your gesture detection
  const dummyGestureData = new Array(totalFeatures).fill(0).map(() => Math.random() * 0.1);
  
  console.log("Created test gesture data:");
  console.log("Total elements:", dummyGestureData.length);
  console.log("Frames:", numFrames);
  console.log("Features per frame:", featuresPerFrame);
  
  return dummyGestureData;
}

/**
 * Preprocess base64 image into landmark tensor for ONNX.
 * For now, uses a mock landmark extractor until MediaPipe is wired in.
 */
// export function preprocessImageBase64(imageBase64: string): Tensor {
//   // 1. Decode + landmark extraction (mock for now)
//   const landmarks = getMockLandmarks();

//   // 2. Normalize landmarks (e.g., scale 0–1)
//   const normalized = landmarks.map((lm) => [
//     lm.x / 640, // assume image width 640
//     lm.y / 480, // assume image height 480
//     lm.z ?? 0,
//   ]);

//   // 3. Flatten
//   const flat = normalized.flat();

//   // 4. Wrap in ONNX tensor
//   // Example shape: [1, 30, 1530] → batch of 1, 30 frames, 1530 features
//   const tensor = new Tensor("float32", Float32Array.from(flat), [
//     1,
//     30,
//     normalized.length * 3,
//   ]);

//   return tensor;
// }

export function preprocessImageBase64(imageBase64: string): Tensor {
  const landmarks = getMockLandmarks(); // e.g. 10 points → 30 values

  // normalize
  const normalized = landmarks.map((lm) => [
    lm.x / 640,
    lm.y / 480,
    lm.z ?? 0,
  ]);

  const flat = normalized.flat(); // length = N * 3

  // Model expectations
  const seqLen = 30;
  const featDim = 1530;
  const totalSize = seqLen * featDim;

  let processed: number[] = [];

  // 1. Repeat landmark vector per frame
  for (let i = 0; i < seqLen; i++) {
    if (flat.length >= featDim) {
      // truncate
      processed.push(...flat.slice(0, featDim));
    } else {
      // pad with zeros
      processed.push(
        ...flat,
        ...new Array(featDim - flat.length).fill(0)
      );
    }
  }

  console.log("Landmarks:", flat.length);
  console.log("Tensor shape:", [1, seqLen, featDim]);
  console.log("Data length:", processed.length);

  // 2. Wrap in tensor
  return new Tensor("float32", Float32Array.from(processed), [
    1,
    seqLen,
    featDim,
  ]);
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

  const cameraRef = useRef<Camera>(null);

  const processTimerFrame = async () => {
    try {
      if (!cameraRef.current) {
        console.log("No Camera Ref !!")
        return;
      }

      setIsProcessing(true);
      console.log("process Timere Farme");
      setIsProcessing(true);

      // 1. Take snapshot
      const photo = await cameraRef.current.takePhoto({
        qualityPrioritization: "speed",
        // skipMetadata: true,
      });

      // 2. Read photo as raw data
      const filePath = `file://${photo.path}`;
      const imageData = await RNFS.readFile(filePath, "base64");

      // 3. Preprocess → convert to Float32Array for your ONNX model
      const tensorInput = preprocessImageBase64(imageData);

      // 4. Run inference
      const landmarks = await runOnnxInference(tensorInput);

      onLandmarksDetected(landmarks);
  //   } catch (error) {
  //     console.error("Processing error:", error);
  //   } finally {
  //     setIsProcessing(false);
    } catch (error) {
      console.error('Processing error:', error);
    } finally {
      setIsProcessing(false);
    }
  };




  // const processTimerFrame = async () => {
  //   try {
  //     setIsProcessing(true);
      
  //     // const inputArray = [[0.1, 0.2, 0.3, 0.4]]; 
  //     const inputArray = await createTestGestureData();

  //     // Your model expects: [batch_size=1, seq_len=30, feat_dim=1530]
  //     const expectedBatchSize = 1;
  //     const expectedSeqLen = 30;
  //     const expectedFeatDim = 1530;
  //     const totalExpectedElements = expectedBatchSize * expectedSeqLen * expectedFeatDim; // 45,900
      
  //     console.log("Model expects shape: [1, 30, 1530]");
  //     console.log("Total expected elements:", totalExpectedElements);
  //     console.log("Your input length:", inputArray.length);
      
  //     let processedInput;
      
  //     if (inputArray.length === totalExpectedElements) {
  //       // Perfect match
  //       processedInput = inputArray;
  //     } else if (inputArray.length < totalExpectedElements) {
  //       // Pad with zeros (most likely scenario)
  //       processedInput = [...inputArray, ...new Array(totalExpectedElements - inputArray.length).fill(0)];
  //       console.log(`Padded input from ${inputArray.length} to ${totalExpectedElements}`);
  //     } else {
  //       // Truncate (unlikely but handle it)
  //       processedInput = inputArray.slice(0, totalExpectedElements);
  //       console.log(`Truncated input from ${inputArray.length} to ${totalExpectedElements}`);
  //     }
      
  //     // Generate mock landmarks (simulate real processing)
  //     // const landmarks = await getMockLandmarks();
  //     const landmarks = await runOnnxInference(processedInput);
  //     onLandmarksDetected(landmarks);
      
  //   } catch (error) {
  //     console.error('Processing error:', error);
  //   } finally {
  //     setIsProcessing(false);
  //   }
  // };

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
          ref={cameraRef}
          photo={true}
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