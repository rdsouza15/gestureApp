/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import 'react-native-worklets-core';
import React, { useRef, useCallback, useState } from 'react';
import type {PropsWithChildren} from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import CameraView from './src/components/CameraView';

import {
  Colors,
  DebugInstructions,
  Header,
  LearnMoreLinks,
  ReloadInstructions,
} from 'react-native/Libraries/NewAppScreen';

type SectionProps = PropsWithChildren<{
  title: string;
}>;

// Types for landmark data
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

interface GestureFrame {
  landmarks: FrameLandmarks;
  timestamp: number;
}


function Section({children, title}: SectionProps): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';
  return (
    <View style={styles.sectionContainer}>
      <Text
        style={[
          styles.sectionTitle,
          {
            color: isDarkMode ? Colors.white : Colors.black,
          },
        ]}>
        {title}
      </Text>
      <Text
        style={[
          styles.sectionDescription,
          {
            color: isDarkMode ? Colors.light : Colors.dark,
          },
        ]}>
        {children}
      </Text>
    </View>
  );
}

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';
  const [isRecording, setIsRecording] = useState(false);
  const [frameCount, setFrameCount] = useState(0);

  const framesBuffer = useRef<GestureFrame[]>([]);

  const backgroundStyle = {
    backgroundColor: isDarkMode ? Colors.darker : Colors.lighter,
  };

  const handleLandmarksDetected = useCallback((landmarks: FrameLandmarks) => {
  //   console.log("HandleLandmarks", landmarks);
  // }, [isRecording]);
    if (!isRecording) return;

    const frame: GestureFrame = {
      landmarks,
      timestamp: Date.now()
    };

    framesBuffer.current.push(frame);
    setFrameCount(framesBuffer.current.length);

    // If we have enough frames, run inference
    if (framesBuffer.current.length >= 30) {
      // runInference();
    }
  }, [isRecording]);

  return (
    <View style={styles.cameraWrapper}>
      <CameraView onLandmarksDetected={handleLandmarksDetected} />
    </View>
  );
  //   <SafeAreaView style={backgroundStyle}>
  //     {/* Camera View */}
  //       <View style={styles.cameraWrapper}>
  //         <CameraView onLandmarksDetected={handleLandmarksDetected} />
  //       </View>
  //     {/* <StatusBar
  //       barStyle={isDarkMode ? 'light-content' : 'dark-content'}
  //       backgroundColor={backgroundStyle.backgroundColor}
  //     /> */}
  //     {/* <ScrollView
  //       contentInsetAdjustmentBehavior="automatic"
  //       style={backgroundStyle}>
  //       <Header />
  //        */}
  //       {/* <View
  //         style={{
  //           backgroundColor: isDarkMode ? Colors.black : Colors.white,
  //         }}>
  //         <Section title="Step One">
  //           Edit <Text style={styles.highlight}>App.tsx</Text> to change this
  //           screen and then come back to see your edits.
  //         </Section>
  //         <Section title="See Your Changes">
  //           <ReloadInstructions />
  //         </Section>
  //         <Section title="Debug">
  //           <DebugInstructions />
  //         </Section>
  //         <Section title="Learn More">
  //           Read the docs to discover what to do next:
  //         </Section>
  //         <LearnMoreLinks />
  //       </View> */}
  //     {/* </ScrollView> */}
  //   </SafeAreaView>
  // );
}

const styles = StyleSheet.create({
  sectionContainer: {
    marginTop: 32,
    paddingHorizontal: 24,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '600',
  },
  sectionDescription: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '400',
  },
  highlight: {
    fontWeight: '700',
  },
  cameraWrapper: {
    flex: 1,
    marginHorizontal: 10,
    borderRadius: 12,
    overflow: 'hidden'
  },
});

export default App;
