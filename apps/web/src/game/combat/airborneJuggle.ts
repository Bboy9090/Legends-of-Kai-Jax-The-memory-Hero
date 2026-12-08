export interface AirborneMotion {
  posX: number;
  posY: number;
  posZ: number;
  velocityX: number;
  velocityY: number;
  velocityZ: number;
  stunTimer: number;
}

export interface AirborneStep {
  motion: AirborneMotion;
  grounded: boolean;
}

export function launchAirborne(
  motion: AirborneMotion,
  directionX: number,
  directionZ: number,
  verticalVelocity = 6.2,
  horizontalSpeed = 2.2,
): AirborneMotion {
  const length = Math.hypot(directionX, directionZ);
  const nx = length > 0.001 ? directionX / length : 0;
  const nz = length > 0.001 ? directionZ / length : 1;
  return {
    ...motion,
    posY: Math.max(0.18, motion.posY),
    velocityX: nx * horizontalSpeed,
    velocityY: Math.max(motion.velocityY, verticalVelocity),
    velocityZ: nz * horizontalSpeed,
    stunTimer: Math.max(motion.stunTimer, 0.42),
  };
}

export function stepAirborne(
  motion: AirborneMotion,
  deltaSeconds: number,
  gravity = 18,
): AirborneStep {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || !Number.isFinite(gravity) || gravity <= 0) {
    return { motion, grounded: motion.posY <= 0 };
  }
  const dt = Math.min(deltaSeconds, 0.05);
  const nextVelocityY = motion.velocityY - gravity * dt;
  const nextY = motion.posY + (motion.velocityY + nextVelocityY) * 0.5 * dt;
  const stunTimer = Math.max(0, motion.stunTimer - dt);
  if (nextY <= 0) {
    return {
      grounded: true,
      motion: {
        ...motion,
        posY: 0,
        velocityX: 0,
        velocityY: 0,
        velocityZ: 0,
        stunTimer,
      },
    };
  }
  return {
    grounded: false,
    motion: {
      posX: motion.posX + motion.velocityX * dt,
      posY: nextY,
      posZ: motion.posZ + motion.velocityZ * dt,
      velocityX: motion.velocityX * Math.max(0, 1 - dt * 1.8),
      velocityY: nextVelocityY,
      velocityZ: motion.velocityZ * Math.max(0, 1 - dt * 1.8),
      stunTimer,
    },
  };
}
