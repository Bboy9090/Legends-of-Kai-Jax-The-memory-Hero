import { verifiedAshblockUrl, type AshblockAssetUrls } from "../cinematic/AshblockAssetGate";
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useAdventure, type AdventureEnemy } from "../../../lib/stores/useAdventure";
import { ENEMY_TIERS } from "../../../game/tuning/enemyTuning";
import { buildEncounterEnemies, getDistrictMeta } from "../../../lib/encounters";
import { useMissions } from "../../../lib/stores/useMissions";
import { useRunner } from "../../../lib/stores/useRunner";
import { ARENA_REGISTRY, type ArenaConfig, getArenaConfig } from "../../../assets/arenaRegistry";
import AdventureCharacter from "./AdventureCharacter";
import DuoPartnerCharacter from "./DuoPartnerCharacter";
import PizzaSliceField from "./PizzaSliceField";
import AdventureCamera from "./AdventureCamera";
import AdventurePlayerController from "./AdventurePlayerController";
import AdventureSessionGuard from "./AdventureSessionGuard";
import AdventureEnemyAI from "./AdventureEnemyAI";
import Mission1EncounterBridge from "./Mission1EncounterBridge";
import WorldMeshBackdrop from "../world/WorldMeshBackdrop";
import * as THREE from "three";
import { MISSION6_ID } from "../../../lib/mission6";
import { getQualitySettings } from "../../../lib/threejs/PerformanceOptimizer";
import SceneEnvironment from "../graphics/SceneEnvironment";

const VISUAL_ARENA_SIZE = 76;
const VISUAL_ARENA_HALF = VISUAL_ARENA_SIZE / 2;
const SCRIPTED_ENCOUNTER_CLEAR_DELAY_SEC = 0.9;

// One draw for the north skyline, outside the playable boundary.
function NorthSkyline() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(()=>{
    const row = mesh.current;
    if(!row) return;
    let count=0;
    const matrix=new THREE.Matrix4();
    function block(x:number,y:number,z:number,w:number,h:number,depth:number,color:string){
      if(!row) return;
      row.setMatrixAt(count,matrix.makeScale(w,h,depth).setPosition(x,y,z));
      row.setColorAt(count++,new THREE.Color(color));
    }
    for(let i=0;i<21;i++){
      const x=(i-10)*4.4, h=5+((i*7)%11)*0.82, z=-36-(i%3);
      block(x,h/2,z,4,h,3,i%2?"#17253f":"#243553");
      block(x,h,z,4.1,.12,3.1,i%3?"#628ca8":"#e0995d");
      for(let r=0;r<6;r++) for(let c=0;c<3;c++){
        if((r*7+c*3+i)%5<2)continue;
        block(x+c-1,h-.65-r*.65,z+1.52,.61,.23,.04,(r+c+i)%3?"#73bbdf":"#ffbc78");
      }
    }
    // Water tanks, rooftop antennae and storefronts, batched with the skyline.
    for(let i=0;i<7;i++){
      const x=(3*i-10)*4.4, z=-36, y=5+((i*21)%11)*.82;
      block(x,y+1,z,1.9,1.9,1.9,"#714953");
      block(x,y+2,z,2.1,.17,2.1,"#bcc2c4");
      block(x+1.4,y+1.8,z,.07,3.6,.07,"#7899b0");
      block(x+1.4,y+3.65,z,.14,.14,.14,"#ff886a");
    }
    for(let i=-7;i<=7;i++){
      const x=i*4.4, z=-34.40;
      block(x,1.35,z,3.95,2.7,.12,"#101e34");
      block(x,2.7,z+.15,4,.16,.45,i%2?"#f78e54":"#49bacc");
      block(x-.75,1.35,z+.09,1.9,1.42,.05,i%3?"#365c71":"#815858");
      block(x+1.1,1,z+.09,1.15,2,.05,"#2e465c");
    }
    row.count=count;
    row.instanceMatrix.needsUpdate=true;
    if(row.instanceColor)row.instanceColor.needsUpdate=true;
    row.computeBoundingSphere();
  },[]);
  return <instancedMesh ref={mesh} args={[undefined,undefined,520]}>
    <boxGeometry/><meshBasicMaterial fog={false}/>
  </instancedMesh>;
}

