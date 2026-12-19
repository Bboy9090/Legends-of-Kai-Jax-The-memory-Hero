import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useAdventure } from "../../../lib/stores/useAdventure";

const CANDIDATES = [
  { id: "ashblock-pizza-01", position: [-3.5, 0, 5.5] as [number, number, number] },
  { id: "ashblock-pizza-02", position: [6.5, 0, -2.5] as [number, number, number] },
  { id: "ashblock-pizza-03", position: [1.5, 0, -9] as [number, number, number] },
  { id: "ashblock-pizza-04", position: [4, 0, 7] as [number,number,number] },
  { id: "ashblock-pizza-05", position: [-6, 0, -3] as [number,number,number] },
  { id: "ashblock-pizza-06", position: [-4, 0, -8] as [number,number,number] },
];

function PizzaSlice({ id, position, nearby }: { id: string; position: [number, number, number]; nearby: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const crust = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.62, -0.38);
    shape.lineTo(0.62, -0.38);
    shape.lineTo(0, 0.78);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.035, bevelThickness: 0.035 });
  }, []);
  const cheese = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.51, -0.32);
    shape.lineTo(0.51, -0.32);
    shape.lineTo(0, 0.63);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, steps: 1 });
  }, []);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    group.position.y = 0.62 + Math.sin(state.clock.elapsedTime * 2.8 + position[0]) * 0.12;
    group.rotation.z = state.clock.elapsedTime * 0.8;
    group.scale.setScalar(nearby ? 1.13 : 1);
  });

  return (
    <group ref={groupRef} position={position} rotation={[-Math.PI / 2, 0, 0]} name={id}>
      <mesh geometry={crust} castShadow>
        <meshStandardMaterial color="#b96c31" roughness={0.82} />
      </mesh>
      <mesh geometry={cheese} position={[0, 0, 0.14]} castShadow>
        <meshStandardMaterial color="#f4d06f" roughness={0.68} />
      </mesh>
      {[
        [-0.18, 0.18, 0.09],
        [0.2, -0.08, 0.09],
        [0.02, 0.43, 0.09],
      ].map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.035, 12]} />
          <meshStandardMaterial color="#c43d32" roughness={0.72} />
        </mesh>
      ))}
      <pointLight position={[0, 0, 0.45]} color="#ffb84d" intensity={nearby ? 1.2 : 0.55} distance={3.5} decay={2} />
    </group>
  );
}

export default function PizzaSliceField() {
  const session = useAdventure(s=>s.roamSessionId);
  const slices = useMemo(() => {
    const pool = [...CANDIDATES];
    return Array.from({length:3},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  }, [session]);
  const enabled = useAdventure((s) => s.duoEnabled);
  const collectedPizzaIds = useAdventure((s) => s.collectedPizzaIds);
  const nearbyPizzaId = useAdventure((s) => s.nearbyPizzaId);

  useFrame(() => {
    if (!enabled || useAdventure.getState().isPaused) return;
    const state = useAdventure.getState();
    const available = slices
      .filter((slice) => !state.collectedPizzaIds.includes(slice.id))
      .map((slice) => ({
        id: slice.id,
        distance: Math.hypot(state.player.posX - slice.position[0], state.player.posZ - slice.position[2]),
      }))
      .filter((slice) => slice.distance <= 2.15)
      .sort((a, b) => a.distance - b.distance);
    const nearestId = available[0]?.id ?? null;
    if (nearestId !== state.nearbyPizzaId) state.setNearbyPizza(nearestId);
  });

  if (!enabled) return null;
  return (
    <group name="ashblock-hot-pizza-pickups">
      {slices.filter((slice) => !collectedPizzaIds.includes(slice.id)).map((slice) => (
        <PizzaSlice key={slice.id} id={slice.id} position={slice.position} nearby={nearbyPizzaId === slice.id} />
      ))}
    </group>
  );
}
