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
    <Environment resolution={256} frames={1} environmentIntensity={0.62}>
      {/* Overhead large diffused silk softbox */}
      <Lightformer
        form="rect"
        intensity={2.4}
        color="#fff3e2"
        position={[0, 6, 1.5]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[10, 6, 1]}
      />
      {/* Key side warm vertical strip box */}
      <Lightformer
        form="rect"
        intensity={2.8}
        color={glowColor}
        position={[5.5, 2.4, 3.2]}
        scale={[3.2, 7.5, 1]}
        target={[0, 0.3, 0]}
      />
      {/* Rim accent strip highlighting handle & ceramic edge */}
      <Lightformer
        form="rect"
        intensity={2.2}
        color="#d49b5c"
        position={[-6, 2.0, -2.5]}
        scale={[2.6, 6.5, 1]}
        target={[0, 0.4, 0]}
      />
      {/* Subtle cool-neutral fill card to prevent crushed blacks */}
      <Lightformer
        form="rect"
        intensity={0.95}
        color="#dfd6cc"
        position={[-4.5, 1.2, 4.5]}
        scale={[6, 4, 1]}
        target={[0, 0, 0]}
      />
      {/* Ground warm bounce */}
      <Lightformer
        form="ring"
        intensity={0.8}
        color="#8a5a32"
        position={[0, -3.5, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={7}
      />
    </Environment>
  );
};