// A repeating road tile keeps street markings sharp without one mesh per line.
function StreetSurface(){
  const texture=useMemo(()=>{
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=512;
    const ctx=canvas.getContext("2d");
    if(!ctx)return null;
    const light=ctx.createLinearGradient(0,0,512,0);
    for(const [t,color] of [[0,"#22334c"],[.15,"#3c5268"],[.5,"#2b3c52"],[.85,"#3c5268"],[1,"#22334c"]] as const)light.addColorStop(t,color);
    ctx.fillStyle=light;ctx.fillRect(0,0,512,512);
    ctx.fillStyle="#1c2b40";
    for(let i=0;i<512;i+=128)ctx.fillRect(0,i,512,2);
    for(const x of [48,458]){
      ctx.fillStyle="#a37c4e";ctx.fillRect(x,0,3,512);
      ctx.fillStyle="#698ea4";ctx.fillRect(x+5,0,2,512);
      for(let i=0;i<512;i+=64)ctx.fillRect(x+8,i,6,22);
    }
    ctx.fillStyle="#c4b57b";ctx.fillRect(254,28,4,74);ctx.fillRect(254,284,4,74);
    // Bake pavement wear, drains and crosswalks into the existing tile.
    for(let i=0;i<6000;i++){
      ctx.fillStyle=i%2?"#080f2033":"#d2e3f51a";
      ctx.fillRect((i*117.7)%512,(i*37.1+i*i*.003)%512,1+i%3,1);
    }
    for(const x of [14,478]){
      for(let y=24;y<512;y+=128){
        ctx.fillStyle="#121f30"; ctx.fillRect(x,y,20,36);
        ctx.fillStyle="#536980";
        for(let dy=3;dy<36;dy+=5)ctx.fillRect(x+2,y+dy,16,2);
      }
    }
    ctx.fillStyle="#ccd9dd56";
    for(let x=78;x<438;x+=36)ctx.fillRect(x,222,21,45);
    ctx.fillRect(72,207,366,4);
    ctx.fillRect(72,276,366,4);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(5,5);
    return map;
  },[]);
  useEffect(()=>()=>texture?.dispose(),[texture]);
  return <meshBasicMaterial map={texture} color={texture?"white":"#34425a"}/>;
}

