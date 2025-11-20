import resolveAssetSource from 'react-native/Libraries/Image/resolveAssetSource';
import * as ort from 'onnxruntime-react-native';
import { Platform } from 'react-native';
// import RNFS from 'react-native-fs';
// let RNFS;

let session = null;

const modelPath = Platform.select({
  ios: 'gesture_model.onnx', // path inside the main bundle
});
try {
  const ort = require('onnxruntime-react-native');
  console.log('ONNX Runtime imported:', ort);
  console.log('Available methods:', Object.keys(ort));
} catch (e) {
  console.error('Failed to import ONNX Runtime:', e);
}

export async function loadModel() {
  if (session) return session;

  try {
    const modelAsset = resolveAssetSource(require('../assets/gesture_model.onnx'));
    console.log("modelAsset: ", modelAsset);
    const modelUri = Platform.OS === 'ios' ? modelAsset.uri : `file://${modelAsset.uri}`;

    console.log("Loading ONNX model from:", modelUri);
    
    // Test if we can fetch the file
    const response = await fetch(modelUri);
    console.log("Fetch response status:", response.status);
    console.log("Fetch response ok:", response.ok);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch model file: ${response.status}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    console.log("Model file size:", arrayBuffer.byteLength, "bytes");
    
    if (arrayBuffer.byteLength === 0) {
      throw new Error("Model file is empty");
    }
    
    // Try to create session from the array buffer
    console.log("Creating inference session...");
    const uint8Array = new Uint8Array(arrayBuffer);
    session = await ort.InferenceSession.create(uint8Array);
    
    console.log("ONNX model loaded successfully!");
    console.log("Input names:", session.inputNames);
    console.log("Output names:", session.outputNames);
    console.log("ONNX model loaded!");

    return session;

  } catch (e) {
    console.error("Failed to load ONNX model:", e.message);
    console.error("Failed to load ONNX model:", e.stack);
    throw e;
  }
}

export async function loadLabels() {
  const labelsAsset = resolveAssetSource(require('../assets/labels.json'));
  const labelsUri = Platform.OS === 'ios' ? labelsAsset.uri : 'file://' + labelsAsset.uri;

  try {
    const response = await fetch(labelsUri);
    const labels = await response.json();
    return labels;
  } catch (e) {
    console.error("Failed to load labels:", e);
    return [];
  }
}

export async function debugModelInputs() {
  if (!session) await loadModel();

  try {
    console.log("=== MODEL DEBUG INFO ===");
    console.log("Input names:", session.inputNames);
    console.log("Output names:", session.outputNames);
    
    // Try to get more detailed info if available
    if (session.inputMetadata) {
      console.log("Input metadata:", session.inputMetadata);
    }
    if (session.outputMetadata) {
      console.log("Output metadata:", session.outputMetadata);
    }
    
    // Try different common shapes for gesture recognition
    const testShapes = [
      [1, 4],           // Your current shape
      [4],              // Without batch dimension
      [1, 1, 4],        // With sequence dimension
      [1, 2, 2],        // 2x2 matrix
      [1, 4, 1],        // Column vector
    ];
    
    for (const shape of testShapes) {
      try {
        console.log(`Testing shape: [${shape.join(', ')}]`);
        const testData = new Array(shape.reduce((a, b) => a * b, 1)).fill(0.5);
        const testTensor = new ort.Tensor('float32', Float32Array.from(testData), shape);
        
        const feeds = { input: testTensor };
        const results = await session.run(feeds);
        
        console.log(`✅ SUCCESS with shape [${shape.join(', ')}]`);
        console.log("Output shape:", results.output.dims);
        console.log("Output data:", Array.from(results.output.data));
        return shape;
      } catch (e) {
        console.log(`❌ Failed with shape [${shape.join(', ')}]:`, e.message);
      }
    }
    
    console.log("No compatible shape found");
    return null;
  } catch (e) {
    console.error("Debug failed:", e);
    return null;
  }
}

