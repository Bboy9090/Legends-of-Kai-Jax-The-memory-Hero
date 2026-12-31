import { useRunner } from "../../lib/stores/useRunner";
import { useAudio } from "../../lib/stores/useAudio";
import { useAccessibility } from "../../lib/stores/useAccessibility";
import { Settings, Volume2, VolumeX, Monitor, ArrowLeft, Zap, Shield, Sparkles, Mic2 } from "lucide-react";
import { useState } from "react";
import { getQualityPreference, setQualityPreference, type QualityPreference } from "../../lib/threejs/PerformanceOptimizer";
import { getVoiceVolume, setVoiceVolume, isVoiceEnabled_, setVoiceEnabled } from "../../lib/voiceActing";

export default function SettingsMenu() {
  const { setGameState } = useRunner();
  const { isMuted, toggleMute } = useAudio();
  const reduceMotion = useAccessibility((s) => s.reduceMotion);
  const setReduceMotion = useAccessibility((s) => s.setReduceMotion);
  const motionPreferenceSaved = useAccessibility((s) => s.motionPreferenceSaved);
  const [quality, setQuality] = useState<QualityPreference>(() => getQualityPreference());
  const [voiceVolume, setVoiceVolumeState] = useState(getVoiceVolume());
  const [voiceEnabled, setVoiceEnabledState] = useState(isVoiceEnabled_());

  const handleBack = () => {
    setGameState("menu");
  };

  const handleVoiceVolumeChange = (value: number) => {
    setVoiceVolumeState(value);
    setVoiceVolume(value);
  };

  const handleVoiceToggle = () => {
    const newState = !voiceEnabled;
    setVoiceEnabledState(newState);
    setVoiceEnabled(newState);
  };

  return (
    <div data-testid="settings-screen" className="kj-safe-screen fixed inset-0 z-50 w-full overflow-x-hidden overscroll-x-none overflow-y-auto bg-[#050510] p-3 sm:p-6">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-0 w-1/2 h-96 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-0 w-1/2 h-96 bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Settings Container */}
      <div className="relative z-10 mx-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl">
        {/* Header */}
        <div className="kj-settings-header flex flex-col gap-3 border-b border-white/10 bg-gradient-to-r from-blue-600/10 to-transparent p-4 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center border border-blue-500/40">
              <Settings className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-[0.12em] text-white uppercase sm:text-2xl">Settings</h1>
            </div>
          </div>
          <button 
            onClick={handleBack}
            className="kj-vision-button group flex min-h-11 items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold uppercase tracking-widest">Back</span>
          </button>
        </div>

        {/* Content */}
        <div className="kj-settings-content grid gap-5 p-4 sm:gap-6 sm:p-6">
          {/* Audio Section */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Volume2 className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-bold uppercase tracking-widest text-white/80">Audio</h2>
            </div>
            <div className="space-y-4">
              <div className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div>
                  <p className="text-white font-bold text-lg">Master Mute</p>
                  <p className="text-slate-300 text-sm">Silence all game sounds and music</p>
                </div>
                <button
                  type="button"
                  aria-label="Master mute"
                  aria-pressed={isMuted}
                  onClick={toggleMute}
                  className={`
                    relative w-16 h-11 rounded-full transition-colors duration-300
                    ${isMuted ? 'bg-gray-700' : 'bg-blue-600 shadow-[0_0_15px_rgba(37,99,235,0.5)]'}
                  `}
                >
                  <div className={`
                    absolute top-2.5 w-6 h-6 bg-white rounded-full transition-all duration-300
                    ${isMuted ? 'left-1' : 'left-9'}
                  `} />
                  {isMuted ? <VolumeX className="w-3 h-3 text-gray-900 absolute left-2.5 top-4" /> : <Volume2 className="w-3 h-3 text-blue-600 absolute right-2.5 top-4" />}
                </button>
              </div>
            </div>
          </section>

          {/* Voice Acting Section */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Mic2 className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-bold uppercase tracking-widest text-white/80">Voice Acting</h2>
            </div>
            <div className="space-y-4">
              <div className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div>
                  <p className="text-white font-bold text-lg">Character Voices</p>
                  <p className="text-slate-300 text-sm">Enable dialogue voice acting with TTS</p>
                </div>
                <button
                  type="button"
                  aria-label="Character voices"
                  aria-pressed={voiceEnabled}
                  onClick={handleVoiceToggle}
                  className={`
                    relative w-16 h-11 rounded-full transition-colors duration-300
                    ${voiceEnabled ? 'bg-blue-600 shadow-[0_0_15px_rgba(37,99,235,0.5)]' : 'bg-gray-700'}
                  `}
                >
                  <div className={`
                    absolute top-2.5 w-6 h-6 bg-white rounded-full transition-all duration-300
                    ${voiceEnabled ? 'left-9' : 'left-1'}
                  `} />
                </button>
              </div>
              {voiceEnabled && (
                <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-white font-bold">Voice Volume</p>
                    <span className="text-blue-400 font-bold">{Math.round(voiceVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Voice volume"
                    min="0"
                    max="1"
                    step="0.1"
                    value={voiceVolume}
                    onChange={(e) => handleVoiceVolumeChange(parseFloat(e.target.value))}
                    className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                  <p className="text-slate-300 text-xs mt-3">Adjust volume for character dialogue and voice acting</p>
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="settings-accessibility-heading">
            <div className="flex items-center gap-3 mb-4">
              <Sparkles className="w-5 h-5 text-amber-300" aria-hidden="true" />
              <h2 id="settings-accessibility-heading" className="text-lg font-bold uppercase tracking-widest text-white">Accessibility</h2>
            </div>
            <div className="flex flex-col gap-3 rounded-xl border border-amber-300/30 bg-[#11121d] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-white font-semibold">Reduced motion</p>
                <p className="text-slate-300 text-sm">Reduces camera shake and decorative motion.</p>
                {motionPreferenceSaved === false && <p role="status" className="mt-1 text-sm text-amber-200">Applied for this session; preference could not be saved.</p>}
              </div>
              <button type="button" aria-label="Reduced motion" aria-pressed={reduceMotion}
                onClick={() => setReduceMotion(!reduceMotion)}
                className="kj-vision-button min-h-11 rounded-md px-4 py-2 text-sm font-semibold">
                {reduceMotion ? "On" : "Off"}
              </button>
            </div>
          </section>

          {/* Video Section */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Monitor className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-bold uppercase tracking-widest text-white/80">Performance</h2>
            </div>
            <div className="kj-quality-options grid grid-cols-2 md:grid-cols-4 gap-4">
              {(['auto', 'low', 'medium', 'high'] as QualityPreference[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={quality === q}
                  onClick={() => {
                    setQuality(q);
                    setQualityPreference(q);
                  }}
                  className={`
                    relative p-4 rounded-xl border flex flex-col items-center gap-2 transition-all
                    ${quality === q 
                      ? 'bg-blue-600/20 border-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.2)]' 
                      : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'}
                  `}
                >
                  <span className={`text-sm font-black uppercase tracking-widest ${quality === q ? 'text-blue-300' : 'text-slate-300'}`}>
                    {q}
                  </span>
                  {q === 'auto' && <Monitor className={`w-4 h-4 ${quality === q ? 'text-blue-400' : 'text-white/20'}`} />}
                  {q === 'high' && <Zap className={`w-4 h-4 ${quality === q ? 'text-blue-400' : 'text-white/20'}`} />}
                  {q === 'medium' && <Shield className={`w-4 h-4 ${quality === q ? 'text-blue-400' : 'text-white/20'}`} />}
                  {q === 'low' && <Sparkles className={`w-4 h-4 ${quality === q ? 'text-blue-400' : 'text-white/20'}`} />}
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs text-white/30 text-center italic">
              "Auto adapts to your device. Low, Medium, and High override the renderer immediately."
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="p-6 bg-black/40 border-t border-white/10 text-center">
          <p className="text-[10px] text-white/20 uppercase tracking-[0.4em] mb-4">
            Legend of Kai-Jax Engine v2.0.0
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-white/60 hover:text-white transition-colors uppercase tracking-widest"
            >
              Privacy Policy
            </a>
            <a
              href="/terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-white/60 hover:text-white transition-colors uppercase tracking-widest"
            >
              Terms of Service
            </a>
            <a
              href="mailto:support@bluephoenixstudios.com"
              className="text-[11px] text-white/60 hover:text-white transition-colors uppercase tracking-widest"
            >
              support@bluephoenixstudios.com
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
