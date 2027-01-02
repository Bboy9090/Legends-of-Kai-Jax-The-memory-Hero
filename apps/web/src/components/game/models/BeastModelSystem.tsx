/**
 * Legacy BeastModel API. Reuse the production renderer rather than a second
 * GLB loader/mixer, which previously used conditional hooks, advanced the
 * same animation mixer twice and could silently display a procedural body.
 *
 * The current app already uses OptimizedBeastModel directly. These exports
 * remain as compatibility entry points; they do not enable an extra mode.
 */
import type React from 'react';
import type { Group } from 'three';
import { Html } from '@react-three/drei';
import type { LegendaryBeast } from '../../../../../../packages/shared/src/data/legendary_beast_roster';
import { COMPLETE_BEAST_ROSTER } from '../../../../../../packages/shared/src/data/complete_beast_roster';
import { getModelPath } from '../../../assets/modelRegistry';
import { useBattle } from '../../../lib/stores/useBattle';
import OptimizedBeastModel from './OptimizedBeastModel';

interface BeastModelProps {
  beast: LegendaryBeast;
  bodyRef?: React.RefObject<Group>;
  headRef?: React.RefObject<Group>;
  emotionIntensity?: number;
  hitAnim?: number;
  animTime?: number;
  isAttacking?: boolean;
  isInvulnerable?: boolean;
  scale?: number;
}

function ModelUnavailable({ id }: { id: string }) {
  return <Html center><span role="status">Model unavailable: {id}</span></Html>;
}

export function BeastModel3D({ beast, ...props }: BeastModelProps) {
  const playerAttacking = useBattle(s => s.playerAttacking);
  const playerAttackType = useBattle(s => s.playerAttackType);
  const playerGrounded = useBattle(s => s.playerGrounded);
  const canonicalId = beast.id === 'kaijax' ? 'kai-jax' : beast.id;
  const modelPath = getModelPath(canonicalId);
  if (!modelPath) return <ModelUnavailable id={canonicalId} />;

  // A verified canonical URL avoids identity-substituting emergency fallback.
  // No artwork or authored clip is changed here.
  return (
    <OptimizedBeastModel
      {...props}
      beast={{ ...beast, id: canonicalId, color: beast.visual.primaryColor }}
      verifiedModelUrl={modelPath}
      isAttacking={props.isAttacking || playerAttacking}
      attackType={playerAttackType}
      locomotionState={playerGrounded ? 'neutral' : 'airborne'}
    />
  );
}

export function KaiJaxBeastModel(props: Omit<BeastModelProps, 'beast'>) {
  const beast = COMPLETE_BEAST_ROSTER.find(entry => entry.id === 'kai-jax');
  if (!beast) return <ModelUnavailable id="kai-jax" />;
  return <BeastModel3D {...props} beast={beast} />;
}
