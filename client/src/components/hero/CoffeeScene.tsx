import React, { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Float, MeshReflectorMaterial, PresentationControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { CoffeeCup } from './CoffeeCup';
import { CoffeeEnvironment } from './CoffeeEnvironment';
import { CoffeeLighting } from './CoffeeLighting';

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const StaticCoffeeFallback = () => (
  <div className="relative h-full w-full overflow-hidden">
    <img
      src="/images/cat-coffee.jpg"
      alt="Plaza Cafe Signature Ceramic Latte"
      className="h-full w-full object-cover opacity-65"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-coffee via-coffee/45 to-coffee/80" />
  </div>
);

function canCreateWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    return true;
  } catch {
    return false;
  }
}

export const CoffeeScene: React.FC = () => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    setIsMobile(window.innerWidth < 768);
    setWebglOk(canCreateWebGL());

    const onScroll = () => {
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / 700)));
    };
    const onResize = () => setIsMobile(window.innerWidth < 768);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  if (reducedMotion || !webglOk) return <StaticCoffeeFallback />;

  return (
    <div className="relative h-full w-full">
      <SceneErrorBoundary fallback={<StaticCoffeeFallback />}>
        <Canvas
          shadows="soft"
          dpr={isMobile ? [1, 1.25] : [1, 1.5]}
          camera={{ position: [0.32, 1.95, 5.15], fov: 32 }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setWebglOk(false);
            });
          }}
          gl={{
            antialias: true,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
            outputColorSpace: THREE.SRGBColorSpace,
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          }}
        >
          <CoffeeLighting />

          <Suspense fallback={null}>
            <CoffeeEnvironment />

            <PresentationControls
              global
              rotation={[0.04, -0.18, 0]}
              polar={[-0.22, 0.25]}
              azimuth={[-0.5, 0.5]}
              config={{ mass: 2, tension: 180 }}
            >
              <Float speed={0.85} rotationIntensity={0.05} floatIntensity={0.1}>
                <CoffeeCup scrollProgress={scrollProgress} isMobile={isMobile} />
              </Float>
            </PresentationControls>

            <Sparkles
              count={isMobile ? 16 : 30}
              scale={5}
              size={1.3}
              speed={0.18}
              color="#d49b5c"
              opacity={0.32}
            />

            {/* Glossy Polished Espresso-Marble Tabletop with Real Planar Reflection */}
            {!isMobile && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.78, 0]} receiveShadow>
                <circleGeometry args={[5.2, 64]} />
                <MeshReflectorMaterial
                  mirror={0.42}
                  blur={[280, 90]}
                  resolution={256}
                  mixBlur={0.9}
                  mixStrength={0.85}
                  roughness={0.55}
                  depthScale={0.5}
                  color="#1a110c"
                  metalness={0.28}
                />
              </mesh>
            )}

            <ContactShadows
              position={[0, -0.76, 0]}
              opacity={0.6}
              blur={3.0}
              scale={5.5}
              far={3.5}
              color="#080402"
            />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
};

export default CoffeeScene;
