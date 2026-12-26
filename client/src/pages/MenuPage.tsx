import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, LayoutGrid, Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import type { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductModal } from '../components/ProductModal';
import { RealFlipBookMenu } from '../components/RealFlipBookMenu';

export const MenuPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'book'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'book' : 'grid',
  );

  const search = params.get('search') || '';
  const category = params.get('category') || 'all';
  const diet = params.get('diet') || 'all';
  const sort = params.get('sort') || 'popular';
  const bestSeller = params.get('bestSeller') === 'true';

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all' || value === 'false') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  useEffect(() => {
    api<{ categories: Category[] }>('/api/menu/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (products.length === 0) setLoading(true);
    else setFetching(true);
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (category !== 'all') qs.set('category', category);
    if (diet !== 'all') qs.set('diet', diet);
    if (sort) qs.set('sort', sort);
    if (bestSeller) qs.set('bestSeller', 'true');

    api<{ products: Product[] }>(`/api/menu/products?${qs.toString()}`)
      .then((res) => setProducts(res.products))
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setFetching(false);
      });
  }, [search, category, diet, sort, bestSeller]);

  return (
    <div className="min-h-screen bg-coffee pb-24 pt-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-caramel">
              Crafted Fresh Daily
            </p>
            <h1 className="mt-2 font-serif text-5xl text-warmwhite">Explore the Menu</h1>
            <p className="mt-2 text-sm text-mutedgrey">
              All items load live from our database with customisation options.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-caramel" />
            <input
              type="text"
              value={search}
              onChange={(e) => updateParam('search', e.target.value)}
              placeholder="Search dishes, beans, ingredients..."
              className="input-field rounded-full pl-11 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => updateParam('search', '')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-mutedgrey hover:text-cream"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => updateParam('category', 'all')}
            className={`shrink-0 rounded-full px-5 py-2 text-xs font-semibold tracking-wide transition ${
              category === 'all'
                ? 'bg-caramel text-coffee'
                : 'border border-cream/15 bg-espresso/60 text-cream/85 hover:border-caramel/50'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => updateParam('category', c.slug)}
              className={`shrink-0 rounded-full px-5 py-2 text-xs font-semibold tracking-wide transition ${
                category === c.slug
                  ? 'bg-caramel text-coffee'
                  : 'border border-cream/15 bg-espresso/60 text-cream/85 hover:border-caramel/50'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Secondary Filter Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cream/10 bg-[#1a110c] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="mr-1 h-4 w-4 text-caramel" />
            {(['all', 'veg', 'non-veg'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => updateParam('diet', d)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                  diet === d
                    ? 'bg-warmwhite text-coffee'
                    : 'border border-cream/15 text-cream/80 hover:border-caramel'
                }`}
              >
                {d === 'all' ? 'All' : d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => updateParam('bestSeller', bestSeller ? 'false' : 'true')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                bestSeller
                  ? 'bg-caramel/20 text-caramel ring-1 ring-caramel'
                  : 'border border-cream/15 text-cream/80 hover:border-caramel'
              }`}
            >
              Best Sellers
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-full border border-cream/15 bg-espresso/60 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  viewMode === 'grid' ? 'bg-caramel text-coffee' : 'text-cream/80'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('book')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  viewMode === 'book' ? 'bg-caramel text-coffee' : 'text-cream/80'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" /> Menu Book
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-mutedgrey">
              <span>Sort by:</span>
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="rounded-lg border border-cream/15 bg-coffee px-3 py-1.5 text-xs text-cream outline-none focus:border-caramel"
              >
                <option value="popular">Popularity</option>
                <option value="rating">Top Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">New Arrivals</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading && products.length === 0 ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-96 animate-pulse rounded-2xl bg-espresso/50" />
            ))}
          </div>
        ) : viewMode === 'book' ? (
          <div className={`mt-6 transition-opacity duration-200 ${fetching ? 'opacity-70' : 'opacity-100'}`}>
            <RealFlipBookMenu products={products} onCustomizeProduct={setSelectedProduct} />
          </div>
        ) : products.length === 0 ? (
          <div className="mt-16 rounded-3xl border border-cream/10 bg-espresso/30 p-16 text-center">
            <h3 className="font-serif text-3xl text-warmwhite">No dishes match your filters</h3>
            <p className="mt-2 text-sm text-mutedgrey">
              Try resetting your search or exploring all categories.
            </p>
            <button
              type="button"
              onClick={() => setParams(new URLSearchParams())}
              className="btn-primary mt-6"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={setSelectedProduct} />
            ))}
          </div>
        )}
      </div>

      <ProductModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
};
