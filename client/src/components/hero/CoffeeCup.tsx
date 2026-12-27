import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createCoffeeBeanTextures, createCupLabelTexture } from '../../lib/proceduralTextures';
import { CoffeeSteam } from './CoffeeSteam';

/** Ultra-realistic dark espresso coffee with golden tiger-stripe crema & micro-bubbles */
function createRealEspressoTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  // Deep dark roasted espresso base with rich golden-amber crema rim
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 256);
  grad.addColorStop(0.0, '#1e0d05');
  grad.addColorStop(0.42, '#2d1408');
  grad.addColorStop(0.72, '#4a230e');
  grad.addColorStop(0.88, '#874c21');
  grad.addColorStop(0.96, '#b57239');
  grad.addColorStop(1.0, '#3a1a0a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic espresso tiger-stripe marbling
  for (let i = 0; i < 65; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 30 + Math.random() * 195;
    const w = 18 + Math.random() * 44;
    const h = 4 + Math.random() * 10;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.rotate(a + Math.PI / 2 + (Math.random() - 0.5) * 0.6);
    ctx.fillStyle = `rgba(176, 112, 56, ${0.06 + Math.random() * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fine glossy crema micro-bubbles around the edge
  for (let i = 0; i < 550; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 135 + Math.pow(Math.random(), 0.7) * 116;
    const rad = 0.7 + Math.random() * 2.1;
    ctx.fillStyle = `rgba(228, 178, 122, ${0.14 + Math.random() * 0.28})`;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft glossy highlight swirl off-center
  const sheen = ctx.createRadialGradient(cx - 58, cy - 48, 4, cx - 58, cy - 48, 95);
  sheen.addColorStop(0, 'rgba(255, 224, 185, 0.16)');
  sheen.addColorStop(1, 'rgba(255, 224, 185, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Subtle kiln-fired ceramic glaze roughness/bump variation */
function createCeramicImperfectionMap(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 512, 512);

  // Micro wheel-throwing rings
  for (let y = 0; y < 512; y += 3) {
    const shade = 48 + Math.sin(y * 0.25) * 6 + Math.random() * 8;
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 512, 2);
  }
  // Subtle organic glaze dimples
  for (let i = 0; i < 650; i++) {
    const v = Math.round(35 + Math.random() * 55);
    ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const CoffeeCup: React.FC<{
  scrollProgress?: number;
  isMobile?: boolean;
}> = ({ scrollProgress = 0, isMobile = false }) => {
  const rootRef = useRef<THREE.Group>(null);

  const espressoTex = useMemo(() => createRealEspressoTexture(), []);
  const labelTex = useMemo(() => createCupLabelTexture(), []);
  const glazeMap = useMemo(() => createCeramicImperfectionMap(), []);
  const beanTex = useMemo(() => createCoffeeBeanTextures(), []);

  // Brushed satin-brass espresso spoon resting naturally on saucer
  const spoonHandleGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.06, 0.92),
      new THREE.Vector3(-0.35, 0.03, 1.15),
      new THREE.Vector3(0.28, 0.03, 1.18),
      new THREE.Vector3(0.68, 0.055, 1.05),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.022, 12, false);
  }, []);

  // Physically accurate specialty latte cup silhouette with recessed foot ring,
  // gently curving stoneware walls, rounded beveled rim & thick inner wall.
  const cupGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.03),
      new THREE.Vector2(0.46, 0.03),
      new THREE.Vector2(0.49, 0.0),   // Foot ring contact edge
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.6, 0.06),
      new THREE.Vector2(0.68, 0.16),
      new THREE.Vector2(0.84, 0.44),
      new THREE.Vector2(0.95, 0.78),
      new THREE.Vector2(0.99, 1.05),
      new THREE.Vector2(1.0, 1.15),   // Outer upper rim
      new THREE.Vector2(0.985, 1.2),  // Bevel lip
      new THREE.Vector2(0.945, 1.215),// Rim crown
      new THREE.Vector2(0.91, 1.195), // Inner bevel
      new THREE.Vector2(0.895, 1.13), // Inner wall start
      new THREE.Vector2(0.84, 0.76),
      new THREE.Vector2(0.71, 0.36),
      new THREE.Vector2(0.46, 0.14),
      new THREE.Vector2(0.0, 0.12),
    ];
    return new THREE.LatheGeometry(pts, 96);
  }, []);

  // Smooth ergonomic C-ear handle anchored cleanly inside the ceramic wall
  const handleGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.88, 0.99, 0),
      new THREE.Vector3(1.18, 1.04, 0),
      new THREE.Vector3(1.36, 0.84, 0),
      new THREE.Vector3(1.32, 0.56, 0),
      new THREE.Vector3(1.11, 0.38, 0),
      new THREE.Vector3(0.78, 0.34, 0),
    ]);
    return new THREE.TubeGeometry(curve, 64, 0.088, 24, false);
  }, []);

  // Matching sculpted porcelain saucer with recessed center well
  const saucerGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.68, -0.14),
      new THREE.Vector2(0.74, -0.16), // Foot ring
      new THREE.Vector2(0.82, -0.16),
      new THREE.Vector2(0.9, -0.12),
      new THREE.Vector2(1.38, -0.02),
      new THREE.Vector2(1.66, 0.08),
      new THREE.Vector2(1.72, 0.115),
      new THREE.Vector2(1.68, 0.135),
      new THREE.Vector2(1.58, 0.115),
      new THREE.Vector2(1.24, 0.03),
      new THREE.Vector2(0.84, -0.025),
      new THREE.Vector2(0.64, -0.02),
      new THREE.Vector2(0.0, -0.015),
    ];
    return new THREE.LatheGeometry(pts, 96);
  }, []);

  // Concave coffee liquid meniscus (ordered outer -> inner so normals face UP!)
  const liquidGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.896, 0.04),  // subtle upward capillary meniscus
      new THREE.Vector2(0.84, 0.015),
      new THREE.Vector2(0.74, 0.004),
      new THREE.Vector2(0.4, 0.0),
      new THREE.Vector2(0.0, 0.0),
    ];
    return new THREE.LatheGeometry(pts, 72);
  }, []);

  // Subtle slow commercial product rotation + mouse parallax (kept solidly on tabletop!)
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (rootRef.current) {
      const targetY = -0.35 + t * 0.11 + state.pointer.x * 0.28 + scrollProgress * 1.1;
      const targetX = 0.04 - state.pointer.y * 0.08 + scrollProgress * 0.14;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetY, 0.045);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetX, 0.045);
      rootRef.current.position.y = -0.42;
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.35, 0]} scale={0.78}>
      {/* Matching Glazed Ceramic Saucer */}
      <mesh geometry={saucerGeometry} castShadow receiveShadow position={[0, -0.005, 0]}>
        <meshPhysicalMaterial
          color="#efe6d9"
          roughness={0.26}
          roughnessMap={glazeMap}
          bumpMap={glazeMap}
          bumpScale={0.004}
          metalness={0.02}
          clearcoat={0.78}
          clearcoatRoughness={0.14}
        />
      </mesh>
      {/* Delicate hand-painted satin gold rim on saucer */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.125, 0]}>
        <torusGeometry args={[1.66, 0.012, 16, 96]} />
        <meshStandardMaterial color="#c99658" metalness={0.88} roughness={0.26} />
      </mesh>

      {/* Ceramic Latte Cup */}
      <mesh geometry={cupGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#f4ece0"
          roughness={0.24}
          roughnessMap={glazeMap}
          bumpMap={glazeMap}
          bumpScale={0.004}
          metalness={0.02}
          clearcoat={0.82}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Subtle Food Plaza Ceramic Wrap */}
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.935, 0.855, 0.34, 96, 1, true]} />
        <meshPhysicalMaterial
          map={labelTex}
          roughness={0.32}
          clearcoat={0.55}
          clearcoatRoughness={0.18}
        />
      </mesh>

      {/* Smooth Sculpted Handle merged into wall */}
      <mesh geometry={handleGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#f4ece0"
          roughness={0.24}
          roughnessMap={glazeMap}
          bumpMap={glazeMap}
          bumpScale={0.003}
          metalness={0.02}
          clearcoat={0.82}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Subtle satin brass accent on rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 1.21, 0]}>
        <torusGeometry args={[0.945, 0.012, 16, 96]} />
        <meshStandardMaterial color="#c99658" metalness={0.88} roughness={0.26} />
      </mesh>

      {/* Real Hot Dark Espresso Coffee w/ Golden Crema & Glossy Meniscus */}
      <group position={[0, 1.09, 0]}>
        <mesh geometry={liquidGeometry} receiveShadow>
          <meshPhysicalMaterial
            map={espressoTex}
            roughness={0.08}
            metalness={0.06}
            clearcoat={1.0}
            clearcoatRoughness={0.05}
            reflectivity={0.95}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Solid espresso volume cap beneath surface so no gap is ever visible */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
          <circleGeometry args={[0.89, 72]} />
          <meshPhysicalMaterial
            map={espressoTex}
            roughness={0.1}
            clearcoat={1}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Subtle wet dark ring where coffee touches the inner ceramic wall */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.036, 0]}>
          <torusGeometry args={[0.89, 0.013, 14, 72]} />
          <meshPhysicalMaterial color="#7d441b" roughness={0.08} clearcoat={1} />
        </mesh>
      </group>

      {/* Brushed Satin-Brass Espresso Spoon resting on saucer */}
      <group>
        <mesh geometry={spoonHandleGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#cfa062" metalness={0.94} roughness={0.22} />
        </mesh>
        <mesh position={[-0.84, 0.065, 0.88]} rotation={[0.15, -0.5, 0]} scale={[0.14, 0.025, 0.09]} castShadow>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color="#cfa062" metalness={0.94} roughness={0.2} />
        </mesh>
      </group>

      {/* 3 Realistic Roasted Coffee Beans grounded on saucer */}
      {[
        { pos: [1.18, 0.045, 0.62] as [number, number, number], rot: [0.1, 0.8, 0.2] as [number, number, number], s: 0.085 },
        { pos: [1.02, 0.042, 0.82] as [number, number, number], rot: [-0.2, 1.9, 0.1] as [number, number, number], s: 0.078 },
        { pos: [-1.14, 0.048, -0.45] as [number, number, number], rot: [0.2, -0.6, 0.15] as [number, number, number], s: 0.082 },
      ].map((b, i) => (
        <mesh
          key={i}
          position={b.pos}
          rotation={b.rot}
          scale={[b.s * 1.35, b.s * 0.72, b.s * 0.96]}
          castShadow
        >
          <sphereGeometry args={[1, 20, 20]} />
          <meshPhysicalMaterial
            map={beanTex.map}
            bumpMap={beanTex.bumpMap}
            bumpScale={0.05}
            roughness={0.34}
            clearcoat={0.42}
          />
        </mesh>
      ))}

      {/* Organic GLSL Shader Steam Wisps */}
      <CoffeeSteam isMobile={isMobile} />
    </group>
  );
};
