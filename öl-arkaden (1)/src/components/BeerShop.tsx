import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { chiptune } from '../utils/chiptune';
import beerSpriteImg from '../assets/images/pixel_trophy_beer_1796329490950.jpg';

const SWISH_NUMBER = '+46704914640';
const PRICE_PER_BEER = 10;

export function buildSwishUrl(quantity: number): string {
  const safeQty = Math.max(1, Math.min(99, Math.floor(quantity)));
  const total = safeQty * PRICE_PER_BEER;
  const payload = {
    version: 1,
    payee: { value: SWISH_NUMBER },
    amount: { value: total },
    message: { value: `Öl-Arkaden (${safeQty} st öl)` },
  };
  return `swish://payment?data=${encodeURIComponent(JSON.stringify(payload))}`;
}

export const BeerShop: React.FC = () => {
  const [quantity, setQuantity] = useState(1);
  const [imgErr, setImgErr] = useState(false);

  const totalAmount = quantity * PRICE_PER_BEER;
  const swishUrl = buildSwishUrl(quantity);

  const handleDecrement = () => {
    if (quantity <= 1) return;
    chiptune.playClick();
    setQuantity((q) => Math.max(1, q - 1));
  };

  const handleIncrement = () => {
    if (quantity >= 99) return;
    chiptune.playClick();
    setQuantity((q) => Math.min(99, q + 1));
  };

  return (
    <section
      id="kop-ol"
      aria-labelledby="kop-ol-heading"
      className="pixel-box-amber bg-[#1B1F2E] p-6 sm:p-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Beer sprite & clear pitch */}
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-[#11131C] border-2 border-[#363D57] overflow-hidden flex items-center justify-center">
            {!imgErr ? (
              <img
                src={beerSpriteImg}
                alt="Pixelkonst ölmugg"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover pixelated-img"
              />
            ) : (
              <span className="font-pixel text-base font-bold text-[#F59E0B]">ÖL</span>
            )}
          </div>

          <div className="space-y-1.5">
            <h2
              id="kop-ol-heading"
              className="font-pixel text-2xl sm:text-3xl font-bold text-[#FDE68A] leading-tight"
            >
              Slut på öl?
            </h2>
            <p className="text-xs sm:text-sm text-[#CBD5E1]">
              10 kr styck <span aria-hidden="true">·</span> Swishas direkt till{' '}
              <span className="font-semibold text-[#F8FAFC] tabular-nums">{SWISH_NUMBER}</span>
            </p>
          </div>
        </div>

        {/* Right: Quantity stepper + Prominent Swish CTA */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          {/* Quantity selector */}
          <div className="flex items-center justify-between sm:justify-start bg-[#11131C] border-2 border-[#363D57] p-1 gap-2">
            <button
              type="button"
              onClick={handleDecrement}
              disabled={quantity <= 1}
              aria-label="Minska antal öl"
              className="w-11 h-11 flex items-center justify-center bg-[#1B1F2E] hover:bg-[#252A3D] disabled:opacity-40 text-[#F8FAFC] border border-[#363D57] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="px-3 text-center min-w-[104px]">
              <div className="font-pixel text-xl font-bold text-[#F8FAFC] tabular-nums leading-none">
                {quantity} st
              </div>
              <div className="text-xs text-[#FBBF24] font-semibold tabular-nums mt-1">
                {totalAmount} kr
              </div>
            </div>

            <button
              type="button"
              onClick={handleIncrement}
              disabled={quantity >= 99}
              aria-label="Öka antal öl"
              className="w-11 h-11 flex items-center justify-center bg-[#1B1F2E] hover:bg-[#252A3D] disabled:opacity-40 text-[#F8FAFC] border border-[#363D57] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Swish Pay Action */}
          <a
            href={swishUrl}
            onClick={() => chiptune.playCoin()}
            className="pixel-btn inline-flex items-center justify-center px-6 py-3.5 bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11131C] font-pixel text-lg sm:text-xl font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Köp öl · {totalAmount} kr
          </a>
        </div>
      </div>
    </section>
  );
};
