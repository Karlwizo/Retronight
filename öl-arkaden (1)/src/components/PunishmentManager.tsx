import React, { useState } from 'react';
import { Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import { Punishment, PunishmentCategory } from '../types';
import { chiptune } from '../utils/chiptune';
import beerSpriteImg from '../assets/images/pixel_trophy_beer_1796329490950.jpg';
import controllerSpriteImg from '../assets/images/pixel_handicap_controller_1796329490595.jpg';

interface PunishmentManagerProps {
  punishments: Punishment[];
  onAdd: (payload: {
    title: string;
    description: string;
    category: PunishmentCategory;
    intensity: string;
    author: string;
  }) => void;
  onToggleActive: (id: string, nextActive: boolean) => void;
  onDelete: (id: string) => void;
}

const INTENSITY_PRESETS: Record<PunishmentCategory, string[]> = {
  ol: ['1 klunk', '2 klunkar', '3 klunkar', 'Halva glaset', 'Svep!'],
  spel: ['1 runda', '1 match', 'Kontrollbyte', 'En hand', '10 sekunder'],
};

export const PunishmentManager: React.FC<PunishmentManagerProps> = ({
  punishments,
  onAdd,
  onToggleActive,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PunishmentCategory>('ol');
  const [intensity, setIntensity] = useState('2 klunkar');
  const [author, setAuthor] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<'alla' | PunishmentCategory>('alla');

  const [beerImgError, setBeerImgError] = useState(false);
  const [ctrlImgError, setCtrlImgError] = useState(false);

  const handleCategorySwitch = (next: PunishmentCategory) => {
    chiptune.playClick();
    setCategory(next);
    setIntensity(next === 'ol' ? '2 klunkar' : '1 runda');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (title.trim().length < 2) {
      setErrorMsg('Skriv en kort rubrik på minst 2 tecken.');
      return;
    }
    if (description.trim().length < 4) {
      setErrorMsg('Beskriv straffet med minst 4 tecken.');
      return;
    }

    onAdd({
      title: title.trim(),
      description: description.trim(),
      category,
      intensity: intensity.trim() || (category === 'ol' ? '2 klunkar' : '1 runda'),
      author: author.trim() || 'Gäst',
    });
    chiptune.playAddSuccess();
    setTitle('');
    setDescription('');
    setSuccessMsg('Straffet är sparat lokalt och tillagt i hjulet!');
  };

  const filteredPunishments = punishments.filter((p) =>
    filter === 'alla' ? true : p.category === filter || Boolean(p.isDeathPenalty)
  );

  const olCount = punishments.filter((p) => p.category === 'ol' || p.isDeathPenalty).length;
  const spelCount = punishments.filter((p) => p.category === 'spel' || p.isDeathPenalty).length;

  return (
    <div className="space-y-12">
      {/* Add Custom Punishment Form */}
      <section id="lagg-till" className="pixel-box bg-[#1B1F2E] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
          <div className="lg:max-w-sm space-y-4">
            <h2 className="font-pixel text-2xl sm:text-3xl font-bold text-[#F8FAFC] leading-tight">
              Lägg till eget straff i hjulet
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Hitta på ett nytt ölstraff eller ett elakt spelhandikapp inför spelkvällen. Dina egna straff sparas direkt i webbläsaren så att de finns kvar även efter sidomladdning.
            </p>

            {/* Sprite preview matching selected category */}
            <div className="pt-2 flex items-center gap-4">
              <div className="w-16 h-16 shrink-0 bg-[#11131C] border-2 border-[#363D57] flex items-center justify-center overflow-hidden">
                {category === 'ol' ? (
                  !beerImgError ? (
                    <img
                      src={beerSpriteImg}
                      alt="Pixelkonst ölsejdel"
                      referrerPolicy="no-referrer"
                      onError={() => setBeerImgError(true)}
                      className="w-full h-full object-cover pixelated-img"
                    />
                  ) : (
                    <span className="font-pixel text-xs text-[#F59E0B]">ÖL</span>
                  )
                ) : !ctrlImgError ? (
                  <img
                    src={controllerSpriteImg}
                    alt="Pixelkonst retro handkontroll"
                    referrerPolicy="no-referrer"
                    onError={() => setCtrlImgError(true)}
                    className="w-full h-full object-cover pixelated-img"
                  />
                ) : (
                  <span className="font-pixel text-xs text-[#10B981]">SPEL</span>
                )}
              </div>
              <div className="text-xs text-[#94A3B8] space-y-1">
                <p className="text-[#F8FAFC] font-semibold">
                  {category === 'ol' ? 'Öl-straff valt' : 'Spelhandikapp valt'}
                </p>
                <p>
                  {category === 'ol'
                    ? 'Klunkar, svep, skålar och vattenfall.'
                    : 'Handikapp, kontrollbyten och spelregler.'}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 space-y-5">
            {/* Category Segmented Toggle */}
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] mb-2">
                Typ av straff
              </label>
              <div className="inline-flex p-1 bg-[#11131C] border-2 border-[#363D57] gap-1">
                <button
                  type="button"
                  onClick={() => handleCategorySwitch('ol')}
                  className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === 'ol'
                      ? 'bg-[#F59E0B] text-[#11131C]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  Öl-straff
                </button>
                <button
                  type="button"
                  onClick={() => handleCategorySwitch('spel')}
                  className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === 'spel'
                      ? 'bg-[#10B981] text-[#11131C]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  Spelhandikapp
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="punishment-title" className="text-xs font-semibold text-[#CBD5E1]">
                    Rubrik på straffet
                  </label>
                  <span className="text-xs text-[#94A3B8] tabular-nums">{title.length}/60</span>
                </div>
                <input
                  id="punishment-title"
                  type="text"
                  maxLength={60}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    category === 'ol'
                      ? 'T.ex. Tre klunkar vid målgång'
                      : 'T.ex. Spela med kontrollen bakochfram'
                  }
                  className="w-full px-3.5 py-2.5 bg-[#11131C] border-2 border-[#363D57] focus:border-[#F59E0B] focus:outline-none text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="punishment-author" className="text-xs font-semibold text-[#CBD5E1]">
                    Ditt namn (valfritt)
                  </label>
                  <span className="text-xs text-[#94A3B8] tabular-nums">{author.length}/24</span>
                </div>
                <input
                  id="punishment-author"
                  type="text"
                  maxLength={24}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="T.ex. Mackan"
                  className="w-full px-3.5 py-2.5 bg-[#11131C] border-2 border-[#363D57] focus:border-[#F59E0B] focus:outline-none text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="punishment-desc" className="text-xs font-semibold text-[#CBD5E1]">
                  Regel &amp; beskrivning
                </label>
                <span className="text-xs text-[#94A3B8] tabular-nums">{description.length}/220</span>
              </div>
              <textarea
                id="punishment-desc"
                rows={2}
                maxLength={220}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  category === 'ol'
                    ? 'Beskriv exakt hur mycket eller när man ska dricka.'
                    : 'Beskriv handikappet för nästa runda eller match.'
                }
                className="w-full px-3.5 py-2.5 bg-[#11131C] border-2 border-[#363D57] focus:border-[#F59E0B] focus:outline-none text-sm text-[#F8FAFC] placeholder:text-[#64748B] resize-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="punishment-intensity" className="text-xs font-semibold text-[#CBD5E1]">
                  Nivå / Omfattning
                </label>
                <span className="text-xs text-[#94A3B8] tabular-nums">{intensity.length}/28</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="punishment-intensity"
                  type="text"
                  maxLength={28}
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value)}
                  className="w-44 px-3 py-2 bg-[#11131C] border-2 border-[#363D57] focus:border-[#F59E0B] focus:outline-none text-xs text-[#F8FAFC]"
                />
                {INTENSITY_PRESETS[category].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      chiptune.playClick();
                      setIntensity(preset);
                    }}
                    className={`px-2.5 py-2 text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      intensity === preset
                        ? 'border-[#F59E0B] text-[#FDE68A] bg-[#252A3D]'
                        : 'border-[#363D57] text-[#94A3B8] hover:text-[#F8FAFC] bg-[#11131C]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-semibold text-[#FCA5A5]">
                Fel: {errorMsg}
              </p>
            )}
            {successMsg && (
              <p role="status" className="text-xs font-semibold text-[#6EE7B7]">
                Klart: {successMsg}
              </p>
            )}

            <div className="pt-1">
              <button
                type="submit"
                className="pixel-btn inline-flex items-center gap-2 px-5 py-3 bg-[#10B981] hover:bg-[#34D399] text-[#11131C] font-pixel text-base font-bold whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Spara i hjulet
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Active Punishments List */}
      <section id="strafflista" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#252A3D] pb-4">
          <div>
            <h2 className="font-pixel text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
              Strafflistan i hjulet
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1">
              20 standardstraff (inklusive DÖDSSTRAFFET) plus dina egna lokala tillägg. Pausa eller aktivera straff inför varje runda.
            </p>
          </div>

          <div className="inline-flex p-1 bg-[#1B1F2E] border-2 border-[#363D57] gap-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                chiptune.playClick();
                setFilter('alla');
              }}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                filter === 'alla' ? 'bg-[#F59E0B] text-[#11131C]' : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Alla ({punishments.length})
            </button>
            <button
              type="button"
              onClick={() => {
                chiptune.playClick();
                setFilter('ol');
              }}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                filter === 'ol' ? 'bg-[#F59E0B] text-[#11131C]' : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Öl ({olCount})
            </button>
            <button
              type="button"
              onClick={() => {
                chiptune.playClick();
                setFilter('spel');
              }}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                filter === 'spel' ? 'bg-[#10B981] text-[#11131C]' : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Spel ({spelCount})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPunishments.map((item) => {
            const isDeath = Boolean(item.isDeathPenalty);
            return (
              <article
                key={item.id}
                className={`${
                  isDeath ? 'pixel-box-death' : 'pixel-box'
                } p-5 flex flex-col justify-between gap-4 transition-opacity ${
                  item.active
                    ? isDeath
                      ? 'bg-[#1B1F2E]'
                      : 'bg-[#1B1F2E]'
                    : 'bg-[#151824] opacity-60'
                }`}
              >
                <div className="space-y-2">
                  {/* Zero-pill clean metadata line */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[#94A3B8] truncate">
                      <span
                        className={
                          isDeath
                            ? 'text-[#FCA5A5] font-bold'
                            : item.category === 'ol'
                              ? 'text-[#FBBF24] font-semibold'
                              : 'text-[#34D399] font-semibold'
                        }
                      >
                        {isDeath
                          ? 'Specialstraff'
                          : item.category === 'ol'
                            ? 'Öl-straff'
                            : 'Spelhandikapp'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={isDeath ? 'text-[#FDE68A] font-semibold' : 'text-[#CBD5E1]'}>
                        {item.intensity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.isDefault ? item.author : item.author}</span>
                    </div>
                  </div>

                  <h3
                    className={`font-pixel text-lg font-bold leading-snug ${
                      isDeath ? 'text-[#FCA5A5]' : 'text-[#F8FAFC]'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div
                  className={`flex items-center justify-between gap-2 pt-3 border-t ${
                    isDeath ? 'border-[#7F1D1D]' : 'border-[#252A3D]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      chiptune.playClick();
                      onToggleActive(item.id, !item.active);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      item.active
                        ? 'border-[#363D57] bg-[#252A3D] text-[#F8FAFC] hover:border-[#F59E0B]'
                        : 'border-[#363D57] bg-[#11131C] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {item.active ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-[#34D399]" />
                        Aktiv i hjulet
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-[#94A3B8]" />
                        Pausad
                      </>
                    )}
                  </button>

                  {!item.isDefault && (
                    <button
                      type="button"
                      onClick={() => {
                        chiptune.playDelete();
                        onDelete(item.id);
                      }}
                      aria-label={`Ta bort ${item.title}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#FCA5A5] hover:text-white hover:bg-[#7F1D1D] border border-transparent hover:border-[#EF4444] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Ta bort
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
