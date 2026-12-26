import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, ExternalLink, Minus, Plus, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { formatINR } from '../lib/format';
import { useCartStore } from '../store/useCartStore';
import { CustomizationSelector } from '../pages/ProductDetailPage';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose }) => {
  const addItem = useCartStore((s) => s.addItem);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [instructions, setInstructions] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      const init: Record<string, string[]> = {};
      if (product.customizationEnabled && product.customizationGroups) {
        product.customizationGroups.forEach((g) => {
          const def = g.options.find((o) => o.isDefault && o.isAvailable !== false);
          if (def && (g.isRequired || g.minSelect > 0)) {
            init[g.id] = [def.id];
          } else {
            init[g.id] = [];
          }
        });
      }
      setSelections(init);
      setInstructions('');
      setQuantity(1);
      setError(null);
    }
  }, [product]);

  if (!product) return null;

  const groups = product.customizationEnabled ? product.customizationGroups || [] : [];
  const customizationExtra = groups.reduce((sum, g) => {
    const picked = selections[g.id] || [];
    return (
      sum +
      picked.reduce((s2, oid) => {
        const opt = g.options.find((o) => o.id === oid);
        return s2 + (opt?.price || 0);
      }, 0)
    );
  }, 0);
  const unitPrice = product.price + customizationExtra;

  const handleAdd = async () => {
    setError(null);
    for (const g of groups) {
      const picked = selections[g.id] || [];
      const min = g.isRequired ? Math.max(1, g.minSelect) : g.minSelect;
      if (picked.length < min) {
        setError(`Please select ${min} option(s) for ${g.name}`);
        return;
      }
    }
    const flatCustomizations = Object.entries(selections).flatMap(([groupId, optionIds]) =>
      optionIds.map((optionId) => ({ groupId, optionId })),
    );
    setSubmitting(true);
    try {
      await addItem({
        productId: product.id,
        quantity,
        selectedCustomizations: flatCustomizations,
        specialInstructions: instructions,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add item');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-caramel/25 bg-[#1b120d] shadow-2xl md:flex-row"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-coffee/80 text-cream backdrop-blur hover:text-caramel"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Left Image */}
          <div className="relative h-52 shrink-0 overflow-hidden md:h-auto md:w-[40%]">
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1b120d] via-transparent to-transparent md:bg-gradient-to-r" />
            <div className="absolute bottom-4 left-4 flex items-center gap-3 text-xs text-warmwhite">
              <span className="inline-flex items-center gap-1 rounded-full bg-coffee/85 px-3 py-1 backdrop-blur">
                <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />
                {product.rating.toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-coffee/85 px-3 py-1 backdrop-blur">
                <Clock className="h-3.5 w-3.5 text-caramel" />
                {product.prepTimeMins} min
              </span>
            </div>
          </div>

          {/* Right Customizer */}
          <div
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-6 sm:p-7"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-widest text-caramel">
                {product.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                {product.isBestSeller ? ' • Best Seller' : ''}
              </span>
              <Link
                to={`/product/${product.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 text-[11px] text-mutedgrey hover:text-caramel"
              >
                Full Page <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
            <h2 className="mt-1 font-serif text-3xl text-warmwhite">{product.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-mutedgrey">{product.description}</p>

            {/* Dynamic Customization Groups — hidden if product has none */}
            {groups.length > 0 && (
              <div className="mt-5">
                <CustomizationSelector
                  groups={groups}
                  selections={selections}
                  onChange={(gid, nextIds) =>
                    setSelections((prev) => ({ ...prev, [gid]: nextIds }))
                  }
                />
              </div>
            )}

            <div className="mt-5">
              <label className="text-xs font-semibold uppercase tracking-wider text-cream/80">
                Special Instructions
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g., Less sweet, extra hot, no onions..."
                className="input-field mt-2"
              />
            </div>

            {error && (
              <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-cream/10 pt-5">
              <div className="flex items-center gap-3 rounded-full border border-cream/20 bg-coffee px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-cream hover:bg-espresso"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-cream hover:bg-espresso"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.isAvailable || submitting}
                onClick={handleAdd}
                className="btn-primary flex-1"
              >
                {product.isAvailable
                  ? submitting
                    ? 'Adding...'
                    : `Add to Cart • ${formatINR(unitPrice * quantity)}`
                  : 'Currently Unavailable'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
