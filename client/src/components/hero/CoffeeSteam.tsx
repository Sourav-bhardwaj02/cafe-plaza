import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPhase;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(pos.y * 2.2 - uTime * 0.9 + uPhase) * 0.09 * uv.y;
    float drift = cos(pos.y * 1.4 - uTime * 0.65 + uPhase * 1.7) * 0.05 * uv.y;
    pos.x += sway;
    pos.z += drift;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPhase;
  uniform float uOpacity;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.02;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.28 + uPhase;
    float n = fbm(vec2(uv.x * 2.8, uv.y * 2.6 - t));
    float n2 = fbm(vec2(uv.x * 4.2 + 1.3, uv.y * 3.8 - t * 1.35));
    float wisp = mix(n, n2, 0.45);

    // Soft horizontal & vertical edge fade so it never looks blocky
    float horiz = smoothstep(0.0, 0.42, uv.x) * smoothstep(1.0, 0.58, uv.x);
    float vert = smoothstep(0.0, 0.2, uv.y) * smoothstep(1.0, 0.22, uv.y);

    float alpha = smoothstep(0.32, 0.78, wisp) * horiz * vert * uOpacity;
    gl_FragColor = vec4(vec3(0.98, 0.94, 0.89), alpha);
  }
`;

export const CoffeeSteam: React.FC<{ isMobile?: boolean }> = ({ isMobile = false }) => {
  const matRefs = useRef<THREE.ShaderMaterial[]>([]);

  const planes = useMemo(() => {
    const count = isMobile ? 3 : 5;
    return Array.from({ length: count }).map((_, i) => ({
      phase: i * 1.47,
      rotY: (i / count) * Math.PI,
      x: (i - (count - 1) / 2) * 0.08,
      z: ((i % 2 === 0 ? 1 : -1) * 0.05),
      scaleX: 0.95 + (i % 3) * 0.14,
      scaleY: 1.55 + (i % 2) * 0.25,
      opacity: 0.16 + (i === 1 ? 0.05 : 0),
    }));
  }, [isMobile]);

  const uniformsList = useMemo(
    () =>
      planes.map((p) => ({
        uTime: { value: 0 },
        uPhase: { value: p.phase },
        uOpacity: { value: p.opacity },
      })),
    [planes],
  );

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();
    matRefs.current.forEach((m) => {
      if (m) m.uniforms.uTime.value = elapsed;
    });
  });

  return (
    <group position={[0, 1.52, 0]}>
      {planes.map((p, i) => (
        <mesh key={i} position={[p.x, 0.45, p.z]} rotation={[0, p.rotY, 0]} scale={[p.scaleX, p.scaleY, 1]}>
          <planeGeometry args={[1, 1, 8, 24]} />
          <shaderMaterial
            ref={(el) => {
              if (el) matRefs.current[i] = el;
            }}
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            uniforms={uniformsList[i]}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
};