function ArenaGround({ config }: { config: ArenaConfig }) {
  const { biome, ground } = config;
  const compact = getQualitySettings().deviceType !== "desktop";

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[VISUAL_ARENA_SIZE, VISUAL_ARENA_SIZE]} />
        {compact ? (
          <meshBasicMaterial color="#30405b" />
        ) : (
          <meshStandardMaterial
            color={ground.color}
            roughness={biome === "nature" ? 0.9 : 0.4}
            metalness={biome === "tech" || biome === "void" ? 0.6 : 0.1}
          />
        )}
      </mesh>

      {biome === "urban" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <planeGeometry args={[72, 72]} />
            {compact ? <StreetSurface /> : <meshStandardMaterial color="#090b10" roughness={0.34} metalness={0.42} />}
          </mesh>
          {[-20, 0, 20].map((z, i) => (
            <mesh key={`lane-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, z]}>
              <planeGeometry args={[68, 0.35]} />
              {compact ? <meshBasicMaterial color="#8f6a34" /> : <meshStandardMaterial color="#c69b55" emissive="#7b5524" emissiveIntensity={0.22} roughness={0.52} metalness={0.28} />}
            </mesh>
          ))}
          {[-29, 29].map((x, i) => (
            <mesh key={`curb-${i}`} position={[compact ? Math.sign(x)*35.5 : x, 0.12, 0]}>
              <boxGeometry args={[2.4, 0.24, 70]} />
              {compact ? <meshBasicMaterial color="#52627a" /> : <meshStandardMaterial color="#171922" roughness={0.52} metalness={0.58} />}
            </mesh>
          ))}
        </>
      )}

      {biome === "tech" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <circleGeometry args={[31, 6]} />
            {compact ? <meshBasicMaterial color="#253b54" /> : <meshStandardMaterial color="#1a2840" roughness={0.3} metalness={0.8} />}
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[29, 31, 48]} />
            <meshStandardMaterial color={ground.gridColor} emissive={ground.gridColor} emissiveIntensity={0.38} transparent opacity={0.62} />
          </mesh>
          <gridHelper args={[64, 24, ground.gridColor, compact ? "#345471" : "#113311"]} position={[0, 0.02, 0]} />
        </>
      )}

      {biome === "nature" && (
        <>
          {[-16, 0, 16].map((x, i) =>
            [-16, 0, 16].map((z, j) => (
              <mesh key={`moss-${i}-${j}`} rotation={[-Math.PI / 2, 0, (i + j) * 0.35]} position={[x, 0.01, z]}>
                <circleGeometry args={[3 + ((i + j) % 2), 8]} />
                <meshStandardMaterial color={(i + j) % 2 === 0 ? "#1a4a28" : "#0f2a18"} roughness={1.0} />
              </mesh>
            )),
          ).flat()}
        </>
      )}

      {biome === "void" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <circleGeometry args={[31, 32]} />
            {compact ? <meshBasicMaterial color="#37244a" /> : <meshStandardMaterial color="#1a0828" roughness={0.05} metalness={1.0} />}
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={`crack-${i}`} rotation={[-Math.PI / 2, 0, (i / 5) * Math.PI * 2]} position={[0, 0.01, 0]}>
              <planeGeometry args={[30, 0.12]} />
              <meshStandardMaterial color={ground.gridColor} emissive={ground.gridColor} emissiveIntensity={1.1} transparent opacity={0.52} />
            </mesh>
          ))}
          <gridHelper args={[64, 18, ground.gridColor, "#200830"]} position={[0, 0.03, 0]} />
        </>
      )}

      {biome === "mystic" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <circleGeometry args={[32, 48]} />
            <meshStandardMaterial color="#071828" roughness={0.15} metalness={0.9} />
          </mesh>
          {[8, 18, 28].map((r, i) => (
            <mesh key={`ring-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01 + i * 0.002, 0]}>
              <ringGeometry args={[r, r + 0.42, 48]} />
              <meshStandardMaterial color={ground.gridColor} emissive={ground.gridColor} emissiveIntensity={0.32 - i * 0.05} transparent opacity={0.42} />
            </mesh>
          ))}
          <gridHelper args={[66, 28, ground.gridColor, "#0e2540"]} position={[0, 0.015, 0]} />
        </>
      )}

      {biome === "storm" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <circleGeometry args={[31, 32]} />
            <meshStandardMaterial color="#4a5870" roughness={0.8} metalness={0.1} />
          </mesh>
          {[-2, 0, 2].map((col) =>
            [-2, 0, 2].map((row) => (
              <mesh key={`tile-${col}-${row}`} rotation={[-Math.PI / 2, 0, 0]} position={[col * 10, 0.01, row * 10]}>
                <planeGeometry args={[9.4, 9.4]} />
                <meshStandardMaterial color={(col + row) % 2 === 0 ? "#4a5870" : "#3a4a60"} roughness={0.7} />
              </mesh>
            )),
          ).flat()}
        </>
      )}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[31.5, 32.2, 64]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function ArenaEnvironment({ config }: { config: ArenaConfig }) {
  const { biome, lighting } = config;
  const compact = getQualitySettings().deviceType !== "desktop";

  const pillars = useMemo(() => {
    const count = compact ? 0 : biome === "void" || biome === "tech" ? 6 : 4;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const r = biome === "mystic" ? 35 : 34;
      return {
        x: Math.cos(angle) * r,
        z: Math.sin(angle) * r,
        h: biome === "fire" ? 12 + (i % 2) * 4 : biome === "void" ? 14 + i : 6 + Math.sin(i * 1.3) * 2,
        color: i % 2 === 0 ? lighting.color : lighting.ambientColor,
      };
    });
  }, [biome, compact, lighting]);

  return (
    <group>
      {pillars.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.h / 2, 0]} castShadow>
            {biome === "fire" ? (
              <boxGeometry args={[2.2, p.h, 2.2]} />
            ) : biome === "void" ? (
              <cylinderGeometry args={[0.35, 0.7, p.h, 6]} />
            ) : (
              <boxGeometry args={[1.3, p.h, 1.3]} />
            )}
            <meshStandardMaterial color="#111111" roughness={0.25} metalness={0.8} />
          </mesh>
          <mesh position={[0, p.h + 0.5, 0]}>
            <sphereGeometry args={[0.28, 10, 10]} />
            <meshBasicMaterial color={p.color} />
          </mesh>
        </group>
      ))}

      {biome === "urban" && (
        <>
          {[
            { x: -33, z: -25, w: 12, h: 22, d: 14, c: "#11131a" },
            { x: 33, z: -24, w: 13, h: 24, d: 14, c: "#171219" },
            { x: -33, z: 24, w: 14, h: 20, d: 13, c: "#101722" },
            { x: 33, z: 24, w: 12, h: 23, d: 14, c: "#171116" },
          ].map((b, i) => (
            <group key={`bldg-${i}`} position={[compact ? Math.sign(b.x)*45 : b.x, b.h / 2, b.z]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[b.w, b.h, b.d]} />
                {compact ? <meshBasicMaterial color={i%2 ? "#344769" : "#493553"} /> : <meshStandardMaterial color={b.c} roughness={0.8} />}
              </mesh>
              {compact && <mesh position={[0,1,(b.d/2+.06)*-Math.sign(b.z)]}><boxGeometry args={[b.w*.85,.42,.12]}/><meshBasicMaterial color={i%2?"#70d6ff":"#fcb066"}/></mesh>}
              {!compact && [-b.w / 4, b.w / 4].map((wx, j) =>
                [5, 11, 17].map((wy, k) => (
                  <mesh key={`win-${j}-${k}`} position={[wx, wy - b.h / 2, b.d / 2 + 0.06]}>
                    <planeGeometry args={[1.8, 2.4]} />
                    <meshBasicMaterial color={k % 3 === 0 ? "#d86535" : k % 3 === 1 ? "#9d4edd" : "#55b7ff"} transparent opacity={0.72} />
                  </mesh>
                )),
              )}
            </group>
          ))}
          <group position={[0, 14, -34]}>
            <mesh>
              <planeGeometry args={[12, 4]} />
              <meshBasicMaterial color="#9d4edd" transparent opacity={0.62} />
            </mesh>
          </group>
          {!compact && [-20, 20].map((x, i) =>
            [-16, 16].map((z, j) => (
              <group key={`lamp-${i}-${j}`} position={[x, 0, z]}>
                <mesh position={[0, 3.5, 0]}>
                  <cylinderGeometry args={[0.12, 0.2, 7, 8]} />
                  <meshStandardMaterial color="#0f172a" metalness={0.8} />
                </mesh>
                <mesh position={[0, 7.2, 0]}>
                  <sphereGeometry args={[0.3, 10, 10]} />
                  <meshBasicMaterial color={i === 0 ? "#d86535" : "#c69b55"} />
                </mesh>
              </group>
            )),
          ).flat()}
        </>
      )}

      {biome === "nature" && (
        <>
          {[[-28, 0, -24], [28, 0, -22], [-24, 0, 28], [28, 0, 24]].map(([x, y, z], i) => (
            <group key={`tree-${i}`} position={[x, y, z]}>
              <mesh position={[0, 4, 0]} castShadow>
                <cylinderGeometry args={[0.45, 0.7, 8, 8]} />
                <meshStandardMaterial color="#2a1a0a" roughness={1.0} />
              </mesh>
              <mesh position={[0, 9.5, 0]} castShadow>
                <coneGeometry args={[4, 7, 8]} />
                <meshStandardMaterial color="#1a4a28" roughness={0.9} />
              </mesh>
            </group>
          ))}
        </>
      )}

      <fog attach="fog" args={[lighting.fogColor, biome === "void" ? 10 : 18, biome === "void" ? 52 : 78]} />
    </group>
  );
}

