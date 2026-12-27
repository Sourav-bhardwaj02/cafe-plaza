import React from 'react';

/**
 * Commercial product-photography lighting rig:
 * - Soft large key spotlight (upper right three-quarter)
 * - Warm silhouette rim directional light (back left)
 * - Gentle fill light for ceramic shadow detail
 */
export const CoffeeLighting: React.FC = () => {
  return (
    <>
      <ambientLight intensity={0.28} color="#f5e6d3" />

      {/* Main Soft Diffused Key Light */}
      <spotLight
        position={[3.8, 5.8, 4.4]}
        intensity={78}
        angle={0.52}
        penumbra={1}
        decay={2}
        color="#ffe8c9"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={10}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />

      {/* Warm Rim Light separating cup & handle from espresso backdrop */}
      <directionalLight position={[-4.5, 3.2, -3.0]} intensity={2.1} color="#d9a160" />

      {/* Subtle Front-Left Fill */}
      <directionalLight position={[-2.6, 1.4, 3.8]} intensity={0.55} color="#efe4d6" />

      {/* Warm under-table bounce */}
      <pointLight position={[0.4, -1.6, 2.2]} intensity={0.4} color="#bd8755" />
    </>
  );
};
