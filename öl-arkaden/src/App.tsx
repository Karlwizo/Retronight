import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX, Music, RefreshCw, Check } from 'lucide-react';
import { PixelWheel } from './components/PixelWheel';
import { PunishmentManager } from './components/PunishmentManager';
import { SpinHistory } from './components/SpinHistory';
import { Punishment, PunishmentCategory, SpinLogEntry } from './types';
import { chiptune } from './utils/chiptune';

type WheelMode = 'alla' | PunishmentCategory;

export default function App() {
  const [punishments, setPunishments] = useState<Punishment[]>([]);
  const [history, setHistory] = useState<SpinLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [wheelMode, setWheelMode] = useState<WheelMode>('alla');
  const [playerName, setPlayerName] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [tickItem, setTickItem] = useState<Punishment | null>(null);
  const [winner, setWinner] = useState<Punishment | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const [heroImgErr, setHeroImgErr] = useState(false);
  const [beerImgErr, setBeerImgErr] = useState(false);
  const [ctrlImgErr, setCtrlImgErr] = useState(false);

  const fetchSharedData = useCallback(async () => {
    try {
      const [pRes, hRes] = await Promise.all([
        fetch('/api/punishments'),
        fetch('/api/history'),
      ]);
      if (!pRes.ok || !hRes.ok) {
        throw new Error('Kunde inte ladda kvällens strafflista från servern.');
      }
      const pData = (await pRes.json()) as { punishments: Punishment[] };
      const hData = (await hRes.json()) as { history: SpinLogEntry[] };
      setPunishments(pData.punishments);
      setHistory(hData.history);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Okänt nätverksfel.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSharedData();
  }, [fetchSharedData]);

  const wheelItems = useMemo(() => {
    return punishments.filter((p) => {
      if (!p.active) return false;
      if (wheelMode === 'alla') return true;
      return p.category === wheelMode;
    });
  }, [punishments, wheelMode]);

  const handleSpinStart = () => {
    setIsSpinning(true);
    setWinner(null);
    setTickItem(null);
  };

  const handleSpinEnd = async (landed: Punishment) => {
    setIsSpinning(false);
    setWinner(landed);
    setTickItem(null);

    if (landed.category === 'ol') {
      chiptune.playBeerPenalty();
    } else {
      chiptune.playGameHandicap();
    }

    try {
      const res = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerName: playerName.trim() || 'Förloraren',
          punishmentId: landed.id,
          punishmentTitle: landed.title,
          category: landed.category,
          intensity: landed.intensity,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { entry: SpinLogEntry };
        setHistory((prev) => [data.entry, ...prev].slice(0, 30));
      }
    } catch {
      // Keep UI responsive even if history log fails silently
    }
  };

  const handleAddPunishment = async (payload: {
    title: string;
    description: string;
    category: PunishmentCategory;
    intensity: string;
    author: string;
  }) => {
    const res = await fetch('/api/punishments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { punishment?: Punishment; error?: string };
    if (!res.ok || !data.punishment) {
      throw new Error(data.error || 'Kunde inte spara straffet.');
    }
    setPunishments((prev) => [data.punishment!, ...prev]);
  };

  const handleToggleActive = async (id: string, nextActive: boolean) => {
    setPunishments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, active: nextActive } : item))
    );
    try {
      const res = await fetch(`/api/punishments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: nextActive }),
      });
      if (!res.ok) {
        void fetchSharedData();
      }
    } catch {
      void fetchSharedData();
    }
  };

  const handleDeletePunishment = async (id: string) => {
    try {
      const res = await fetch(`/api/punishments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPunishments((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      void fetchSharedData();
    }
  };

  const handleClearHistory = async () => {
    try {
      const res = await fetch('/api/history', { method: 'DELETE' });
      if (res.ok) {
        setHistory([]);
      }
    } catch {
      void fetchSharedData();
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    chiptune.setMuted(nextMuted);
    if (nextMuted) {
      setMusicPlaying(false);
    } else {
      chiptune.playCoin();
    }
  };

  const toggleMusic = () => {
    if (muted) {
      setMuted(false);
      chiptune.setMuted(false);
    }
    const next = chiptune.toggleMusic();
    setMusicPlaying(next);
  };

  const scrollToAdd = () => {
    chiptune.playCoin();
    const el = document.getElementById('lagg-till');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="top" className="min-h-screen pixel-grid-bg text-[#F1F5F9] flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-[#11131C]/95 backdrop-blur-sm border-b-2 border-[#252A3D]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-pixel text-xl sm:text-2xl font-bold tracking-tight text-[#F59E0B] whitespace-nowrap shrink-0"
          >
            ÖL-ARKADEN
          </a>

          {/* Zone 2: Clean Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#CBD5E1]">
            <a
              href="#slumparen"
              className="hover:text-[#FBBF24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Slumparen
            </a>
            <a
              href="#lagg-till"
              className="hover:text-[#FBBF24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Lägg till
            </a>
            <a
              href="#strafflista"
              className="hover:text-[#FBBF24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Strafflista
            </a>
            <a
              href="#logg"
              className="hover:text-[#FBBF24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Logg
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={scrollToAdd}
            className="pixel-btn px-4 py-2 bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11131C] font-pixel text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Nytt straff
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-14">
        {/* Hero Intro + Workspace Controls */}
        <section id="slumparen" className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-[#FBBF24]">
                Retro TV-spelskväll · Ölstraff &amp; Spelhandikapp
              </p>
              <h1
                className="font-pixel text-3xl sm:text-5xl font-bold text-[#F8FAFC] leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Förlorade du matchen? Snurra fram ditt straff.
              </h1>
            </div>

            {/* 8-bit Sound & Music Controls */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  muted
                    ? 'bg-[#1B1F2E] border-[#363D57] text-[#94A3B8]'
                    : 'bg-[#1B1F2E] border-[#10B981] text-[#6EE7B7]'
                }`}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {muted ? '8-bit Ljud: AV' : '8-bit Ljud: PÅ'}
              </button>

              <button
                type="button"
                onClick={toggleMusic}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  musicPlaying
                    ? 'bg-[#1B1F2E] border-[#F59E0B] text-[#FDE68A]'
                    : 'bg-[#1B1F2E] border-[#363D57] text-[#CBD5E1] hover:border-[#F59E0B]'
                }`}
              >
                <Music className="w-4 h-4" />
                {musicPlaying ? 'Arkadslinga: PÅ' : 'Arkadslinga: AV'}
              </button>
            </div>
          </div>

          {/* Wheel Mode Filter + Player Name Toolbar */}
          <div className="pixel-box bg-[#1B1F2E] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#94A3B8] mr-1">Hjul-läge:</span>
              <div className="inline-flex p-1 bg-[#11131C] border border-[#363D57] gap-1">
                <button
                  type="button"
                  onClick={() => {
                    chiptune.playClick();
                    setWheelMode('alla');
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    wheelMode === 'alla' ? 'bg-[#F59E0B] text-[#11131C]' : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  Blandat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    chiptune.playClick();
                    setWheelMode('ol');
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    wheelMode === 'ol' ? 'bg-[#F59E0B] text-[#11131C]' : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  Bara öl
                </button>
                <button
                  type="button"
                  onClick={() => {
                    chiptune.playClick();
                    setWheelMode('spel');
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    wheelMode === 'spel' ? 'bg-[#10B981] text-[#11131C]' : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  Bara spelhandikapp
                </button>
              </div>
              <span className="text-xs text-[#94A3B8] tabular-nums ml-1">
                {wheelItems.length} aktiva fält
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <label htmlFor="loser-name" className="text-xs font-semibold text-[#CBD5E1] whitespace-nowrap">
                Vem förlorade?
              </label>
              <input
                id="loser-name"
                type="text"
                maxLength={24}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="T.ex. Pelle (valfritt)"
                className="w-44 sm:w-52 px-3 py-1.5 bg-[#11131C] border-2 border-[#363D57] focus:border-[#F59E0B] focus:outline-none text-xs text-[#F8FAFC] placeholder:text-[#64748B]"
              />
            </div>
          </div>

          {loadError && (
            <div role="alert" className="pixel-box bg-[#450A0A] border-[#EF4444] p-4 flex items-center justify-between gap-4">
              <p className="text-sm text-[#FCA5A5]">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchSharedData()}
                className="px-3 py-1.5 text-xs font-semibold bg-[#EF4444] text-white cursor-pointer whitespace-nowrap"
              >
                Försök igen
              </button>
            </div>
          )}

          {/* Main 2-Column Arcade Arena */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Spinning Pixel Wheel */}
            <div className="lg:col-span-7 pixel-box bg-[#1B1F2E] p-6 sm:p-8 flex flex-col items-center justify-center">
              {loading ? (
                <div className="py-24 text-center space-y-3">
                  <p className="font-pixel text-xl text-[#FBBF24]">Laddar arkadhjulet...</p>
                </div>
              ) : (
                <PixelWheel
                  items={wheelItems}
                  isSpinning={isSpinning}
                  onSpinStart={handleSpinStart}
                  onTickItem={setTickItem}
                  onSpinEnd={(landed) => void handleSpinEnd(landed)}
                  disabled={loading}
                />
              )}
            </div>

            {/* Right: CRT Monitor Result Screen */}
            <div
              className={`lg:col-span-5 relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between ${
                winner ? 'pixel-box-amber bg-[#1B1F2E]' : 'pixel-box bg-[#1B1F2E]'
              }`}
            >
              <div className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-60" aria-hidden="true" />

              <div className="relative z-20 flex flex-col h-full justify-between gap-6">
                <div className="flex items-center justify-between border-b-2 border-[#252A3D] pb-3">
                  <span className="font-pixel text-sm font-bold text-[#94A3B8]">
                    CRT-MONITOR · RESULTAT
                  </span>
                  <span className="text-xs text-[#94A3B8] tabular-nums">
                    {isSpinning ? 'SNURRAR' : winner ? 'STRAFF LANDAT' : 'REDO'}
                  </span>
                </div>

                {/* Idle State */}
                {!isSpinning && !winner && (
                  <div className="flex-1 flex flex-col justify-center space-y-5">
                    <div className="w-full aspect-[4/3] bg-[#11131C] border-2 border-[#363D57] overflow-hidden flex items-center justify-center">
                      {!heroImgErr ? (
                        <img
                          src="/src/assets/images/pixel_arcade_beer_hero_1796329490493.jpg"
                          alt="Retro pixelkonst med tjock-TV, ölmugg och två handkontroller"
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgErr(true)}
                          className="w-full h-full object-cover pixelated-img"
                        />
                      ) : (
                        <div className="p-6 text-center space-y-2">
                          <p className="font-pixel text-2xl text-[#F59E0B]">INSERT COIN</p>
                          <p className="text-xs text-[#94A3B8]">Redo för nästa förlorare</p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <h2 className="font-pixel text-2xl font-bold text-[#F8FAFC]">
                        Dags att betala för förlusten
                      </h2>
                      <p className="text-sm text-[#CBD5E1] leading-relaxed">
                        Förlorat i Mario Kart, Smash Bros eller Street Fighter? Tryck på knappen under hjulet för att slumpa fram ett ölstraff eller ett spelhandikapp inför nästa runda.
                      </p>
                    </div>
                  </div>
                )}

                {/* Spinning State */}
                {isSpinning && (
                  <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5 py-8">
                    <p className="font-pixel text-lg text-[#FBBF24]">
                      SLUMPAR FRAM STRAFF...
                    </p>
                    <div className="w-full p-6 bg-[#11131C] border-2 border-[#363D57] min-h-[140px] flex flex-col items-center justify-center space-y-2">
                      {tickItem ? (
                        <>
                          <span className="text-xs text-[#94A3B8]">
                            {tickItem.category === 'ol' ? 'Öl-straff' : 'Spelhandikapp'} · {tickItem.intensity}
                          </span>
                          <p className="font-pixel text-2xl font-bold text-[#F8FAFC] leading-snug">
                            {tickItem.title}
                          </p>
                        </>
                      ) : (
                        <p className="font-pixel text-xl text-[#94A3B8]">Laddar ödet...</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Winner Reveal State */}
                {!isSpinning && winner && (
                  <div className="flex-1 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-20 shrink-0 bg-[#11131C] border-2 border-[#363D57] overflow-hidden flex items-center justify-center">
                          {winner.category === 'ol' ? (
                            !beerImgErr ? (
                              <img
                                src="/src/assets/images/pixel_trophy_beer_1796329490950.jpg"
                                alt="Pixelkonst ölmugg"
                                referrerPolicy="no-referrer"
                                onError={() => setBeerImgErr(true)}
                                className="w-full h-full object-cover pixelated-img"
                              />
                            ) : (
                              <span className="font-pixel text-sm text-[#F59E0B]">ÖL</span>
                            )
                          ) : !ctrlImgErr ? (
                            <img
                              src="/src/assets/images/pixel_handicap_controller_1796329490595.jpg"
                              alt="Pixelkonst handkontroll"
                              referrerPolicy="no-referrer"
                              onError={() => setCtrlImgErr(true)}
                              className="w-full h-full object-cover pixelated-img"
                            />
                          ) : (
                            <span className="font-pixel text-sm text-[#10B981]">SPEL</span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                            <span
                              className={
                                winner.category === 'ol'
                                  ? 'text-[#FBBF24] font-semibold'
                                  : 'text-[#34D399] font-semibold'
                              }
                            >
                              {winner.category === 'ol' ? 'Öl-straff' : 'Spelhandikapp'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#F8FAFC] font-semibold">{winner.intensity}</span>
                            <span aria-hidden="true">·</span>
                            <span>{winner.isDefault ? 'Standard' : winner.author}</span>
                          </div>
                          <h2 className="font-pixel text-2xl sm:text-3xl font-bold text-[#FDE68A] leading-tight">
                            {winner.title}
                          </h2>
                        </div>
                      </div>

                      <div className="p-4 bg-[#11131C] border-2 border-[#363D57]">
                        <p className="text-sm sm:text-base text-[#F8FAFC] leading-relaxed">
                          {winner.description}
                        </p>
                      </div>

                      {playerName.trim() && (
                        <p className="text-xs text-[#CBD5E1]">
                          Gäller för: <span className="font-semibold text-[#F8FAFC]">{playerName.trim()}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          chiptune.playClick();
                          setWinner(null);
                        }}
                        className="pixel-btn inline-flex items-center gap-2 px-4 py-2.5 bg-[#10B981] hover:bg-[#34D399] text-[#11131C] font-pixel text-sm font-bold whitespace-nowrap cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Uppfattat!
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          chiptune.playClick();
                          setWinner(null);
                        }}
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#11131C] border-2 border-[#363D57] hover:border-[#F59E0B] text-xs font-semibold text-[#CBD5E1] whitespace-nowrap cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Nollställ skärm
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Shared Punishment Manager (Add Custom + Browse/Toggle All) */}
        <PunishmentManager
          punishments={punishments}
          onAdd={handleAddPunishment}
          onToggleActive={handleToggleActive}
          onDelete={handleDeletePunishment}
        />

        {/* Shared Spin Log */}
        <SpinHistory history={history} onClearHistory={handleClearHistory} />
      </main>

      <footer className="border-t-2 border-[#252A3D] bg-[#11131C] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#94A3B8]">
          <p className="font-pixel text-sm text-[#CBD5E1]">ÖL-ARKADEN</p>
          <p>Spela schysst, drick ansvarsfullt och skyll alltid på handkontrollen.</p>
        </div>
      </footer>
    </div>
  );
}
