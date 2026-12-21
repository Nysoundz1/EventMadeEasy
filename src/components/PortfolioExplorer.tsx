"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PortfolioCard } from "@/components/PortfolioCard";
import { cn } from "@/lib/utils";
import type { PortfolioEntryType, PublicPortfolioItem } from "@/types/database";

export function PortfolioExplorer({
  items,
  initialType = "all",
}: {
  items: PublicPortfolioItem[];
  initialType?: "all" | PortfolioEntryType;
}) {
  const [selectedType, setSelectedType] = useState<"all" | PortfolioEntryType>(
    initialType
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        items
          .map((item) => item.category.trim())
          .filter((cat) => cat.length > 0)
      )
    );
    return ["All", ...unique];
  }, [items]);

  const counts = useMemo(() => {
    let events = 0;
    let portfolios = 0;
    for (const item of items) {
      if (item.entry_type === "event") events += 1;
      else portfolios += 1;
    }
    return { all: items.length, events, portfolios };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesType =
        selectedType === "all" || item.entry_type === selectedType;
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.client_name.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.services_delivered.some((s) => s.toLowerCase().includes(q));
      return matchesType && matchesCategory && matchesQuery;
    });
  }, [items, selectedType, selectedCategory, query]);

  return (
    <div className="space-y-8">
      {/* Primary Tabs + Search */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "all", label: `All Work (${counts.all})` },
                {
                  value: "event",
                  label: `Events We've Been Part Of (${counts.events})`,
                },
                {
                  value: "portfolio",
                  label: `Portfolio Projects (${counts.portfolios})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSelectedType(tab.value)}
                className={cn(
                  "rounded-xl px-4 py-2 text-xs font-semibold transition",
                  selectedType === tab.value
                    ? "bg-indigo-950 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search event, client, or venue..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {categories.length > 2 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Category:
            </span>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition",
                  selectedCategory === category
                    ? "bg-indigo-950 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {category}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-base font-semibold text-slate-800">
            {items.length === 0
              ? "No portfolio entries published yet"
              : "No matching portfolio entries found"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {items.length === 0
              ? "Published events and portfolio case studies from Admin will appear here automatically."
              : "Try clearing filters or searching with another keyword."}
          </p>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedType("all");
                setSelectedCategory("All");
                setQuery("");
              }}
              className="mt-4 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <PortfolioCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
