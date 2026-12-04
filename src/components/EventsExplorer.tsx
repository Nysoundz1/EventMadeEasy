"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Calendar, MapPin, Search, Users } from "lucide-react";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { cn, formatEventDateRange } from "@/lib/utils";
import type { PublicEvent } from "@/types/database";

const CATEGORIES = [
  "All",
  "Corporate",
  "Conference",
  "Congregational",
  "Workshop",
  "Social",
] as const;

export function EventsExplorer({ events }: { events: PublicEvent[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesCat =
        selectedCategory === "All" || event.category === selectedCategory;
      const matchesQuery =
        !q ||
        event.title.toLowerCase().includes(q) ||
        event.venue.toLowerCase().includes(q) ||
        event.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [events, selectedCategory, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                selectedCategory === category
                  ? "bg-indigo-950 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events or venues..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-base font-semibold text-slate-800">
            {events.length === 0
              ? "No published events yet"
              : "No matching events found"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {events.length === 0
              ? "New events published by organizers will appear here automatically."
              : "Try switching category filters or clearing your search query."}
          </p>
          {events.length > 0 && (
            <button
              type="button"
              onClick={() => {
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
          {filtered.map((event) => {
            const registered = event.registered_count ?? 0;
            const remaining = Math.max(0, event.capacity - registered);

            return (
              <article
                key={event.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <EventBannerArtwork
                  title={event.title}
                  category={event.category}
                  bannerUrl={event.banner_url}
                  className="h-52 sm:h-56"
                />
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          event.status === "live"
                            ? "bg-emerald-50 text-emerald-700"
                            : event.status === "upcoming"
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {event.status === "live" && (
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                        )}
                        {event.status === "live"
                          ? "Live Now"
                          : event.status === "upcoming"
                            ? "Upcoming"
                            : "Completed"}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Users className="h-3.5 w-3.5" />
                        {remaining} seats left
                      </span>
                    </div>

                    <h2 className="mt-3 text-lg font-bold text-indigo-950">
                      {event.title}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                      {event.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        <span>
                          {formatEventDateRange(event.start_date, event.end_date)}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span className="line-clamp-1">{event.venue}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <Link
                      href={`/events/${event.slug}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-900"
                    >
                      {event.status === "completed"
                        ? "View Event Details"
                        : "Register Online"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
