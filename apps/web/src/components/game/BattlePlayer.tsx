import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useBattle } from "../../lib/stores/useBattle";
import { getFighterById } from "../../lib/characters";
import { soundManager } from "../../lib/soundEffects";
import OptimizedBeastModel from "./models/OptimizedBeastModel";
import { MOVEMENT_TUNING } from "../../game/tuning/movementTuning";

export default function BattlePlayer() {
  const { 
    playerFighterId, 
    playerX, 
    playerY,
    playerFacingRight,
    playerAttacking,
    playerAttackType,
    playerInvulnerable,
    playerHealth,
    battlePhase,
    winner,
    timeScale,
    playerVelocityX,
    playerGrounded,
    playerDodgeTimer,
    playerCombatState,
  } = useBattle();
  
  const meshRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  
  const animTimeRef = useRef(0);
  const hitAnimRef = useRef(0);
  const prevHealthRef = useRef(100);

  // LEGENDARY ANIMATION SYSTEM - Attack phases for smooth transitions!
  const attackPhaseRef = useRef<'windup' | 'active' | 'recovery' | null>(null);
  const attackPhaseTimeRef = useRef(0);
  const emotionIntensityRef = useRef(0); // For facial expressions!
  const attackSoundPlayedRef = useRef(false); // Track if we've played attack sound
  
  const fighter = getFighterById(playerFighterId);
  
  // PlayerController is the sole gameplay authority; this component renders its state.
  useFrame((_state, rawDelta) => {
    // Match the battle simulation's hitch clamp so a long render frame cannot
    // skip an entire attack phase before it is presented.
    const scaledDelta = Math.min(rawDelta, 0.05) * timeScale;
    
    if (battlePhase !== 'fighting') {
      return;
    }
    
    animTimeRef.current += scaledDelta;
    
    // Detect hit (health decreased) - INTENSE FACIAL REACTION!
    if (playerHealth < prevHealthRef.current) {
      hitAnimRef.current = 0.3; // Hit reaction duration
      emotionIntensityRef.current = 1.0; // MAX emotion - pain/anger!
      soundManager.play('hit'); // Play hit sound
    }
    prevHealthRef.current = playerHealth;
    
    hitAnimRef.current = Math.max(0, hitAnimRef.current - scaledDelta);
    // Fade emotion intensity over time
    if (emotionIntensityRef.current > 0) {
      emotionIntensityRef.current = Math.max(0, emotionIntensityRef.current - scaledDelta * 2);
    }
    
    // ATTACK PHASE SYSTEM - Smooth wind-up, active, recovery!
    if (playerAttacking && playerAttackType) {
      attackPhaseTimeRef.current += scaledDelta;

      const windupDuration = 0.1;  // Quick wind-up
      const activeDuration = 0.25; // Extended strike
      if (attackPhaseTimeRef.current < windupDuration) {
        attackPhaseRef.current = 'windup';
        emotionIntensityRef.current = 0.5; // Focus
        attackSoundPlayedRef.current = false; // Reset for next attack
      } else if (attackPhaseTimeRef.current < windupDuration + activeDuration) {
        attackPhaseRef.current = 'active';
        emotionIntensityRef.current = 1.0; // MAX power!

        // Play attack sound once when entering active phase
        if (!attackSoundPlayedRef.current) {
          if (playerAttackType === 'punch') {
            soundManager.play('punch');
          } else if (playerAttackType === 'kick') {
            soundManager.play('kick');
          }
          attackSoundPlayedRef.current = true;
        }
      } else {
        attackPhaseRef.current = 'recovery';
        emotionIntensityRef.current = 0.2; // Cooldown
      }
    } else {
      attackPhaseRef.current = null;
      attackPhaseTimeRef.current = 0;
      attackSoundPlayedRef.current = false;
    }
    
  });

  if (!fighter) return null;
  
  // CHARACTER MODEL: always render the optimized beast GLB
  const renderCharacterModel = () => (
    <OptimizedBeastModel
      key={playerFighterId}
      beast={fighter}
      pose={battlePhase === 'ko' || battlePhase === 'results' ? (winner === 'player' ? 'victory' : 'defeat') : null}
      bodyRef={bodyRef}
      headRef={headRef}
      emotionIntensity={emotionIntensityRef.current}
      hitAnim={hitAnimRef.current}
      animTime={animTimeRef.current}
      isAttacking={playerAttacking}
      isInvulnerable={playerInvulnerable}
      isMoving={Math.abs(playerVelocityX) > 0.08 && !playerAttacking}
      isRunning={Math.abs(playerVelocityX) > MOVEMENT_TUNING.battle.walkMaxSpeed}
      locomotionSpeed={Math.abs(playerVelocityX)}
      attackType={playerAttackType}
      locomotionState={
        playerDodgeTimer > 0 ? 'dodge' :
        playerCombatState === 'PARRY_WINDOW' ? 'parry' :
        playerCombatState === 'BLOCKING' ? 'block' :
        playerCombatState === 'HITSTUN' || playerCombatState === 'GUARD_BROKEN' ? 'hitstun' :
        !playerGrounded ? 'airborne' : 'neutral'
      }
    />
  );
  
  return (
    <group ref={meshRef} position={[playerX, playerY, 0]}>
      {/* Scale and flip based on facing direction */}
      <group scale={playerFacingRight ? [1, 1, 1] : [-1, 1, 1]}>
        {/* Render specialized or generic character model */}
        {renderCharacterModel()}
        
        {/* Attack visual effects */}
        {playerAttacking && (
          <group position={[1.5, 0.5, 0]}>
            <mesh>
              <sphereGeometry args={[0.5, 16, 12]} />
              <meshBasicMaterial 
                color={fighter.accentColor}
                transparent
                opacity={0.18} depthWrite={false}
              />
            </mesh>
            {playerAttackType === 'special' && (
              <mesh>
                <sphereGeometry args={[0.8, 16, 12]} />
                <meshBasicMaterial 
                  color={fighter.color}
                  transparent
                  opacity={0.12} depthWrite={false}
                />
              </mesh>
            )}
          </group>
        )}
      </group>
    </group>
  );
}
