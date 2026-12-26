import React, { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

/**
 * CSP-safe procedural commercial photography studio environment.
 * Uses calibrated softbox Lightformers so ceramic & espresso reflections
 * look like a real studio shoot without fetching external .hdr files.
 */
export const CoffeeEnvironment: React.FC = () => {
  const glowColor = useMemo(() => new THREE.Color('#ffdcb0'), []);
  return (
    <Environment resolution={512} frames={1} environmentIntensity={0.82}>
      {/* Overhead diffused silk softbox (HDRI skylight) */}
      <Lightformer
        form="rect"
        intensity={3.0}
        color="#fff3e2"
        position={[0, 6, 1.5]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[12, 7, 1]}
      />
      {/* Key side warm tungsten vertical strip box */}
      <Lightformer
        form="rect"
        intensity={3.6}
        color={glowColor}
        position={[5.5, 2.4, 3.2]}
        scale={[3.4, 8, 1]}
        target={[0, 0.3, 0]}
      />
      {/* Rim accent strip highlighting handle & ceramic lip */}
      <Lightformer
        form="rect"
        intensity={2.8}
        color="#d89e5a"
        position={[-6, 2.2, -2.6]}
        scale={[2.8, 7, 1]}
        target={[0, 0.4, 0]}
      />
      {/* Cool-neutral fill reflector preventing crushed shadows */}
      <Lightformer
        form="rect"
        intensity={1.15}
        color="#e4dbd0"
        position={[-4.5, 1.2, 4.5]}
        scale={[6, 4.5, 1]}
        target={[0, 0, 0]}
      />
      {/* Warm lower table bounce */}
      <Lightformer
        form="ring"
        intensity={1.1}
        color="#9c6838"
        position={[0, -3.5, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={8}
      />
    </Environment>
  );
};
