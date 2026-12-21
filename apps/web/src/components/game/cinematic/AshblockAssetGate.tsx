import { Component, useEffect, useState, type ReactNode } from "react";
import { ASHBLOCK_MISSION1_ASSETS, fetchVerifiedMission1Asset, assertMission1AssetPath, type Mission1AssetPath } from "../../../game/world/zones/AshblockHeights/AshblockMission1Assets";
import { ASHBLOCK_STORY_ID, ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ARENA } from "../../../game/world/zones/AshblockHeights/AshblockStoryContext";
import { useRunner } from "../../../lib/stores/useRunner";
import { useMissions } from "../../../lib/stores/useMissions";
import { useAdventure } from "../../../lib/stores/useAdventure";
import { getAssetPath } from "../../../lib/assetPath";
import { useGLTF } from "@react-three/drei";

export type AshblockAssetUrls = Readonly<Record<Mission1AssetPath, string>>;
export function verifiedAshblockUrl(urls: AshblockAssetUrls, path: string): string {
  const url = urls[assertMission1AssetPath(path)];
  if (!url) throw new Error("Ashblock verified asset unavailable: " + path);
  return url;
}

// GLB bytes must be self-contained; external URI resolution would escape the hash boundary.
function assertEmbedded(bytes: ArrayBuffer) {
  const view = new DataView(bytes);
  const length = view.getUint32(12, true);
  if (length > bytes.byteLength - 20) throw new Error("Invalid GLB JSON chunk.");
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length)));
  for (const resource of [...(json.buffers ?? []), ...(json.images ?? [])]) {
    if (resource.uri && !resource.uri.startsWith("data:")) throw new Error("External GLB resource rejected.");
  }
}

class AshblockRenderBoundary extends Component<{ children: ReactNode; onBack: () => void }, { error: string | null }> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error: error.message }; }
  componentDidCatch() { useAdventure.setState({ isPaused: true }); }
  render() {
    return this.state.error ? <GateStatus detail={"Asset rendering aborted: " + this.state.error} onBack={this.props.onBack} /> : this.props.children;
  }
}

function GateStatus({ detail, onBack }: { detail: string; onBack: () => void }) {
  return <div role="status" className="fixed inset-0 z-[10000] bg-black text-white grid place-content-center gap-4 p-6 text-center">
    <p>{detail}</p><button onClick={onBack}>Return to story hub</button>
  </div>;
}

export default function AshblockAssetGate({ children, onBack }: { children: (assets: AshblockAssetUrls) => ReactNode; onBack: () => void }) {
  const [assets, setAssets] = useState<AshblockAssetUrls | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const previousHero = useRunner.getState().selectedCharacter;
    let started = false;
    const urls: Partial<Record<Mission1AssetPath, string>> = {};
    void (async () => {
      try {
        for (const path of Object.keys(ASHBLOCK_MISSION1_ASSETS) as Mission1AssetPath[]) {
          const bytes = await fetchVerifiedMission1Asset(path, getAssetPath, abort.signal);
          if (abort.signal.aborted) return;
          assertEmbedded(bytes);
          // Renderer receives a URL over exactly the verified bytes, not a second network fetch.
          urls[path] = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
        }
        if (abort.signal.aborted) return;
        useRunner.getState().setCharacter(ASHBLOCK_STORY_HERO);
        useMissions.getState().abandonMission();
        useAdventure.getState().initAdventure(ASHBLOCK_STORY_HERO, ASHBLOCK_STORY_ID, ASHBLOCK_STORY_ARENA);
        started = true;
        setAssets(Object.freeze(urls) as AshblockAssetUrls);
      } catch (e) {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      abort.abort();
      for (const url of Object.values(urls)) { useGLTF.clear(url); URL.revokeObjectURL(url); }
      if (useAdventure.getState().missionId === ASHBLOCK_STORY_ID) useAdventure.getState().reset();
      if (started && useRunner.getState().selectedCharacter === ASHBLOCK_STORY_HERO) useRunner.getState().setCharacter(previousHero);
    };
  }, []);
  if (error) return <GateStatus detail={"Asset qualification aborted: " + error} onBack={onBack} />;
  if (!assets) return <GateStatus detail="Verifying Ashblock assets…" onBack={onBack} />;
  return <AshblockRenderBoundary onBack={onBack}>{children(assets)}</AshblockRenderBoundary>;
}
