import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Plus, SlidersHorizontal, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../lib/format';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { useNavigate } from 'react-router-dom';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const user = useAuthStore((s) => s.user);
  const toggleFavourite = useAuthStore((s) => s.toggleFavourite);
  const addItem = useCartStore((s) => s.addItem);
  const navigate = useNavigate();

  const isFav = user?.favouriteIds?.includes(product.id);

  const handleFav = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      navigate('/auth');
      return;
    }
    await toggleFavourite(product.id);
  };

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product.isAvailable) return;
    await addItem({
      productId: product.id,
      quantity: 1,
      selectedVariant: product.variants[0]?.name || null,
    });
  };

  return (
    <motion.article
      layout
      whileHover={{ y: -6 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => onSelect(product)}
      className="group card-surface flex cursor-pointer flex-col overflow-hidden transition-shadow hover:border-caramel/40 hover:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-espresso">
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-coffee/80 via-transparent to-transparent" />

        {/* Labels */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isBestSeller && (
            <span className="rounded-full bg-caramel px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-coffee">
              Best Seller
            </span>
          )}
          {product.isNewArrival && (
            <span className="rounded-full border border-cream/30 bg-coffee/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-warmwhite backdrop-blur">
              New
            </span>
          )}
          {!product.isAvailable && (
            <span className="rounded-full bg-red-900/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-red-100">
              Sold Out
            </span>
          )}
        </div>

        {/* Favourite */}
        <button
          type="button"
          onClick={handleFav}
          aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-coffee/75 text-cream backdrop-blur transition hover:scale-110 hover:text-caramel"
        >
          <Heart className={`h-4 w-4 ${isFav ? 'fill-caramel text-caramel' : ''}`} />
        </button>

        {/* Veg / Non-Veg + Rating */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-coffee/80 px-2.5 py-1 text-[10px] font-medium text-cream backdrop-blur">
            <span
              className={`h-2.5 w-2.5 rounded-[2px] border p-[1px] ${
                product.isVeg ? 'border-emerald-400' : 'border-rose-400'
              }`}
            >
              <span
                className={`block h-full w-full rounded-full ${
                  product.isVeg ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
            </span>
            {product.isVeg ? 'Veg' : 'Non-Veg'}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full bg-coffee/80 px-2.5 py-1 text-[11px] font-semibold text-warmwhite backdrop-blur">
            <Star className="h-3 w-3 fill-caramel text-caramel" />
            {product.rating.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-2xl font-medium leading-tight text-warmwhite transition-colors group-hover:text-caramel">
          {product.name}
        </h3>
        <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-mutedgrey">
          {product.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-cream/10 pt-4">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-mutedgrey">Starting at</p>
            <p className="text-base font-semibold text-warmwhite sm:text-lg">{formatINR(product.price)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {product.customizationEnabled &&
              product.customizationGroups &&
              product.customizationGroups.length > 0 && (
                <button
                  type="button"
                  disabled={!product.isAvailable}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(product);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-cream/20 bg-transparent px-2.5 py-1.5 text-[11px] font-medium text-cream/85 transition hover:border-caramel hover:text-caramel disabled:opacity-40 sm:px-3 sm:py-2 sm:text-xs"
                >
                  <SlidersHorizontal className="h-3 w-3 shrink-0" />
                  Custom
                </button>
              )}
            <button
              type="button"
              disabled={!product.isAvailable}
              onClick={handleQuickAdd}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-espresso px-3 py-1.5 text-[11px] font-semibold text-cream ring-1 ring-caramel/40 transition-all duration-300 hover:bg-caramel hover:text-coffee disabled:opacity-40 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-xs"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Add
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
