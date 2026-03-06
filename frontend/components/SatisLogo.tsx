import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import Svg, { Text, Path, Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface SatisLogoProps {
  width?: number;
  height?: number;
}

export const SatisLogo: React.FC<SatisLogoProps> = ({ width = 200, height = 60 }) => {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Breathing animation for the Rose Quartz circle
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Svg width={width} height={height} viewBox="0 0 200 60">
      {/* SATIS Text */}
      <Text
        x="10"
        y="45"
        fontFamily="System"
        fontWeight="500"
        fontSize="42"
        fill="#FFFFFF"
        letterSpacing="2"
      >
        SATIS
      </Text>
      
      {/* S-shaped curve icon */}
      <Path 
        d="M145 45 Q 135 45, 135 35 Q 135 25, 145 25 Q 155 25, 155 15 Q 155 5, 145 5" 
        fill="none" 
        stroke="#FFFFFF" 
        strokeWidth="5" 
        strokeLinecap="round"
      />
      
      {/* Animated Rose Quartz circle */}
      <AnimatedCircle 
        cx="165" 
        cy="35" 
        r="7" 
        fill="#F7CAC9"
        opacity={opacity}
      />
    </Svg>
  );
};