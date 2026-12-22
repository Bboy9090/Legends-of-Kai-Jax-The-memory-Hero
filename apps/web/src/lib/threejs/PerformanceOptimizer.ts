/**
 * ULTIMATE ENTERTAINMENT ENTERPRISES PRESENTS
 * THREE.JS PERFORMANCE OPTIMIZER
 * Mobile/Tablet/PC optimization utilities
 */

import * as THREE from 'three';

export type QualityPreference = 'auto' | 'low' | 'medium' | 'high';

const QUALITY_STORAGE_KEY = 'kai-jax-quality';

export function getQualityPreference(): QualityPreference {
  if (typeof window === 'undefined') return 'auto';
  const value = window.localStorage.getItem(QUALITY_STORAGE_KEY);
  return value === 'low' || value === 'medium' || value === 'high' ? value : 'auto';
}

export function setQualityPreference(value: QualityPreference): void {
  if (typeof window === 'undefined') return;
  if (value === 'auto') {
    window.localStorage.removeItem(QUALITY_STORAGE_KEY);
  } else {
    window.localStorage.setItem(QUALITY_STORAGE_KEY, value);
  }
  window.dispatchEvent(new CustomEvent('kai-jax-quality-change'));
}

function getEffectiveDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  const preference = getQualityPreference();
  if (preference === 'low') return 'mobile';
  if (preference === 'medium') return 'tablet';
  if (preference === 'high') return 'desktop';
  return getDeviceType();
}

/**
 * Detect device type for optimization
 */
export function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

/**
 * Render-resolution policy, matching the original Android engine
 * (apps/kaijax-android GameEngine.applyGraphicsSettings): "low" renders at 1x,
 * everything else up to 1.5x device pixels. The adaptive floor (0.75) is where
 * <AdaptiveResolution> may settle on a GPU that cannot hold frame rate.
 */
export function resolutionPolicy(preference: QualityPreference, devicePixelRatio: number) {
  const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const pixelRatio = preference === 'low' ? Math.min(dpr, 1) : Math.min(dpr, 1.5);
  return { pixelRatio, minPixelRatio: Math.min(pixelRatio, 0.75) };
}

/**
 * Get optimal quality settings based on device
 */
export function getQualitySettings() {
  const deviceType = getEffectiveDeviceType();
  const isMobile = deviceType === 'mobile';
  const isTablet = deviceType === 'tablet';

  return {
    deviceType,
    isMobile,
    isTablet,
    // Start sharp and let <AdaptiveResolution> step down only under sustained
    // load, as the original Android engine did. The fixed 0.5 / 0.42 cut made
    // fighters blurry on every phone and tablet, fast or slow.
    ...resolutionPolicy(getQualityPreference(), window.devicePixelRatio),
    antialias: deviceType === 'desktop',
    shadowMap: {
      // Dynamic shadow maps are one of the largest GPU costs in the adventure
      // scene. Mobile/tablet keep the authored baked lighting/material read and
      // drop real-time shadows; desktop retains the full treatment.
      enabled: deviceType === 'desktop',
      type: deviceType === 'desktop' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap,
      size: deviceType === 'desktop' ? 1024 : 256,
    },
    toneMapping: deviceType === 'desktop' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping,
    
    // Post-processing
    postProcessing: deviceType === 'desktop',
    
    // Geometry
    geometryQuality: isMobile ? 'low' : isTablet ? 'medium' : 'high',
    
    // Textures
    textureSize: isMobile ? 1024 : isTablet ? 2048 : 4096,
    useKTX2: true, // Use KTX2 compression
    useDraco: true, // Use Draco compression
    
    // Animation
    animationFPS: isMobile ? 30 : isTablet ? 45 : 60,
    
    // LOD
    useLOD: true,
    lodDistance: isMobile ? 5 : isTablet ? 10 : 20,
  };
}

/**
 * Optimize material for device
 */
export function optimizeMaterial(material: THREE.Material, deviceType: 'mobile' | 'tablet' | 'desktop') {
  if (material instanceof THREE.MeshStandardMaterial) {
    if (deviceType === 'mobile') {
      // Mobile: simpler materials
      material.roughness = 0.8;
      material.metalness = 0.2;
      material.envMapIntensity = 0.5;
      // Disable expensive features
      material.aoMap = null;
      material.normalMap = null;
    } else if (deviceType === 'tablet') {
      // Tablet: medium quality
      material.roughness = 0.7;
      material.metalness = 0.25;
      material.envMapIntensity = 0.75;
    } else {
      // Desktop: full quality
      material.roughness = 0.6;
      material.metalness = 0.3;
      material.envMapIntensity = 1.0;
    }
  }
}

/**
 * Create optimized renderer
 */
export function createOptimizedRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const deviceType = getDeviceType();
  const settings = getQualitySettings();
  
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: settings.antialias,
    powerPreference: 'high-performance',
    alpha: false,
  });
  
  renderer.setPixelRatio(settings.pixelRatio);
  renderer.shadowMap.enabled = settings.shadowMap.enabled;
  renderer.shadowMap.type = settings.shadowMap.type;
  renderer.setSize(window.innerWidth, window.innerHeight);
  
  // Mobile optimizations
  if (deviceType === 'mobile') {
    renderer.outputColorSpace = THREE.SRGBColorSpace; // Simpler color space
    renderer.toneMapping = THREE.NoToneMapping; // Disable tone mapping
  } else {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
  }
  
  return renderer;
}

/**
 * LOD system for models
 */
export function getLODLevel(distance: number, deviceType: 'mobile' | 'tablet' | 'desktop'): 0 | 1 | 2 {
  const thresholds = {
    mobile: { high: 3, medium: 8 },
    tablet: { high: 5, medium: 15 },
    desktop: { high: 10, medium: 25 },
  };
  
  const threshold = thresholds[deviceType];
  
  if (distance < threshold.high) return 0; // High detail
  if (distance < threshold.medium) return 1; // Medium detail
  return 2; // Low detail
}

/**
 * Code splitting helper - lazy load heavy models
 */
export async function loadModelLazy(path: string): Promise<THREE.Group> {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const { DRACOLoader } = await import('three/examples/jsm/loaders/DRACOLoader.js');
  
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/');
  loader.setDRACOLoader(dracoLoader);
  
  return new Promise((resolve, reject) => {
    loader.load(
      path,
      (gltf) => resolve(gltf.scene),
      undefined,
      reject
    );
  });
}

/**
 * Texture optimization - use KTX2/BasisU
 */
export async function loadOptimizedTexture(path: string): Promise<THREE.Texture> {
  const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js');
  
  // Try KTX2 first, then regular (Basis loader path varies across Three versions)
  try {
    const ktxLoader = new KTX2Loader();
    ktxLoader.setTranscoderPath('/basis/');
    return await new Promise((resolve, reject) => {
      ktxLoader.load(path, resolve, undefined, reject);
    });
  } catch {
    // Fallback to regular texture loader
    const loader = new THREE.TextureLoader();
    return loader.load(path);
  }
}
