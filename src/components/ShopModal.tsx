import { ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { SHOPS, ShopId, ShopItem } from '../game/worldLogic';

interface ShopModalProps {
  shopId: ShopId | null;
  cash: number;
  inventory: string[];
  onBuy: (shopId: ShopId, item: ShopItem) => { ok: boolean; message: string };
  onClose: () => void;
}

export function ShopModal({
  shopId,
  cash,
  inventory,
  onBuy,
  onClose,
}: ShopModalProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  if (!shopId) return null;

  const shop = SHOPS.find((s) => s.id === shopId);
  if (!shop) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f0b08]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={shop.name}
    >
      <div className="w-full max-w-lg rounded-xl border border-[#c89d54]/45 bg-[#1a1410] p-5 text-[#f6efe4] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#c89d54]/20 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f3d498]">
              {shop.name}
            </h2>
            <p className="text-xs text-[#cbbba6]">
              {shop.subtitle} · Bakiye:{' '}
              <span className="font-mono-num font-bold text-[#fbbf24]">
                {cash} ₺
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dükkândan Çık"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#c89d54]/30 bg-[#261d17] text-[#f3d498] hover:bg-[#352820]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {shop.items.map((item) => {
            const owned = inventory.includes(item.id);
            const affordable = cash >= item.price;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#c89d54]/20 bg-[#231b15] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#f8f1e7]">
                      {item.name}
                    </span>
                    {owned && (
                      <span className="text-[11px] font-medium text-emerald-400">
                        · Çantada
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#bfa990]">
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => {
                    const res = onBuy(shop.id, item);
                    setFeedback(res.message);
                  }}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#d99b38] px-3.5 py-2 font-mono-num text-xs font-bold text-[#140e09] hover:bg-[#eab254] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {item.price} ₺
                </button>
              </div>
            );
          })}
        </div>

        {feedback && (
          <p className="mt-3 text-center text-xs font-medium text-[#f3d498]">
            {feedback}
          </p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#c89d54]/35 bg-[#261d17] px-4 py-2 text-xs font-semibold text-[#f6efe4] hover:bg-[#352820]"
          >
            Caddeye Dön
          </button>
        </div>
      </div>
    </div>
  );
}
