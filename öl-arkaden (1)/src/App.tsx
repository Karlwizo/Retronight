import React, { useMemo, useState } from 'react';
import { Volume2, VolumeX, Music, RefreshCw, Check } from 'lucide-react';
import { PixelWheel } from './components/PixelWheel';
import { BeerShop } from './components/BeerShop';
import { PunishmentManager } from './components/PunishmentManager';
import { SpinHistory } from './components/SpinHistory';
import { Punishment, PunishmentCategory, SpinLogEntry } from './types';
import { chiptune } from './utils/chiptune';
import {
  loadAllPunishments,
  loadSpinHistory,
  persistPunishmentState,
  persistSpinHistory,
} from './utils/storage';
import heroArcadeImg from './assets/images/pixel_arcade_beer_hero_1796329490493.jpg';
import beerSpriteImg from './assets/images/pixel_trophy_beer_1796329490950.jpg';
import controllerSpriteImg from './assets/images/pixel_handicap_controller_1796329490595.jpg';

type WheelMode = 'alla' | PunishmentCategory;

export default function App() {
  const [punishments, setPunishments] = useState<Punishment[]>(() => loadAllPunishments());
  const [history, setHistory] = useState<SpinLogEntry[]>(() => loadSpinHistory());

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

  const wheelItems = useMemo(() => {
    return punishments.filter((p) => {
      if (!p.active) return false;
      if (wheelMode === 'alla') return true;
      return p.category === wheelMode || Boolean(p.isDeathPenalty);
    });
  }, [punishments, wheelMode]);

  const handleSpinStart = () => {
    setIsSpinning(true);
    setWinner(null);
    setTickItem(null);
  };

  const handleSpinEnd = (landed: Punishment) => {
    setIsSpinning(false);
    setWinner(landed);
    setTickItem(null);

    if (landed.isDeathPenalty) {
      chiptune.playDeathPenalty();
    } else if (landed.category === 'ol') {
      chiptune.playBeerPenalty();
    } else {
      chiptune.playGameHandicap();
    }

    const entry: SpinLogEntry = {
      id: `spin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      playerName: playerName.trim() || 'Förloraren',
      punishmentId: landed.id,
      punishmentTitle: landed.title,
      category: landed.category,
      intensity: landed.intensity,
      isDeathPenalty: landed.isDeathPenalty,
      timestamp: new Date().toISOString(),
    };

    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      persistSpinHistory(next);
      return next;
    });
  };

  const handleAddPunishment = (payload: {
    title: string;
    description: string;
    category: PunishmentCategory;
    intensity: string;
    author: string;
  }) => {
    const newItem: Punishment = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      intensity: payload.intensity,
      author: payload.author,
      isDefault: false,
      active: true,
      createdAt: new Date().toISOString(),
    };

    setPunishments((prev) => {
      const next = [newItem, ...prev];
      persistPunishmentState(next);
      return next;
    });
  };

  const handleToggleActive = (id: string, nextActive: boolean) => {
    setPunishments((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, active: nextActive } : item
      );
      persistPunishmentState(next);
      return next;
    });
  };

  const handleDeletePunishment = (id: string) => {
    setPunishments((prev) => {
      const target = prev.find((p) => p.id === id);
      if (!target || target.isDefault) return prev;
      const next = prev.filter((p) => p.id !== id);
      persistPunishmentState(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    persistSpinHistory([]);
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

  const crtBoxClass = winner
    ? winner.isDeathPenalty
      ? 'pixel-box-death bg-[#1B1F2E]'
      : 'pixel-box-amber bg-[#1B1F2E]'
    : 'pixel-box bg-[#1B1F2E]';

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
              href="#kop-ol"
              className="hover:text-[#FBBF24] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Köp öl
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

          {/* Main 2-Column Arcade Arena */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Spinning Pixel Wheel */}
            <div className="lg:col-span-7 pixel-box bg-[#1B1F2E] p-6 sm:p-8 flex flex-col items-center justify-center">
              <PixelWheel
                items={wheelItems}
                isSpinning={isSpinning}
                onSpinStart={handleSpinStart}
                onTickItem={setTickItem}
                onSpinEnd={handleSpinEnd}
              />
            </div>

            {/* Right: CRT Monitor Result Screen */}
            <div
              className={`lg:col-span-5 relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between ${crtBoxClass}`}
            >
              <div className="crt-scanlines pointer-events-none absolute inset-0 z-10 opacity-60" aria-hidden="true" />

              <div className="relative z-20 flex flex-col h-full justify-between gap-6">
                <div className="flex items-center justify-between border-b-2 border-[#252A3D] pb-3">
                  <span className="font-pixel text-sm font-bold text-[#94A3B8]">
                    CRT-MONITOR · RESULTAT
                  </span>
                  <span
                    className={`text-xs tabular-nums font-semibold ${
                      winner?.isDeathPenalty ? 'text-[#FCA5A5]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {isSpinning
                      ? 'SNURRAR'
                      : winner?.isDeathPenalty
                        ? 'KRITISK TRÄFF'
                        : winner
                          ? 'STRAFF LANDAT'
                          : 'REDO'}
                  </span>
                </div>

                {/* Idle State */}
                {!isSpinning && !winner && (
                  <div className="flex-1 flex flex-col justify-center space-y-5">
                    <div className="w-full aspect-[4/3] bg-[#11131C] border-2 border-[#363D57] overflow-hidden flex items-center justify-center">
                      {!heroImgErr ? (
                        <img
                          src={heroArcadeImg}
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
                        Förlorat i Mario Kart, Smash Bros eller Street Fighter? Tryck på knappen under hjulet för att slumpa fram ett ölstraff eller ett spelhandikapp inför nästa runda. Se upp för det smala röda fältet!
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
                          <span
                            className={`text-xs font-semibold ${
                              tickItem.isDeathPenalty ? 'text-[#FCA5A5]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {tickItem.isDeathPenalty
                              ? 'SPECIALSTRAFF'
                              : tickItem.category === 'ol'
                                ? 'Öl-straff'
                                : 'Spelhandikapp'}{' '}
                            · {tickItem.intensity}
                          </span>
                          <p
                            className={`font-pixel text-2xl font-bold leading-snug ${
                              tickItem.isDeathPenalty ? 'text-[#FCA5A5]' : 'text-[#F8FAFC]'
                            }`}
                          >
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
                        <div
                          className={`w-20 h-20 shrink-0 bg-[#11131C] border-2 overflow-hidden flex items-center justify-center ${
                            winner.isDeathPenalty ? 'border-[#EF4444]' : 'border-[#363D57]'
                          }`}
                        >
                          {winner.isDeathPenalty ? (
                            <svg
                              width="56"
                              height="56"
                              viewBox="0 0 16 16"
                              shapeRendering="crispEdges"
                              aria-label="Pixeldödskalle för DÖDSSTRAFFET"
                            >
                              <rect x="4" y="2" width="8" height="2" fill="#EF4444" />
                              <rect x="3" y="4" width="10" height="5" fill="#FDE68A" />
                              <rect x="4" y="3" width="8" height="1" fill="#FDE68A" />
                              <rect x="4" y="5" width="3" height="2" fill="#11131C" />
                              <rect x="9" y="5" width="3" height="2" fill="#11131C" />
                              <rect x="5" y="5" width="1" height="1" fill="#EF4444" />
                              <rect x="10" y="5" width="1" height="1" fill="#EF4444" />
                              <rect x="7" y="7" width="2" height="2" fill="#11131C" />
                              <rect x="4" y="9" width="8" height="3" fill="#FDE68A" />
                              <rect x="5" y="10" width="1" height="2" fill="#11131C" />
                              <rect x="7" y="10" width="2" height="2" fill="#11131C" />
                              <rect x="10" y="10" width="1" height="2" fill="#11131C" />
                            </svg>
                          ) : winner.category === 'ol' ? (
                            !beerImgErr ? (
                              <img
                                src={beerSpriteImg}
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
                              src={controllerSpriteImg}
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
                                winner.isDeathPenalty
                                  ? 'text-[#FCA5A5] font-bold'
                                  : winner.category === 'ol'
                                    ? 'text-[#FBBF24] font-semibold'
                                    : 'text-[#34D399] font-semibold'
                              }
                            >
                              {winner.isDeathPenalty
                                ? 'Extremt specialstraff'
                                : winner.category === 'ol'
                                  ? 'Öl-straff'
                                  : 'Spelhandikapp'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#F8FAFC] font-semibold">{winner.intensity}</span>
                            <span aria-hidden="true">·</span>
                            <span>{winner.author}</span>
                          </div>
                          <h2
                            className={`font-pixel text-2xl sm:text-3xl font-bold leading-tight ${
                              winner.isDeathPenalty ? 'text-[#FCA5A5]' : 'text-[#FDE68A]'
                            }`}
                          >
                            {winner.title}
                          </h2>
                        </div>
                      </div>

                      <div
                        className={`p-4 bg-[#11131C] border-2 ${
                          winner.isDeathPenalty ? 'border-[#EF4444]' : 'border-[#363D57]'
                        }`}
                      >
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

        {/* Prominent Swish Beer Purchase Strip */}
        <BeerShop />

        {/* Local Punishment Manager (Add Custom + Browse/Toggle All) */}
        <PunishmentManager
          punishments={punishments}
          onAdd={handleAddPunishment}
          onToggleActive={handleToggleActive}
          onDelete={handleDeletePunishment}
        />

        {/* Local Spin Log */}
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