export async function runModel(inputArray) {
  if (!session) await loadModel();

  try {
    // First, let's find the working shape
    console.log("Finding compatible input shape...");
    // const workingShape = await debugModelInputs();
    
    // if (!workingShape) {
    //   throw new Error("Could not find compatible input shape");
    // }

    const expectedBatchSize = 1;
    const expectedSeqLen = 30;
    const expectedFeatDim = 1530;
    const totalExpectedElements = expectedBatchSize * expectedSeqLen * expectedFeatDim; // 45,900

    console.log("Model expects shape: [1, 30, 1530]");
    console.log("Total expected elements:", totalExpectedElements);
    console.log("Your input length:", inputArray.length);
    
    let processedInput;
    
    if (inputArray.length === totalExpectedElements) {
      // Perfect match
      processedInput = inputArray;
    } else if (inputArray.length < totalExpectedElements) {
      // Pad with zeros (most likely scenario)
      processedInput = [...inputArray, ...new Array(totalExpectedElements - inputArray.length).fill(0)];
      console.log(`Padded input from ${inputArray.length} to ${totalExpectedElements}`);
    } else {
      // Truncate (unlikely but handle it)
      processedInput = inputArray.slice(0, totalExpectedElements);
      console.log(`Truncated input from ${inputArray.length} to ${totalExpectedElements}`);
    }
    
    // Create tensor with correct shape [1, 30, 1530]
    const inputTensor = new ort.Tensor('float32', Float32Array.from(processedInput), [1, 30, 1530]);
    console.log("Created tensor shape:", inputTensor.dims);
    
    const feeds = { input: inputTensor };
    const results = await session.run(feeds);
    
    console.log("✅ Inference successful!");
    console.log("Output shape:", results.output.dims);
    console.log("Output data:", Array.from(results.output.data));

    return results.output.data;

  } catch (e) {
    console.error('Error running ONNX model:', e);
    return null;
  }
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

// Test with proper data
export async function testModel() {
  try {
    const testData = await createTestGestureData();
    const result = await runModel(testData);
    console.log("Model test result:", result);
    return result;
  } catch (e) {
    console.error("Model test failed:", e);
  }
}

export async function predictGesture(inputArray) {
  try {
    // Load labels if not already loaded
    await loadLabels();
    
    // Run inference
    const output = await runModel(inputArray);
    
    if (!output || output.length === 0) {
      return { gesture: 'Unknown', confidence: 0, rawOutput: [] };
    }
    
    // Convert to regular array and find max
    const outputArray = Array.from(output);
    const maxIndex = outputArray.indexOf(Math.max(...outputArray));
    const confidence = outputArray[maxIndex];
    
    // Get gesture name from labels
    const gestureName = labels[maxIndex] || `Class ${maxIndex}`;
    
    return {
      gesture: gestureName,
      confidence: confidence,
      classIndex: maxIndex,
      rawOutput: outputArray
    };
    
  } catch (e) {
    console.error('Error in gesture prediction:', e);
    return { gesture: 'Error', confidence: 0, rawOutput: [] };
  }
}

export async function extractLandmarks(
  session: ort.InferenceSession,
  landmarkSequence: Float32Array
) {
  const expectedBatchSize = 1;
  const expectedSeqLen = 30;
  const expectedFeatDim = 1530;
  const totalExpectedElements = expectedBatchSize * expectedSeqLen * expectedFeatDim;

  if (landmarkSequence.length !== totalExpectedElements) {
    throw new Error(
      `Landmark sequence length mismatch: expected ${totalExpectedElements}, got ${landmarkSequence.length}`
    );
  }

  // Create tensor with shape [1, 30, 1530]
  const inputTensor = new ort.Tensor(
    "float32",
    landmarkSequence,
    [expectedBatchSize, expectedSeqLen, expectedFeatDim]
  );

  const feeds: Record<string, ort.Tensor> = {};
  feeds[session.inputNames[0]] = inputTensor;

  const results = await session.run(feeds);
  const output = results[session.outputNames[0]];

  console.log("Gesture model output shape:", output.dims);

  return output.data as Float32Array;
}