import React from 'react';
import Svg, { Rect, Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

interface SatisIconProps {
  size?: number;
}

export const SatisIcon: React.FC<SatisIconProps> = ({ size = 100 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Glass background with rounded corners */}
      <Rect 
        width="100" 
        height="100" 
        rx="22" 
        fill="rgba(255,255,255,0.1)" 
      />
      
      {/* S-shaped curve */}
      <Path 
        d="M40 70 Q 30 70, 30 55 Q 30 40, 45 40 Q 60 40, 60 25 Q 60 10, 45 10" 
        fill="none" 
        stroke="#FFFFFF" 
        strokeWidth="8" 
        strokeLinecap="round"
      />
      
      {/* Rose Quartz accent circle */}
      <Circle 
        cx="65" 
        cy="65" 
        r="10" 
        fill="#F7CAC9" 
      />
    </Svg>
  );
};