function ArenaLighting({ config }: { config: ArenaConfig }) {
  const { lighting } = config;
  const compact = getQualitySettings().deviceType !== "desktop";

  if (compact) {
    // Shadow-free key and rim lighting for mobile.

    return <>
      <color attach="background" args={["#283958"]} />
      <hemisphereLight args={["#fff2db", "#a2bcff", 1.65]} />
      <directionalLight position={[6,10,5]} color="#ffe6c0" intensity={1.7} />
      <directionalLight position={[-6,5,-8]} color="#8ccaff" intensity={1.1} />
      {/* One-time light bake so the heroes' PBR metal/roughness maps read correctly on phones. */}
      <SceneEnvironment mode="sunset" environmentIntensity={0.5} resolution={128} />
    </>;
  }

  return (
    <group>
      <ambientLight intensity={0.72} color={lighting.ambientColor} />
      <directionalLight
        position={[10, 24, 10]}
        intensity={Math.min(2.2, lighting.intensity)}
        color={lighting.color}
        castShadow
        shadow-mapSize-width={768}
        shadow-mapSize-height={768}
      />
      <hemisphereLight args={[lighting.color, "#000000", 0.55]} />
    </group>
  );
}

function WaveSpawner({ roamSessionId }: { roamSessionId: number }) {
  const spawnTimer = useRef(0);
  const waveNum = useRef(0);
  const cleanupTimer = useRef(0);
  const prevAlive = useRef(-1);

  useEffect(() => {
    prevAlive.current = -1;
    spawnTimer.current = 0;
  }, [roamSessionId]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const adv = useAdventure.getState();
    if (adv.isPaused) return;

    cleanupTimer.current += delta;
    if (cleanupTimer.current > 1) {
      cleanupTimer.current = 0;
      const dead = adv.enemies.filter((e) => e.isDead);
      dead.forEach((e) => adv.removeEnemy(e.id));
    }

    const alive = adv.enemies.filter((e) => !e.isDead).length;
    if (alive === 0 && prevAlive.current > 0) spawnTimer.current = 0;
    prevAlive.current = alive;
    if (alive > 0) return;

    spawnTimer.current += delta;
    if (spawnTimer.current < 1.5) return;
    spawnTimer.current = 0;
    waveNum.current += 1;

    const tier = waveNum.current % 5 === 0 ? "boss1" : waveNum.current % 3 === 0 ? "minion2" : "minion1";
    const tierCfg = ENEMY_TIERS[tier];
    const count = tier === "boss1" ? 1 : Math.min(4, 1 + Math.floor(waveNum.current / 2));
    const next: AdventureEnemy[] = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + waveNum.current * 0.4;
      const radius = tier === "boss1" ? 17 : 11 + (i % 2) * 3;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;
      next.push({
        id: `wave-${waveNum.current}-${i}`,
        fighterId: tier === "boss1" ? "vharok" : i % 2 === 0 ? "vesryn" : "rookan",
        tier,
        posX: x,
        posY: 0,
        posZ: z,
        rotY: Math.atan2(-x, -z),
        health: tierCfg.health,
        maxHealth: tierCfg.health,
        isAggro: true,
        isAttacking: false,
        isDead: false,
        aiState: "chase",
        telegraphTimer: 0,
        patrolTargetX: x,
        patrolTargetZ: z,
        stunTimer: 0,
      });
    }
    adv.spawnEnemies(next);
    useAdventure.setState({ waveCount: waveNum.current });
  });

  return null;
}

