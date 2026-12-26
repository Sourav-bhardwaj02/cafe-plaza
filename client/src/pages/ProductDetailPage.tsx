import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Heart, Minus, Plus, Star } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/format';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import type { CustomizationGroup, Product, Review } from '../types';

export const CustomizationSelector: React.FC<{
  groups: CustomizationGroup[];
  selections: Record<string, string[]>;
  onChange: (groupId: string, nextIds: string[]) => void;
}> = ({ groups, selections, onChange }) => {
  const toggleOption = (group: CustomizationGroup, optionId: string) => {
    const current = selections[group.id] || [];
    if (group.maxSelect === 1) {
      if (current.includes(optionId) && !group.isRequired && group.minSelect === 0) {
        onChange(group.id, []);
      } else {
        onChange(group.id, [optionId]);
      }
      return;
    }
    if (current.includes(optionId)) {
      onChange(
        group.id,
        current.filter((id) => id !== optionId),
      );
    } else if (current.length < group.maxSelect) {
      onChange(group.id, [...current, optionId]);
    }
  };

  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const picked = selections[group.id] || [];
        return (
          <div key={group.id} className="rounded-2xl border border-cream/10 bg-coffee/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-warmwhite">{group.name}</h4>
                {group.description && (
                  <p className="text-[11px] text-mutedgrey">{group.description}</p>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  group.isRequired
                    ? 'bg-caramel/20 text-caramel'
                    : 'border border-cream/15 text-mutedgrey'
                }`}
              >
                {group.isRequired ? 'Required' : `Optional · up to ${group.maxSelect}`}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {group.options.map((opt) => {
                const selected = picked.includes(opt.id);
                const disabled = opt.isAvailable === false;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleOption(group, opt.id)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      selected
                        ? 'border-caramel bg-caramel/15 text-warmwhite'
                        : 'border-cream/15 bg-espresso/40 text-cream/80 hover:border-cream/30'
                    } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border ${
                          group.maxSelect === 1 ? 'rounded-full' : 'rounded'
                        } ${selected ? 'border-caramel bg-caramel text-coffee' : 'border-cream/30'}`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <span>{opt.name}</span>
                    </span>
                    <span className="text-xs font-medium text-caramel">
                      {opt.price > 0 ? `+${formatINR(opt.price)}` : 'Included'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const toggleFavourite = useAuthStore((s) => s.toggleFavourite);
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [instructions, setInstructions] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api<{ product: Product; reviews: Review[] }>(`/api/menu/products/${encodeURIComponent(id)}`)
      .then((res) => {
        setProduct(res.product);
        setReviews(res.reviews || []);
        const init: Record<string, string[]> = {};
        (res.product.customizationGroups || []).forEach((g) => {
          const def = g.options.find((o) => o.isDefault && o.isAvailable !== false);
          if (def && (g.isRequired || g.minSelect > 0)) {
            init[g.id] = [def.id];
          } else {
            init[g.id] = [];
          }
        });
        setSelections(init);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-coffee px-4 pb-20 pt-28">
        <div className="mx-auto h-96 max-w-6xl animate-pulse rounded-3xl bg-espresso/40" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-coffee px-4 pt-24 text-center">
        <h1 className="font-serif text-4xl text-warmwhite">Product not found</h1>
        <Link to="/menu" className="btn-primary mt-6">
          Back to Menu
        </Link>
      </div>
    );
  }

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
  const isFav = user?.favouriteIds?.includes(product.id);

  const handleAdd = async () => {
    setError(null);
    for (const g of groups) {
      const picked = selections[g.id] || [];
      const min = g.isRequired ? Math.max(1, g.minSelect) : g.minSelect;
      if (picked.length < min) {
        setError(`Please select ${min} option(s) for ${g.name}.`);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add item');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-coffee pb-24 pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-mutedgrey hover:text-caramel"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Image */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 overflow-hidden rounded-3xl border border-cream/10 bg-espresso">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex items-center justify-between p-5 text-xs text-cream/85">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-caramel text-caramel" />
                  <strong>{product.rating.toFixed(1)}</strong> ({product.reviewCount} reviews)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-caramel" />
                  {product.prepTimeMins} min prep
                </span>
              </div>
            </div>
          </div>

          {/* Details & Customizer */}
          <div className="lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.26em] text-caramel">
                  {product.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                  {product.isBestSeller ? ' • Best Seller' : ''}
                </p>
                <h1 className="mt-1 font-serif text-4xl text-warmwhite sm:text-5xl">
                  {product.name}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => (user ? toggleFavourite(product.id) : navigate('/auth'))}
                aria-label="Toggle favourite"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-cream/15 text-cream hover:border-caramel"
              >
                <Heart className={`h-5 w-5 ${isFav ? 'fill-caramel text-caramel' : ''}`} />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-mutedgrey">{product.description}</p>
            <p className="mt-4 font-serif text-3xl text-caramel">
              {formatINR(unitPrice)}{' '}
              {customizationExtra > 0 && (
                <span className="font-sans text-xs text-mutedgrey">
                  (Base {formatINR(product.price)} + Customizations {formatINR(customizationExtra)})
                </span>
              )}
            </p>

            {/* Dynamic Customization Engine — only shown if product supports customization */}
            {groups.length > 0 && (
              <div className="mt-7">
                <h2 className="mb-3 font-serif text-2xl text-warmwhite">
                  Customize Your {product.name}
                </h2>
                <CustomizationSelector
                  groups={groups}
                  selections={selections}
                  onChange={(gid, nextIds) =>
                    setSelections((prev) => ({ ...prev, [gid]: nextIds }))
                  }
                />
              </div>
            )}

            <div className="mt-6">
              <label className="text-xs font-semibold uppercase tracking-wider text-cream/80">
                Special Instructions
              </label>
              <input
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Any allergy note or preparation preference..."
                className="input-field mt-2"
              />
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                {error}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 rounded-full border border-cream/20 bg-espresso/50 px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-espresso"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-espresso"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={!product.isAvailable || submitting}
                onClick={handleAdd}
                className="btn-primary flex-1 py-3.5"
              >
                {product.isAvailable
                  ? submitting
                    ? 'Adding...'
                    : `Add to Cart • ${formatINR(unitPrice * quantity)}`
                  : 'Sold Out'}
              </button>
            </div>

            {/* Reviews */}
            {reviews.length > 0 && (
              <div className="mt-12 border-t border-cream/10 pt-8">
                <h3 className="font-serif text-2xl text-warmwhite">Guest Reviews</h3>
                <div className="mt-4 space-y-3">
                  {reviews.map((r) => (
                    <div key={r.id} className="card-surface p-4 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-warmwhite">{r.authorName}</span>
                        <span className="text-xs text-caramel">{'★'.repeat(r.rating)}</span>
                      </div>
                      <p className="mt-1 text-xs text-mutedgrey">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
