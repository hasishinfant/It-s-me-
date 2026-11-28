import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type FantaCharacterState =
  | 'idle'
  | 'greeting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'navigating'
  | 'error';

interface RobotProps {
  state: FantaCharacterState;
  isHovered: boolean;
  mousePos: { x: number; y: number };
}

function RobotMesh({ state, isHovered, mousePos }: RobotProps) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const mouthCenterRef = useRef<THREE.Mesh>(null);
  const mouthLeftRef = useRef<THREE.Mesh>(null);
  const mouthRightRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const antennaRef = useRef<THREE.Mesh>(null);
  const chestCoreRef = useRef<THREE.Mesh>(null);

  // Blinking state
  const [blinkProgress, setBlinkProgress] = useState(1);
  const nextBlinkTime = useRef(Date.now() + 2000);

  // Periodic natural blink controller
  useEffect(() => {
    let animId: number;
    const interval = setInterval(() => {
      if (Date.now() > nextBlinkTime.current) {
        const start = Date.now();
        const duration = 150;
        const runBlink = () => {
          const elapsed = Date.now() - start;
          const t = Math.min(1, elapsed / duration);
          const scale = t < 0.5 ? 1 - t * 1.9 : 0.05 + (t - 0.5) * 1.9;
          setBlinkProgress(scale);
          if (t < 1) {
            animId = requestAnimationFrame(runBlink);
          } else {
            setBlinkProgress(1);
            nextBlinkTime.current = Date.now() + 2400 + Math.random() * 3200;
          }
        };
        runBlink();
      }
    }, 200);

    return () => {
      clearInterval(interval);
      cancelAnimationFrame(animId);
    };
  }, []);

  useFrame((stateThree, delta) => {
    const time = stateThree.clock.getElapsedTime();

    if (!groupRef.current) return;

    // 1. Subtle Floating & Breathing Physics
    const floatSpeed = state === 'thinking' ? 1.8 : state === 'listening' ? 1.5 : 2.0;
    const floatHeight = state === 'greeting' ? 0.09 : 0.05;
    const targetY = Math.sin(time * floatSpeed) * floatHeight;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY - 0.15,
      delta * 4
    );

    if (torsoRef.current) {
      // Subtle breathing expansion
      const breathScale = 1 + Math.sin(time * 2.0) * 0.018;
      torsoRef.current.scale.set(breathScale, 1, breathScale);
    }

    // 2. Head Orientation & Gaze Movement
    if (headRef.current) {
      let targetRotX = 0;
      let targetRotY = 0;
      let targetRotZ = 0;

      if (state === 'listening') {
        // Attentive slight head tilt and direct eye contact
        targetRotZ = 0.09;
        targetRotX = -0.04;
        targetRotY = 0;
      } else if (state === 'thinking') {
        // Gentle, non-repetitive organic motion while processing
        targetRotX = -0.12 + Math.sin(time * 1.3) * 0.05;
        targetRotY = Math.sin(time * 0.9) * 0.12 + Math.cos(time * 1.7) * 0.05;
        targetRotZ = Math.sin(time * 1.1) * 0.06;
      } else if (state === 'speaking') {
        // Conversational eye contact & subtle expressive head motion
        targetRotX = Math.sin(time * 5.5) * 0.045 - 0.02;
        targetRotY = Math.sin(time * 2.1) * 0.05;
        targetRotZ = Math.cos(time * 3.3) * 0.025;
      } else if (state === 'greeting') {
        // Welcoming look toward visitor
        targetRotX = Math.sin(time * 5) * 0.08;
        targetRotY = 0;
        targetRotZ = 0.05;
      } else if (state === 'error') {
        // Gentle downward rest
        targetRotX = 0.12;
        targetRotY = 0;
        targetRotZ = 0;
      } else {
        // Idle: Subtle gaze movement tracking pointer + gentle organic drift
        const driftY = Math.sin(time * 0.7) * 0.06;
        const driftX = Math.cos(time * 0.5) * 0.03;
        targetRotY = THREE.MathUtils.clamp(mousePos.x * 0.4 + driftY, -0.45, 0.45);
        targetRotX = THREE.MathUtils.clamp(-mousePos.y * 0.3 + driftX, -0.25, 0.25);
        targetRotZ = isHovered ? 0.04 : 0;
      }

      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetRotX,
        delta * 6
      );
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetRotY,
        delta * 6
      );
      headRef.current.rotation.z = THREE.MathUtils.lerp(
        headRef.current.rotation.z,
        targetRotZ,
        delta * 6
      );
    }

    // 3. Eye Expression & Blinking
    if (leftEyeRef.current && rightEyeRef.current) {
      let eyeYScale = blinkProgress;
      if (state === 'listening') {
        eyeYScale = Math.max(0.1, blinkProgress * 1.15);
      } else if (state === 'thinking') {
        eyeYScale = Math.max(0.1, blinkProgress * 0.75);
      } else if (state === 'error') {
        eyeYScale = Math.max(0.1, blinkProgress * 0.5);
      }
      leftEyeRef.current.scale.y = THREE.MathUtils.lerp(
        leftEyeRef.current.scale.y,
        eyeYScale,
        delta * 16
      );
      rightEyeRef.current.scale.y = THREE.MathUtils.lerp(
        rightEyeRef.current.scale.y,
        eyeYScale,
        delta * 16
      );
    }

    // 4. Audio-Reactive Mouth / Voice Synchronisation
    if (mouthCenterRef.current && mouthLeftRef.current && mouthRightRef.current) {
      if (state === 'speaking') {
        // Multi-frequency syllable modulation simulating natural speech cadence
        const syllableEnvelope = Math.max(
          0.15,
          Math.abs(Math.sin(time * 11) * Math.cos(time * 4.7))
        );
        const centerScaleY = 0.4 + syllableEnvelope * 2.4;
        const sideScaleY = 0.3 + Math.abs(Math.sin(time * 9 + 1.2)) * 1.5;

        mouthCenterRef.current.scale.y = THREE.MathUtils.lerp(
          mouthCenterRef.current.scale.y,
          centerScaleY,
          delta * 20
        );
        mouthLeftRef.current.scale.y = THREE.MathUtils.lerp(
          mouthLeftRef.current.scale.y,
          sideScaleY,
          delta * 20
        );
        mouthRightRef.current.scale.y = THREE.MathUtils.lerp(
          mouthRightRef.current.scale.y,
          sideScaleY,
          delta * 20
        );
      } else if (state === 'greeting') {
        mouthCenterRef.current.scale.y = THREE.MathUtils.lerp(
          mouthCenterRef.current.scale.y,
          1.2,
          delta * 10
        );
        mouthLeftRef.current.scale.y = THREE.MathUtils.lerp(
          mouthLeftRef.current.scale.y,
          0.9,
          delta * 10
        );
        mouthRightRef.current.scale.y = THREE.MathUtils.lerp(
          mouthRightRef.current.scale.y,
          0.9,
          delta * 10
        );
      } else if (state === 'listening') {
        // Subtle attentive pulse
        const listenPulse = 0.5 + Math.sin(time * 4) * 0.25;
        mouthCenterRef.current.scale.y = THREE.MathUtils.lerp(
          mouthCenterRef.current.scale.y,
          listenPulse,
          delta * 10
        );
        mouthLeftRef.current.scale.y = THREE.MathUtils.lerp(
          mouthLeftRef.current.scale.y,
          0.35,
          delta * 10
        );
        mouthRightRef.current.scale.y = THREE.MathUtils.lerp(
          mouthRightRef.current.scale.y,
          0.35,
          delta * 10
        );
      } else {
        // Calm minimal line when idle or thinking
        mouthCenterRef.current.scale.y = THREE.MathUtils.lerp(
          mouthCenterRef.current.scale.y,
          0.25,
          delta * 10
        );
        mouthLeftRef.current.scale.y = THREE.MathUtils.lerp(
          mouthLeftRef.current.scale.y,
          0.2,
          delta * 10
        );
        mouthRightRef.current.scale.y = THREE.MathUtils.lerp(
          mouthRightRef.current.scale.y,
          0.2,
          delta * 10
        );
      }
    }

    // 5. Arms & Welcoming Gestures
    if (leftArmRef.current && rightArmRef.current) {
      if (state === 'greeting') {
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.z,
          0.75 + Math.sin(time * 8) * 0.28,
          delta * 8
        );
        rightArmRef.current.rotation.x = -0.35;
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.z,
          -0.2,
          delta * 4
        );
      } else if (state === 'speaking') {
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.z,
          0.25 + Math.sin(time * 3.5) * 0.1,
          delta * 4
        );
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.z,
          -0.25 - Math.sin(time * 3.5) * 0.1,
          delta * 4
        );
      } else {
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.z,
          0.15 + Math.sin(time * 2.0 + 1) * 0.04,
          delta * 4
        );
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.x,
          0,
          delta * 4
        );
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.z,
          -0.15 - Math.sin(time * 2.0) * 0.04,
          delta * 4
        );
      }
    }

    // 6. Subtle State Lighting (Antenna & Chest Core)
    if (antennaRef.current && chestCoreRef.current) {
      let pulseColor = 0xffffff;
      if (state === 'listening') pulseColor = 0x38bdf8;
      else if (state === 'speaking' || state === 'greeting') pulseColor = 0xfaff00;
      else if (state === 'thinking') pulseColor = 0xe2e8f0;
      else if (state === 'error') pulseColor = 0x94a3b8;

      const pulseIntensity =
        state === 'error' ? 0.3 : 0.75 + Math.sin(time * (state === 'listening' ? 5 : 3)) * 0.35;
      const mat = (antennaRef.current as any).material;
      if (mat && mat.emissive) {
        mat.emissive.setHex(pulseColor);
        mat.emissiveIntensity = pulseIntensity;
      }
      const chestMat = (chestCoreRef.current as any).material;
      if (chestMat && chestMat.emissive) {
        chestMat.emissive.setHex(pulseColor);
        chestMat.emissiveIntensity = pulseIntensity * 0.85;
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.15, 0]}>
      {/* ── ROBOT HEAD ── */}
      <group ref={headRef} position={[0, 0.35, 0]}>
        {/* Helmet / Outer Head Shell */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.92, 0.76, 0.72]} />
          <meshStandardMaterial color="#141417" roughness={0.25} metalness={0.65} />
        </mesh>

        {/* Outer White Bevel Accent Rim */}
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[0.96, 0.8, 0.68]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} metalness={0.1} />
        </mesh>

        {/* Visor Screen (Glossy Dark Display) */}
        <mesh position={[0, 0, 0.37]}>
          <boxGeometry args={[0.82, 0.64, 0.05]} />
          <meshStandardMaterial color="#08080a" roughness={0.1} metalness={0.9} />
        </mesh>

        {/* Left Eye */}
        <mesh ref={leftEyeRef} position={[-0.22, 0.07, 0.41]}>
          <capsuleGeometry args={[0.072, 0.075, 12, 16]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={1.2}
            roughness={0.1}
          />
        </mesh>

        {/* Right Eye */}
        <mesh ref={rightEyeRef} position={[0.22, 0.07, 0.41]}>
          <capsuleGeometry args={[0.072, 0.075, 12, 16]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={1.2}
            roughness={0.1}
          />
        </mesh>

        {/* Audio-Reactive Mouth / Voice Synchronisation Bars */}
        <group position={[0, -0.15, 0.41]}>
          <mesh ref={mouthLeftRef} position={[-0.09, 0, 0]}>
            <boxGeometry args={[0.045, 0.06, 0.02]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh ref={mouthCenterRef} position={[0, 0, 0]}>
            <boxGeometry args={[0.06, 0.065, 0.02]} />
            <meshStandardMaterial
              color="#FAFF00"
              emissive="#FAFF00"
              emissiveIntensity={1.1}
            />
          </mesh>
          <mesh ref={mouthRightRef} position={[0.09, 0, 0]}>
            <boxGeometry args={[0.045, 0.06, 0.02]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>

        {/* Top Antenna Stem */}
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.16, 12]} />
          <meshStandardMaterial color="#26262b" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Top Antenna Orb */}
        <mesh ref={antennaRef} position={[0, 0.55, 0]}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshStandardMaterial
            color="#FAFF00"
            emissive="#FAFF00"
            emissiveIntensity={1.0}
            roughness={0.2}
          />
        </mesh>

        {/* Left Ear Pod */}
        <mesh position={[-0.49, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.08, 16]} />
          <meshStandardMaterial color="#26262b" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.53, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.02, 16]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={0.5}
          />
        </mesh>

        {/* Right Ear Pod */}
        <mesh position={[0.49, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.08, 16]} />
          <meshStandardMaterial color="#26262b" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.53, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.02, 16]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={0.5}
          />
        </mesh>
      </group>

      {/* ── ROBOT TORSO ── */}
      <group ref={torsoRef} position={[0, -0.22, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.34, 0.26, 0.44, 20]} />
          <meshStandardMaterial color="#141417" roughness={0.3} metalness={0.6} />
        </mesh>

        {/* White Accent Neck Collar */}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.05, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </mesh>

        {/* Center Chest Core Light */}
        <mesh ref={chestCoreRef} position={[0, 0.04, 0.29]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.04, 16]} />
          <meshStandardMaterial
            color="#FAFF00"
            emissive="#FAFF00"
            emissiveIntensity={0.8}
            roughness={0.2}
          />
        </mesh>

        {/* Bottom Hover Thruster Vent */}
        <mesh position={[0, -0.24, 0]}>
          <cylinderGeometry args={[0.18, 0.1, 0.08, 16]} />
          <meshStandardMaterial color="#08080a" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* ── FLOATING MAGNETIC ARMS ── */}
      <group ref={leftArmRef} position={[-0.44, -0.16, 0]}>
        <mesh position={[0, -0.08, 0]}>
          <capsuleGeometry args={[0.07, 0.16, 12, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.22, 0]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#141417" roughness={0.4} metalness={0.7} />
        </mesh>
      </group>

      <group ref={rightArmRef} position={[0.44, -0.16, 0]}>
        <mesh position={[0, -0.08, 0]}>
          <capsuleGeometry args={[0.07, 0.16, 12, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.22, 0]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#141417" roughness={0.4} metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

export interface FantaAvatar3DProps {
  state?: FantaCharacterState;
  isHovered?: boolean;
  className?: string;
  onClick?: () => void;
}

export const FantaAvatar3D: React.FC<FantaAvatar3DProps> = ({
  state = 'idle',
  isHovered = false,
  className = '',
  onClick,
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      onClick={onClick}
      className={`relative w-full h-full cursor-pointer select-none ${className}`}
      style={{ touchAction: 'none' }}
    >
      <Canvas
        camera={{ position: [0, 0.05, 2.3], fov: 42 }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'low-power',
        }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 5, 4]} intensity={1.5} color="#ffffff" />
        <directionalLight position={[-3, -2, -2]} intensity={0.4} color="#94a3b8" />
        <pointLight position={[0, 1.5, 1]} intensity={0.6} color="#ffffff" />

        <RobotMesh state={state} isHovered={isHovered} mousePos={mousePos} />
      </Canvas>
    </div>
  );
};
export default FantaAvatar3D;