function ScriptedEncounterSpawner({ roamSessionId }: { roamSessionId: number }) {
  const started = useRef(false);
  const lastEncounter = useRef(-1);
  const clearTimer = useRef(0);
  const completionIssued = useRef(false);

  useEffect(() => {
    started.current = false;
    lastEncounter.current = -1;
    clearTimer.current = 0;
    completionIssued.current = false;
  }, [roamSessionId]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const adv = useAdventure.getState();
    if (adv.isPaused || !adv.roamDistrictId || adv.districtCompleted) return;
    const meta = getDistrictMeta(adv.roamDistrictId);
    if (!meta) return;

    const encounter = meta.encounters[adv.encounterIndex];
    if (!encounter) {
      if (!completionIssued.current) {
        completionIssued.current = true;
        useAdventure.setState({ districtCompleted: true });
        useMissions.getState().completeDistrictRoam(adv.roamDistrictId);
      }
      return;
    }

    if (!started.current || adv.encounterIndex !== lastEncounter.current) {
      adv.spawnEnemies(
        buildEncounterEnemies({
          districtId: adv.roamDistrictId,
          encounterIndex: adv.encounterIndex,
          spec: encounter,
        }),
      );
      started.current = true;
      lastEncounter.current = adv.encounterIndex;
      clearTimer.current = 0;
      return;
    }

    const alive = adv.enemies.some((enemy) => !enemy.isDead);
    if (alive) {
      clearTimer.current = 0;
      return;
    }

    clearTimer.current += delta;
    if (clearTimer.current < SCRIPTED_ENCOUNTER_CLEAR_DELAY_SEC) return;
    clearTimer.current = 0;

    const nextEncounterIndex = adv.encounterIndex + 1;
    if (nextEncounterIndex >= meta.encounters.length) {
      if (!completionIssued.current) {
        completionIssued.current = true;
        useAdventure.setState({ districtCompleted: true });
        useMissions.getState().completeDistrictRoam(adv.roamDistrictId);
      }
      return;
    }

    // Checkpoint belongs to the encounter we just cleared. Restore resources,
    // then advance; AdventureSessionGuard clears transient combat state at the handoff.
    adv.applyDistrictCheckpoint();
    useAdventure.setState({ encounterIndex: nextEncounterIndex });
  });

  return null;
}

