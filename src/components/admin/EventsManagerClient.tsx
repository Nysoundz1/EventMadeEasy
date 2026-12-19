"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  Database,
  Edit3,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Loader2,
  MapPin,
  MessageSquareHeart,
  Plus,
  QrCode,
  Search,
  Tablet,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import {
  formatDateTimeInputValue,
  formatEventDateRange,
  parseEventDateTimeIso,
  slugify,
} from "@/lib/utils";
import type {
  EventCategory,
  EventStatus,
  EventWithStats,
  UserRole,
} from "@/types/database";

const CATEGORIES: EventCategory[] = [
  "Corporate",
  "Conference",
  "Congregational",
  "Workshop",
  "Social",
];

const STATUSES: EventStatus[] = ["upcoming", "live", "completed"];

export function EventsManagerClient({
  initialEvents,
  role,
  openCreateInitially,
}: {
  initialEvents: EventWithStats[];
  role: UserRole;
  openCreateInitially: boolean;
}) {
  const router = useRouter();
  const isStaffOrAdmin = role === "admin" || role === "staff";

  const [events, setEvents] = useState<EventWithStats[]>(initialEvents);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Modal state
  const [modalOpen, setModalOpen] = useState(
    openCreateInitially && isStaffOrAdmin
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [category, setCategory] = useState<EventCategory>("Corporate");
  const [venue, setVenue] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [capacity, setCapacity] = useState(250);
  const [status, setStatus] = useState<EventStatus>("upcoming");
  const [isPublished, setIsPublished] = useState(true);
  const [bannerUrl, setBannerUrl] = useState("");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [kioskPin, setKioskPin] = useState("2026");
  const [registrationSmsTemplate, setRegistrationSmsTemplate] = useState(
    "Hi {name}, you are registered for {event_name}! Ticket: {ticket_code}. Show this at check-in. - EventsMadeEasy"
  );
  const [welcomeSmsTemplate, setWelcomeSmsTemplate] = useState(
    "Welcome {name}! You are checked in for {event_name}. Enjoy the event! - EventsMadeEasy"
  );
  const [thankYouSmsTemplate, setThankYouSmsTemplate] = useState(
    "Thank you {name} for attending {event_name}! We appreciate your presence. - EventsMadeEasy"
  );

  function openCreateModal() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSlugEdited(false);
    setCategory("Corporate");
    setVenue("");
    setDescription("");
    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setUTCHours(9, 0, 0, 0);
    const tomorrowEnd = new Date(tomorrow);
    tomorrowEnd.setUTCHours(17, 0, 0, 0);
    setStartDate(formatDateTimeInputValue(tomorrow.toISOString()));
    setEndDate(formatDateTimeInputValue(tomorrowEnd.toISOString()));
    setCapacity(250);
    setStatus("upcoming");
    setIsPublished(true);
    setBannerUrl("");
    setKioskPin(String(Math.floor(1000 + Math.random() * 9000)));
    setRegistrationSmsTemplate(
      "Hi {name}, you are registered for {event_name}! Ticket: {ticket_code}. Show this at check-in. - EventsMadeEasy"
    );
    setWelcomeSmsTemplate(
      "Welcome {name}! You are checked in for {event_name}. Enjoy the event! - EventsMadeEasy"
    );
    setThankYouSmsTemplate(
      "Thank you {name} for attending {event_name}! We appreciate your presence. - EventsMadeEasy"
    );
    setModalOpen(true);
  }

  function openEditModal(event: EventWithStats) {
    setEditingId(event.id);
    setTitle(event.title);
    setSlug(event.slug);
    setSlugEdited(true);
    setCategory(event.category);
    setVenue(event.venue);
    setDescription(event.description || "");
    setStartDate(formatDateTimeInputValue(event.start_date));
    setEndDate(formatDateTimeInputValue(event.end_date));
    setCapacity(event.capacity);
    setStatus(event.status);
    setIsPublished(event.is_published);
    setBannerUrl(event.banner_url || "");
    setKioskPin(event.kiosk_pin);
    setRegistrationSmsTemplate(event.registration_sms_template);
    setWelcomeSmsTemplate(event.welcome_sms_template);
    setThankYouSmsTemplate(event.thank_you_sms_template);
    setModalOpen(true);
  }

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a JPG, PNG, WebP, or GIF image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Event picture must be smaller than 5 MB.");
      return;
    }

    setUploadingBanner(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/events/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Could not upload picture.");
        return;
      }

      setBannerUrl(data.url);
      toast.success("Event picture uploaded!");
    } catch {
      toast.error("Network error while uploading picture.");
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const payload = {
      title,
      slug: slug || slugify(title),
      category,
      venue,
      description,
      startDate: parseEventDateTimeIso(startDate),
      endDate: parseEventDateTimeIso(endDate),
      capacity,
      status,
      isPublished,
      bannerUrl,
      kioskPin,
      registrationSmsTemplate,
      welcomeSmsTemplate,
      thankYouSmsTemplate,
    };

    try {
      const endpoint = editingId
        ? `/api/admin/events/${editingId}`
        : "/api/admin/events";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Could not save event.");
        return;
      }

      if (editingId) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === editingId ? { ...ev, ...data.event } : ev
          )
        );
        toast.success("Event updated successfully!");
      } else {
        setEvents((prev) => [
          {
            ...data.event,
            registered_count: 0,
            checked_in_count: 0,
            sms_sent_count: 0,
          },
          ...prev,
        ]);
        toast.success("Event created successfully!");
      }

      setModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Network error saving event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(event: EventWithStats) {
    const confirmed = window.confirm(
      `Delete "${event.title}"? This removes all its participants and SMS logs.`
    );
    if (!confirmed) return;

    setDeletingId(event.id);
    try {
      const res = await fetch(`/api/admin/events/${event.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not delete event.");
        return;
      }
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      toast.success("Event deleted.");
      router.refresh();
    } catch {
      toast.error("Network error deleting event.");
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesStatus =
        statusFilter === "all" || ev.status === statusFilter;
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [events, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-950">
            Events Manager
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure events, kiosk PINs, SMS templates, and launch onsite
            operations.
          </p>
        </div>

        {isStaffOrAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-900"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["all", "live", "upcoming", "completed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === s
                  ? "bg-indigo-950 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by title or venue..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Event Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <p className="text-base font-semibold text-slate-800">
            No events match this view
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Create a new event or adjust your status filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((event) => {
            const rate =
              event.registered_count > 0
                ? Math.round(
                    (event.checked_in_count / event.registered_count) * 100
                  )
                : 0;

            return (
              <div
                key={event.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <EventBannerArtwork
                      title={event.title}
                      category={event.category}
                      bannerUrl={event.banner_url}
                      className="h-24 w-full shrink-0 rounded-xl sm:h-20 sm:w-28"
                    />
                    <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          event.status === "live"
                            ? "bg-emerald-50 text-emerald-700"
                            : event.status === "upcoming"
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {event.status}
                      </span>
                      <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {event.category}
                      </span>
                      {!event.is_published && (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          Draft (Unpublished)
                        </span>
                      )}
                      {isStaffOrAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                          <KeyRound className="h-3 w-3 text-amber-600" />
                          PIN: {event.kiosk_pin}
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-bold text-indigo-950">
                      {event.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                        {formatEventDateRange(event.start_date, event.end_date)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {event.venue}
                      </span>
                    </div>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-center sm:shrink-0">
                    <div>
                      <p className="text-[11px] text-slate-500">Registered</p>
                      <p className="text-base font-bold text-indigo-950">
                        {event.registered_count}
                        <span className="text-xs font-normal text-slate-400">
                          /{event.capacity}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Checked In</p>
                      <p className="text-base font-bold text-emerald-700">
                        {event.checked_in_count}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Turnout</p>
                      <p className="text-base font-bold text-amber-700">
                        {rate}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap gap-2">
                    {isStaffOrAdmin && (
                      <Link
                        href={`/kiosk/${event.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-500"
                      >
                        <Tablet className="h-3.5 w-3.5" />
                        Launch Tablet Kiosk
                      </Link>
                    )}

                    <Link
                      href={`/admin/events/${event.id}/participants`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Database className="h-3.5 w-3.5 text-indigo-600" />
                      Participant Database
                    </Link>

                    <Link
                      href={`/admin/events/${event.id}/report`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                      Event Report
                    </Link>

                    <Link
                      href={`/admin/events/${event.id}/qr`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <QrCode className="h-3.5 w-3.5 text-indigo-600" />
                      Print QR Poster
                    </Link>

                    <Link
                      href={`/admin/events/${event.id}/qr?mode=checkin`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Onsite Check-In QR
                    </Link>

                    {isStaffOrAdmin && (
                      <Link
                        href={`/admin/events/${event.id}/messaging`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <MessageSquareHeart className="h-3.5 w-3.5 text-amber-600" />
                        Send Thank You SMS
                      </Link>
                    )}

                    <Link
                      href={`/events/${event.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-indigo-950"
                    >
                      Public URL
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {isStaffOrAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(event)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === event.id}
                        onClick={() => handleDelete(event)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        {deletingId === event.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-indigo-950">
                {editingId ? "Edit Event & SMS Templates" : "Create New Event"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="mt-5 max-h-[75vh] space-y-4 overflow-y-auto pr-1"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Event Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (!slugEdited) setSlug(slugify(val));
                    }}
                    placeholder="e.g. Accra Executive Tech Summit 2026"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="accra-tech-summit-2026"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as EventCategory)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Venue *
                  </label>
                  <input
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Kempinski Hotel Gold Coast City, Accra"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Start Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    End Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Capacity *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value) || 1)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Kiosk Staff PIN (4–6 digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    pattern="[0-9]{4,6}"
                    value={kioskPin}
                    onChange={(e) =>
                      setKioskPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Status *
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EventStatus)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm capitalize focus:border-indigo-500 focus:bg-white focus:outline-none"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Event Picture / Flyer (visible on Home, Events &amp; Registration Page)
                  </label>

                  <div className="mt-1.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                    {bannerUrl ? (
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <div className="relative h-28 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 sm:w-44">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={bannerUrl}
                            alt="Event cover preview"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-1 flex-col gap-2">
                          <p className="text-xs font-semibold text-emerald-700">
                            Picture attached and ready for attendees
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                              <Upload className="h-3.5 w-3.5" />
                              {uploadingBanner ? "Uploading..." : "Change Picture"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                disabled={uploadingBanner}
                                onChange={handleBannerUpload}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => setBannerUrl("")}
                              className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 py-3 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                          {uploadingBanner ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <ImagePlus className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-indigo-950">
                            {uploadingBanner
                              ? "Uploading event picture..."
                              : "Click to upload an event flyer or cover photo"}
                          </span>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            PNG, JPG, WebP, or GIF up to 5 MB
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={uploadingBanner}
                          onChange={handleBannerUpload}
                          className="hidden"
                        />
                      </label>
                    )}

                    <div className="mt-3 border-t border-slate-200/80 pt-3">
                      <input
                        type="url"
                        value={bannerUrl}
                        onChange={(e) => setBannerUrl(e.target.value)}
                        placeholder="Or paste an external image URL (https://...)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                      className="h-4 w-4 rounded accent-indigo-700"
                    />
                    Publish event on public /events directory
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Online Registration Confirmation SMS Template
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Placeholders: {"{name}"}, {"{event_name}"},{" "}
                    {"{ticket_code}"}
                  </p>
                  <textarea
                    rows={2}
                    required
                    value={registrationSmsTemplate}
                    onChange={(e) => setRegistrationSmsTemplate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Check-In Welcome SMS Template
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={welcomeSmsTemplate}
                    onChange={(e) => setWelcomeSmsTemplate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Post-Event Thank You SMS Template
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={thankYouSmsTemplate}
                    onChange={(e) => setThankYouSmsTemplate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingBanner}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-900 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? "Save Changes" : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
