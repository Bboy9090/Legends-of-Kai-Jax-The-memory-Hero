import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ELEMENTAL_COMBAT_PROFILES, type ElementalForce } from "../../../game/combat/duoCombat";
import { getQualitySettings } from "../../../lib/threejs/PerformanceOptimizer";

interface Props {
  force: ElementalForce;
  intensity?: number;
}

const VERTEX_SHADER = "varying vec3 vNormal;\n" +
  "varying vec3 vViewPosition;\n" +
  "void main() {\n" +
  "  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);\n" +
  "  vNormal = normalize(normalMatrix * normal);\n" +
  "  vViewPosition = -mvPosition.xyz;\n" +
  "  gl_Position = projectionMatrix * mvPosition;\n" +
  "}";

const FRAGMENT_SHADER = "uniform vec3 uColor;\n" +
  "uniform float uTime;\n" +
  "uniform float uIntensity;\n" +
  "varying vec3 vNormal;\n" +
  "varying vec3 vViewPosition;\n" +
  "void main() {\n" +
  "  float facing = max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0);\n" +
  "  float fresnel = pow(1.0 - facing, 2.25);\n" +
  "  float pulse = 0.62 + 0.38 * sin(uTime * 3.1);\n" +
  "  float alpha = fresnel * pulse * 0.26 * uIntensity;\n" +
  "  gl_FragColor = vec4(uColor, alpha);\n" +
  "}";

export default function ElementalAura({ force, intensity = 1 }: Props) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const profile = ELEMENTAL_COMBAT_PROFILES[force];
  const compact = getQualitySettings().deviceType !== "desktop";
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(profile.color) },
      uTime: { value: 0 },
      uIntensity: { value: intensity },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    toneMapped: false,
  }), [profile.color, intensity]);

  useEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    if (materialRef.current) materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group name={"elemental-aura-" + force}>
      {!compact && (
        <mesh position={[0, 1.15, 0]} scale={[1.12, 1.72, 1.12]}>
          <sphereGeometry args={[1, 24, 20]} />
          <primitive ref={materialRef} object={material} attach="material" />
        </mesh>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
        <ringGeometry args={[0.82, compact ? 1.08 : 0.94, compact ? 20 : 48]} />
        <meshBasicMaterial color={profile.color} transparent opacity={compact ? 0.56 : 0.36} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      {!compact && <pointLight position={[0, 0.8, 0]} color={profile.color} intensity={0.42 * intensity} distance={3.2} decay={2} />}
    </group>
  );
}
