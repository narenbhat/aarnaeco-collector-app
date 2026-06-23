import React, { useEffect, useRef } from 'react';
import { View, Image, Animated, Easing, StyleSheet, Text } from 'react-native';

interface LogoSpinnerProps {
  size?: number;
  fullScreen?: boolean;
}

export default function LogoSpinner({ size = 56, fullScreen = false }: LogoSpinnerProps) {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.95)).current;
  const textOpacityAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    // Infinite rotation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2500,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
      })
    ).start();

    // Infinite pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.96,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Shimmering text opacity
    Animated.loop(
      Animated.sequence([
        Animated.timing(textOpacityAnim, {
          toValue: 1.0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacityAnim, {
          toValue: 0.5,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [rotateAnim, pulseAnim, textOpacityAnim]);

  const spinClockwise = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const spinCounterClockwise = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  const content = (
    <View style={styles.spinnerWrapper}>
      <View style={[styles.container, { width: size * 1.8, height: size * 1.8 }]}>
        {/* Outer Ring: Slow clockwise rotating dashed border */}
        <Animated.View
          style={[
            styles.spinnerRingOuter,
            {
              width: size * 1.5,
              height: size * 1.5,
              transform: [{ rotate: spinClockwise }],
            },
          ]}
        />
        {/* Inner Ring: Counter-clockwise rotating segment */}
        <Animated.View
          style={[
            styles.spinnerRingInner,
            {
              width: size * 1.25,
              height: size * 1.25,
              transform: [{ rotate: spinCounterClockwise }],
            },
          ]}
        />
        {/* Centered pulsing brand card */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              width: size,
              height: size,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <Image
            source={require('@/assets/images/expo-logo.png')}
            style={{ width: size * 0.72, height: size * 0.72, resizeMode: 'contain' }}
          />
        </Animated.View>
      </View>

      {/* Branded loading text details for full screen state */}
      {fullScreen && (
        <View style={styles.textContainer}>
          <Text style={styles.brandTitle}>ECOLOOP LOGISTICS</Text>
          <Animated.Text style={[styles.brandSubtitle, { opacity: textOpacityAnim }]}>
            Syncing route schedule...
          </Animated.Text>
        </View>
      )}
    </View>
  );

  if (fullScreen) {
    return (
      <View style={styles.fullScreenOverlay}>
        {/* Subtle background glow */}
        <View style={styles.glowSpotlight} />
        {content}
      </View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  fullScreenOverlay: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#090d16',
    position: 'relative',
  },
  glowSpotlight: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#10b981',
    opacity: 0.05,
  },
  spinnerWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  spinnerRingOuter: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(16, 185, 129, 0.15)',
    borderTopColor: '#10b981',
    borderRightColor: '#06b6d4',
  },
  spinnerRingInner: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: 'transparent',
    borderBottomColor: 'rgba(16, 185, 129, 0.6)',
    borderLeftColor: 'rgba(6, 118, 212, 0.6)',
  },
  logoContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#050b14',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
  },
  textContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  brandTitle: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 3,
  },
  brandSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '300',
    marginTop: 6,
  },
});