/** Actual in-world recovery nodes, not fake character artwork or a HUD-only counter. */
function Mission6MemoryNodes() {
  const memories = useAdventure(s => s.objectives.memoryRescues);
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.children.forEach((child, i) => {
      child.rotation.y = clock.elapsedTime * (0.45 + i * 0.07);
    });
  });
  return (
    <group ref={group}>
      {memories.filter(node => !node.rescued).map(node => (
        <group key={node.id} position={[node.posX, 0, node.posZ]}>
          <mesh position={[0, 1.5, 0]}>
            <octahedronGeometry args={[0.72, 0]} />
            <meshStandardMaterial
              color={node.unlocked ? "#90faff" : "#4d3673"}
              emissive={node.unlocked ? "#2fdbef" : "#35205c"}
              emissiveIntensity={node.unlocked ? 1.4 : 0.32}
              transparent opacity={node.unlocked ? 0.95 : 0.5}
            />
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.1, 1.35, 32]} />
            <meshBasicMaterial color={node.unlocked ? "#78f1ff" : "#5b4a6f"} transparent opacity={0.65} side={THREE.DoubleSide} />
          </mesh>
          {node.unlocked && <pointLight position={[0, 1.65, 0]} color="#6aeaff" intensity={1.5} distance={4} />}
        </group>
      ))}
    </group>
  );
}

export default function AdventureArena({ ashblockAssets }: { ashblockAssets?: AshblockAssetUrls; characterId?: string; accentColor?: string } = {}) {
  const arenaId = useAdventure((s) => s.arenaId);
  const roamDistrictId = useAdventure((s) => s.roamDistrictId);
  const roamSessionId = useAdventure((s) => s.roamSessionId);
  const missionId = useAdventure((s) => s.missionId);
  const trainingSession = useMissions((s) => s.active?.id === "training");
  const isStoryMode = useRunner(s => s.gameState === "story-mode");
  const arena = getArenaConfig(arenaId) || ARENA_REGISTRY[0];
  // The urban GLB extends to z=+49.7. Keep its nearest face behind
  // the playable ±32 street and trailing partner on a fixed +Z camera.
  const mobileStreet = getQualitySettings().deviceType !== "desktop" && arena.biome === "urban";

  return (
    <>
      <ArenaLighting config={arena} />
      <ArenaGround config={arena} />
      {getQualitySettings().deviceType !== "desktop" && arena.biome === "urban" &&
        <NorthSkyline />}
      <ArenaEnvironment config={arena} />
      <WorldMeshBackdrop biome={arena.biome} arenaId={arena.id} scale={1} position={[0, -0.02, mobileStreet ? -86 : 0]}
        verifiedModelUrl={ashblockAssets && verifiedAshblockUrl(ashblockAssets, "/models/worlds/urban_ashblock.glb")} />
      <AdventureCharacter verifiedModelUrl={ashblockAssets && verifiedAshblockUrl(ashblockAssets, "/models/characters/kai_master.glb")} />
      <DuoPartnerCharacter />
      <PizzaSliceField />
      <AdventureCamera />
      <AdventureSessionGuard />
      <AdventurePlayerController />
      <AdventureEnemyAI ashblockAssets={ashblockAssets} />
      {missionId === MISSION6_ID && <Mission6MemoryNodes />}
      {missionId === "mission1" && <Mission1EncounterBridge />}
      {roamDistrictId ? <ScriptedEncounterSpawner roamSessionId={roamSessionId} /> : !missionId && !trainingSession && !isStoryMode ? <WaveSpawner roamSessionId={roamSessionId} /> : null}
    </>
  );
}
