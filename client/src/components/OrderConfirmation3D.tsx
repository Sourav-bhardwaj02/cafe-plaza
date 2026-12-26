import React, { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  createBriocheTexture,
  createBrushedGoldTexture,
  createCoffeeBeanTextures,
  createCupLabelTexture,
  createFryTexture,
  createKraftPaperTexture,
  createLettuceTexture,
  createPattyTexture,
} from '../lib/proceduralTextures';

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

function createLogoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich kraft espresso-caramel paper base
    ctx.fillStyle = '#c49567';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle paper grain
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = `rgba(39,23,15,${Math.random() * 0.06})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Center espresso emblem
    ctx.strokeStyle = '#27170F';
    ctx.lineWidth = 6;
    ctx.strokeRect(96, 176, 320, 160);

    ctx.fillStyle = '#27170F';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PLAZA', 256, 248);

    ctx.fillStyle = '#4a2915';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText('C A F E', 256, 290);

    ctx.fillStyle = '#27170F';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('Artisanal Coffee & Kitchen', 256, 320);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function BurgerModel() {
  const bunTex = useMemo(() => createBriocheTexture(), []);
  const pattyTex = useMemo(() => createPattyTexture(), []);
  const lettuceTex = useMemo(() => createLettuceTexture(), []);
  const sesameSeeds = useMemo(
    () => [
      [0.14, 0.31, 0.22],
      [-0.18, 0.3, 0.16],
      [0.02, 0.34, 0.08],
      [0.24, 0.27, -0.05],
      [-0.08, 0.33, -0.18],
      [-0.26, 0.26, -0.08],
      [0.12, 0.32, -0.2],
    ],
    [],
  );

  return (
    <group>
      {/* Bottom bun */}
      <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.39, 0.14, 40]} />
        <meshPhysicalMaterial map={bunTex} roughness={0.52} clearcoat={0.25} />
      </mesh>
      {/* Grilled seared patty with char marks */}
      <mesh position={[0, -0.08, 0]} castShadow>
        <cylinderGeometry args={[0.44, 0.44, 0.14, 40]} />
        <meshStandardMaterial map={pattyTex} bumpMap={pattyTex} bumpScale={0.04} roughness={0.72} />
      </mesh>
      {/* Glossy melted cheddar slice */}
      <mesh position={[0, 0.01, 0]} rotation={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.72, 0.04, 0.72]} />
        <meshPhysicalMaterial color="#f5b31a" roughness={0.24} clearcoat={0.7} clearcoatRoughness={0.18} />
      </mesh>
      {/* Crisp veined lettuce */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.47, 0.45, 0.05, 18]} />
        <meshPhysicalMaterial map={lettuceTex} bumpMap={lettuceTex} bumpScale={0.03} roughness={0.48} clearcoat={0.35} />
      </mesh>
      {/* Juicy tomato slice */}
      <mesh position={[0, 0.11, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.045, 32]} />
        <meshPhysicalMaterial color="#c42b23" roughness={0.22} clearcoat={0.85} clearcoatRoughness={0.12} />
      </mesh>
      {/* Glazed Brioche crown bun */}
      <mesh position={[0, 0.13, 0]} scale={[1, 0.58, 1]} castShadow>
        <sphereGeometry args={[0.43, 40, 28, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial map={bunTex} roughness={0.34} clearcoat={0.55} clearcoatRoughness={0.22} />
      </mesh>
      {/* Sesame seeds */}
      {sesameSeeds.map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} scale={[0.032, 0.014, 0.018]}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshStandardMaterial color="#faeacc" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function FriesModel() {
  const fryTex = useMemo(() => createFryTexture(), []);
  const fries = useMemo(
    () => [
      { x: -0.17, z: 0.04, h: 0.62, rz: 0.14 },
      { x: -0.09, z: -0.04, h: 0.72, rz: 0.06 },
      { x: -0.02, z: 0.05, h: 0.76, rz: -0.02 },
      { x: 0.06, z: -0.03, h: 0.68, rz: -0.08 },
      { x: 0.14, z: 0.04, h: 0.6, rz: -0.15 },
      { x: -0.12, z: -0.06, h: 0.58, rz: 0.11 },
      { x: 0.11, z: -0.05, h: 0.64, rz: -0.12 },
    ],
    [],
  );

  return (
    <group>
      {/* Branded espresso fries carton */}
      <mesh position={[0, -0.16, 0]} castShadow>
        <boxGeometry args={[0.52, 0.56, 0.24]} />
        <meshPhysicalMaterial color="#24140c" roughness={0.35} clearcoat={0.4} />
      </mesh>
      {/* Gold foil trim band */}
      <mesh position={[0, -0.12, 0.125]}>
        <planeGeometry args={[0.42, 0.08]} />
        <meshStandardMaterial color="#d8a25f" roughness={0.2} metalness={0.92} />
      </mesh>
      {/* Salted crisp golden fries */}
      {fries.map((f, i) => (
        <mesh key={i} position={[f.x, 0.22, f.z]} rotation={[0, 0, f.rz]} castShadow>
          <boxGeometry args={[0.068, f.h, 0.068]} />
          <meshStandardMaterial map={fryTex} roughness={0.48} />
        </mesh>
      ))}
    </group>
  );
}

function CoffeeCupModel() {
  const cupTex = useMemo(() => createCupLabelTexture(), []);
  return (
    <group>
      {/* Tapered glazed cup with PLAZA CAFE emblem */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.31, 0.22, 0.88, 48]} />
        <meshPhysicalMaterial map={cupTex} roughness={0.26} clearcoat={0.75} clearcoatRoughness={0.14} />
      </mesh>
      {/* Gold band */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.16, 0]}>
        <torusGeometry args={[0.287, 0.012, 16, 56]} />
        <meshStandardMaterial color="#d8a25f" metalness={0.94} roughness={0.18} />
      </mesh>
      {/* Matte molded lid */}
      <mesh position={[0, 0.47, 0]} castShadow>
        <cylinderGeometry args={[0.33, 0.32, 0.08, 48]} />
        <meshPhysicalMaterial color="#1a110c" roughness={0.28} clearcoat={0.5} />
      </mesh>
      <mesh position={[0, 0.53, 0]}>
        <cylinderGeometry args={[0.28, 0.3, 0.05, 48]} />
        <meshPhysicalMaterial color="#1a110c" roughness={0.28} clearcoat={0.5} />
      </mesh>
    </group>
  );
}

function ConfirmationStage({ onComplete }: { onComplete?: () => void }) {
  const bagRef = useRef<THREE.Group>(null);
  const frontFlapRef = useRef<THREE.Group>(null);
  const backFlapRef = useRef<THREE.Group>(null);
  const burgerRef = useRef<THREE.Group>(null);
  const friesRef = useRef<THREE.Group>(null);
  const cupRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const checkRef = useRef<THREE.Group>(null);
  const confettiRef = useRef<THREE.Group>(null);
  const settledRef = useRef(false);

  const logoTex = useMemo(() => createLogoTexture(), []);
  const beanTex = useMemo(() => createCoffeeBeanTextures(), []);
  const kraftTex = useMemo(() => createKraftPaperTexture(), []);
  const goldTex = useMemo(() => createBrushedGoldTexture(), []);

  const beans = useMemo(
    () =>
      Array.from({ length: 10 }).map((_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        const r = 1.65 + (i % 3) * 0.25;
        return {
          pos: [Math.cos(angle) * r, (i % 2 === 0 ? 0.6 : -0.1) + Math.sin(i) * 0.25, Math.sin(angle) * r * 0.65] as [
            number,
            number,
            number,
          ],
          rot: [i * 0.7, i * 1.1, i * 0.4] as [number, number, number],
          scale: 0.1 + (i % 3) * 0.025,
        };
      }),
    [],
  );

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 34 }).map((_, i) => ({
        angle: (i / 34) * Math.PI * 2,
        radius: 1.5 + Math.random() * 1.8,
        y: 0.8 + Math.random() * 1.9,
        color: ['#BD8755', '#F5EBDD', '#eab308', '#34d399'][i % 4],
      })),
    [],
  );

  useEffect(() => {
    const tl = gsap.timeline({
      onComplete: () => {
        settledRef.current = true;
        onComplete?.();
      },
    });

    // Initial states
    if (bagRef.current) {
      bagRef.current.position.set(0, -3.8, 0);
      bagRef.current.scale.set(0.85, 0.85, 0.85);
    }
    if (burgerRef.current) {
      burgerRef.current.position.set(0, -0.35, 0);
      burgerRef.current.scale.set(0.01, 0.01, 0.01);
    }
    if (friesRef.current) {
      friesRef.current.position.set(0, -0.35, 0);
      friesRef.current.scale.set(0.01, 0.01, 0.01);
    }
    if (cupRef.current) {
      cupRef.current.position.set(0, -0.35, 0);
      cupRef.current.scale.set(0.01, 0.01, 0.01);
    }
    if (ringRef.current) ringRef.current.scale.set(0.01, 0.01, 0.01);
    if (checkRef.current) checkRef.current.scale.set(0.01, 0.01, 0.01);
    if (confettiRef.current) confettiRef.current.scale.set(0.01, 0.01, 0.01);

    // 1. Bag enters with subtle bounce (0 - 1.1s)
    if (bagRef.current) {
      tl.to(bagRef.current.position, { y: -0.95, duration: 1.05, ease: 'back.out(1.45)' }, 0);
      tl.to(bagRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'power3.out' }, 0);
    }

    // 2. Bag flaps realistically open (1.05 - 1.75s)
    if (frontFlapRef.current) {
      tl.to(frontFlapRef.current.rotation, { x: 2.05, duration: 0.65, ease: 'power2.out' }, 1.05);
    }
    if (backFlapRef.current) {
      tl.to(backFlapRef.current.rotation, { x: -2.05, duration: 0.65, ease: 'power2.out' }, 1.05);
    }

    // 3. Burger, Fries & Coffee Cup pop out in floating hero arrangement (1.65 - 2.9s)
    if (burgerRef.current) {
      tl.to(burgerRef.current.position, { x: 0, y: 0.35, z: 0.25, duration: 0.95, ease: 'back.out(1.7)' }, 1.65);
      tl.to(burgerRef.current.scale, { x: 1.05, y: 1.05, z: 1.05, duration: 0.7, ease: 'power3.out' }, 1.65);
    }
    if (friesRef.current) {
      tl.to(friesRef.current.position, { x: -1.12, y: 0.22, z: -0.1, duration: 0.95, ease: 'back.out(1.65)' }, 1.85);
      tl.to(friesRef.current.scale, { x: 0.95, y: 0.95, z: 0.95, duration: 0.7, ease: 'power3.out' }, 1.85);
      tl.to(friesRef.current.rotation, { z: 0.14, y: 0.28, duration: 0.9 }, 1.85);
    }
    if (cupRef.current) {
      tl.to(cupRef.current.position, { x: 1.15, y: 0.24, z: -0.08, duration: 0.95, ease: 'back.out(1.65)' }, 2.0);
      tl.to(cupRef.current.scale, { x: 0.98, y: 0.98, z: 0.98, duration: 0.7, ease: 'power3.out' }, 2.0);
      tl.to(cupRef.current.rotation, { z: -0.1, y: -0.32, duration: 0.9 }, 2.0);
    }

    // 4. Lower bag slightly so composition breathes
    if (bagRef.current) {
      tl.to(bagRef.current.position, { y: -1.45, duration: 1.0, ease: 'power2.inOut' }, 2.2);
      tl.to(bagRef.current.scale, { x: 0.88, y: 0.88, z: 0.88, duration: 1.0 }, 2.2);
    }

    // 5. Golden circular ring forms around composition (2.9 - 4.0s)
    if (ringRef.current) {
      tl.to(ringRef.current.scale, { x: 1, y: 1, z: 1, duration: 1.05, ease: 'elastic.out(1, 0.65)' }, 2.9);
      tl.to(ringRef.current.rotation, { z: Math.PI * 0.5, duration: 1.6, ease: 'power2.out' }, 2.9);
    }

    // 6. Glowing animated checkmark appears above the food (3.7 - 4.6s)
    if (checkRef.current) {
      tl.to(checkRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.85, ease: 'back.out(2)' }, 3.7);
      tl.to(checkRef.current.rotation, { y: 0, duration: 0.8, ease: 'power3.out' }, 3.7);
    }

    // 7. Gentle confetti burst (4.0 - 5.4s)
    if (confettiRef.current) {
      tl.to(confettiRef.current.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'power2.out' }, 4.0);
      tl.to(confettiRef.current.position, { y: -0.35, duration: 1.4, ease: 'power1.inOut' }, 4.2);
    }

    return () => {
      tl.kill();
    };
  }, [onComplete]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    // Subtle living turntable camera breathing
    state.camera.position.x = Math.sin(t * 0.35) * 0.28;
    state.camera.position.y = 0.55 + Math.sin(t * 0.42) * 0.08;
    state.camera.lookAt(0, 0.1, 0);

    if (orbitRef.current) {
      orbitRef.current.rotation.y = t * 0.48;
      orbitRef.current.rotation.x = Math.sin(t * 0.35) * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.2;
      const mat = ringRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.28 + Math.sin(t * 2.1) * 0.12;
    }
    if (confettiRef.current) {
      confettiRef.current.rotation.y = -t * 0.18;
    }
    if (settledRef.current) {
      if (burgerRef.current) {
        burgerRef.current.position.y = 0.35 + Math.sin(t * 1.4) * 0.07;
        burgerRef.current.rotation.y = Math.sin(t * 0.7) * 0.18;
      }
      if (friesRef.current) {
        friesRef.current.position.y = 0.22 + Math.sin(t * 1.3 + 1.2) * 0.07;
        friesRef.current.rotation.y = 0.28 + Math.sin(t * 0.6 + 1) * 0.12;
      }
      if (cupRef.current) {
        cupRef.current.position.y = 0.24 + Math.sin(t * 1.5 + 2.4) * 0.07;
        cupRef.current.rotation.y = -0.32 + Math.sin(t * 0.65 + 2) * 0.15;
      }
      if (checkRef.current) {
        checkRef.current.position.y = 1.58 + Math.sin(t * 1.8) * 0.055;
        checkRef.current.rotation.y = Math.sin(t * 0.9) * 0.22;
      }
    }
  });

  return (
    <group position={[0, -0.15, 0]}>
      {/* Takeaway Kraft Bag w/ Realistic Twisted Rope Handles */}
      <group ref={bagRef}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.55, 1.35, 0.92]} />
          <meshPhysicalMaterial
            map={kraftTex}
            bumpMap={kraftTex}
            bumpScale={0.03}
            roughness={0.8}
            clearcoat={0.06}
          />
        </mesh>
        {/* Subtle side gusset creases */}
        <mesh position={[-0.78, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.04, 1.32]} />
          <meshStandardMaterial color="#8f6338" roughness={0.9} />
        </mesh>
        <mesh position={[0.78, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.04, 1.32]} />
          <meshStandardMaterial color="#8f6338" roughness={0.9} />
        </mesh>
        {/* Twisted paper handle loops */}
        <mesh position={[0, 0.72, 0.24]} rotation={[0.1, 0, 0]} castShadow>
          <torusGeometry args={[0.26, 0.024, 14, 40, Math.PI]} />
          <meshStandardMaterial color="#7d532c" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.72, -0.24]} rotation={[-0.1, 0, 0]} castShadow>
          <torusGeometry args={[0.26, 0.024, 14, 40, Math.PI]} />
          <meshStandardMaterial color="#7d532c" roughness={0.88} />
        </mesh>
        {/* Front logo face */}
        <mesh position={[0, 0, 0.465]}>
          <planeGeometry args={[1.48, 1.28]} />
          <meshPhysicalMaterial map={logoTex} roughness={0.76} clearcoat={0.1} />
        </mesh>
        {/* Bag Flap Front */}
        <group ref={frontFlapRef} position={[0, 0.675, 0.46]}>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[1.54, 0.4, 0.035]} />
            <meshStandardMaterial color="#a97a4d" roughness={0.8} />
          </mesh>
        </group>
        {/* Bag Flap Back */}
        <group ref={backFlapRef} position={[0, 0.675, -0.46]}>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[1.54, 0.4, 0.035]} />
            <meshStandardMaterial color="#a97a4d" roughness={0.8} />
          </mesh>
        </group>
      </group>

      {/* Hero Food Products popping out */}
      <group ref={burgerRef}>
        <BurgerModel />
      </group>
      <group ref={friesRef}>
        <FriesModel />
      </group>
      <group ref={cupRef}>
        <CoffeeCupModel />
      </group>

      {/* Rotating coffee beans & ingredients */}
      <group ref={orbitRef}>
        {beans.map((b, i) => (
          <mesh key={i} position={b.pos} rotation={b.rot} scale={[b.scale * 1.25, b.scale * 0.82, b.scale * 0.94]} castShadow>
            <sphereGeometry args={[1, 24, 24]} />
            <meshPhysicalMaterial
              map={beanTex.map}
              bumpMap={beanTex.bumpMap}
              bumpScale={0.07}
              roughness={0.35}
              clearcoat={0.4}
            />
          </mesh>
        ))}
      </group>

      {/* Brushed Golden Circular Ring */}
      <mesh ref={ringRef} position={[0, 0.35, -0.25]}>
        <torusGeometry args={[1.95, 0.045, 24, 96]} />
        <meshStandardMaterial
          map={goldTex}
          metalness={0.94}
          roughness={0.18}
          emissive="#7d5324"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Glowing 3D Checkmark */}
      <group ref={checkRef} position={[0, 1.58, 0.2]} rotation={[0, Math.PI, 0]}>
        <mesh>
          <torusGeometry args={[0.42, 0.04, 20, 48]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={0.8} metalness={0.4} roughness={0.2} />
        </mesh>
        <mesh position={[-0.1, -0.05, 0]} rotation={[0, 0, -0.78]}>
          <capsuleGeometry args={[0.042, 0.18, 8, 16]} />
          <meshStandardMaterial color="#fff9f0" emissive="#34d399" emissiveIntensity={0.65} />
        </mesh>
        <mesh position={[0.09, 0.02, 0]} rotation={[0, 0, 0.72]}>
          <capsuleGeometry args={[0.042, 0.34, 8, 16]} />
          <meshStandardMaterial color="#fff9f0" emissive="#34d399" emissiveIntensity={0.65} />
        </mesh>
      </group>

      {/* Gentle 3D Confetti Particles */}
      <group ref={confettiRef}>
        {confettiPieces.map((c, i) => (
          <mesh
            key={i}
            position={[Math.cos(c.angle) * c.radius, c.y, Math.sin(c.angle) * c.radius * 0.6]}
            rotation={[i * 0.5, i * 0.9, i * 0.3]}
          >
            <boxGeometry args={[0.07, 0.11, 0.015]} />
            <meshStandardMaterial color={c.color} metalness={0.5} roughness={0.35} />
          </mesh>
        ))}
      </group>

      <Sparkles count={40} scale={5.5} size={1.6} speed={0.22} color="#e0aa68" opacity={0.45} />
    </group>
  );
}

export const OrderConfirmation3D: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setReducedMotion(true);
      onComplete?.();
      return;
    }
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) {
        setWebglOk(false);
        onComplete?.();
      } else {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      setWebglOk(false);
      onComplete?.();
    }
  }, [onComplete]);

  const fallback = (
    <div className="flex h-full w-full items-center justify-center">
      <img
        src="/images/signature-spread.jpg"
        alt="Order confirmed"
        className="h-64 w-64 rounded-full border-2 border-caramel object-cover shadow-2xl"
      />
    </div>
  );

  if (reducedMotion || !webglOk) return fallback;

  return (
    <div className="h-[340px] w-full sm:h-[400px]">
      <SceneErrorBoundary fallback={fallback}>
        <Canvas
          shadows="soft"
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.55, 6.2], fov: 38 }}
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
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          }}
        >
          <ambientLight intensity={0.34} color="#ffe9cc" />
          <spotLight
            position={[3.8, 6.2, 4.8]}
            intensity={95}
            angle={0.48}
            penumbra={1}
            decay={2}
            color="#ffe3bd"
            castShadow
            shadow-mapSize={[512, 512]}
          />
          <directionalLight position={[-4.5, 2.8, -2.5]} intensity={2.2} color="#d8a25f" />
          <directionalLight position={[2.2, 1.2, 3.8]} intensity={0.65} color="#f5ebdd" />
          <ConfirmationStage onComplete={onComplete} />
          {/* Glossy Planar Reflection Studio Floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.18, 0]} receiveShadow>
            <circleGeometry args={[6, 64]} />
            <MeshReflectorMaterial
              mirror={0.38}
              blur={[240, 80]}
              resolution={256}
              mixBlur={0.9}
              mixStrength={0.8}
              roughness={0.52}
              color="#170f0a"
              metalness={0.3}
            />
          </mesh>
          <ContactShadows position={[0, -2.15, 0]} opacity={0.62} scale={7.5} blur={3.1} far={4} color="#090503" />
          <Environment resolution={512} frames={1} environmentIntensity={0.85}>
            <Lightformer form="rect" intensity={3.0} color="#fff2de" position={[0, 5.5, 2.5]} scale={[11, 5, 1]} target={[0, 0, 0]} />
            <Lightformer form="circle" intensity={2.6} color="#d8a25f" position={[-5, 2.4, 2]} scale={4.6} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.0} color="#F5EBDD" position={[5, 3, -2]} scale={[6, 6, 1]} target={[0, 0, 0]} />
            <Lightformer form="ring" intensity={1.1} color="#9c6838" position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={8} />
          </Environment>
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
};
