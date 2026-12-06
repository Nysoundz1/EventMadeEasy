"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Images,
  Loader2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { cn, formatPortfolioDate, slugify } from "@/lib/utils";
import type { PortfolioEntryType, PortfolioItem } from "@/types/database";

const CATEGORY_PRESETS = [
  "Conference",
  "Corporate",
  "Congregational",
  "Workshop",
  "Social",
  "Digital Solutions",
  "Hardware & Kiosks",
];

const SERVICE_PRESETS = [
  "Online Registration",
  "Tablet Check-In Kiosks",
  "Automated Welcome SMS",
  "Digital QR Passes",
  "Hardware Rental & Stands",
  "Bulk CSV Guest Import",
  "Executive Report",
  "Thank-You SMS Campaign",
];

const MAX_GALLERY_PHOTOS = 6;
const MAX_IMPACT_HIGHLIGHTS = 6;
const MAX_SERVICES = 8;

async function uploadPortfolioMedia(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/admin/portfolio/upload", {
    method: "POST",
    body: formData,
  });
  const data = await res.json();

  if (!res.ok || !data.url) {
    throw new Error(data.error || "Could not upload image.");
  }

  return data.url as string;
}

function sortPortfolioItems(items: PortfolioItem[]): PortfolioItem[] {
  return [...items].sort((a, b) => {
    if (a.display_order !== b.display_order) {
      return a.display_order - b.display_order;
    }
    const aTime = a.event_date ? new Date(a.event_date).getTime() : 0;
    const bTime = b.event_date ? new Date(b.event_date).getTime() : 0;
    if (aTime !== bTime) return bTime - aTime;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

function buildApiPayloadFromItem(
  item: PortfolioItem,
  overrides: Partial<{
    isFeatured: boolean;
    isPublished: boolean;
  }>
) {
  return {
    entryType: item.entry_type,
    title: item.title,
    slug: item.slug,
    category: item.category,
    clientName: item.client_name,
    venue: item.venue,
    eventDate: item.event_date || "",
    summary: item.summary,
    story: item.story,
    impactHighlights: item.impact_highlights || [],
    servicesDelivered: item.services_delivered || [],
    coverImageUrl: item.cover_image_url || "",
    galleryUrls: item.gallery_urls || [],
    videoUrl: item.video_url || "",
    isFeatured: overrides.isFeatured ?? item.is_featured,
    isPublished: overrides.isPublished ?? item.is_published,
    displayOrder: item.display_order,
  };
}

export function PortfolioManagerClient({
  initialItems,
}: {
  initialItems: PortfolioItem[];
}) {
  const router = useRouter();

  const [items, setItems] = useState<PortfolioItem[]>(() =>
    sortPortfolioItems(initialItems)
  );
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | PortfolioEntryType>("all");

  // Modal & actions state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<PortfolioItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form fields
  const [entryType, setEntryType] = useState<PortfolioEntryType>("event");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [category, setCategory] = useState("Conference");
  const [clientName, setClientName] = useState("");
  const [venue, setVenue] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [summary, setSummary] = useState("");
  const [story, setStory] = useState("");
  const [impactHighlights, setImpactHighlights] = useState<string[]>([]);
  const [newHighlight, setNewHighlight] = useState("");
  const [servicesDelivered, setServicesDelivered] = useState<string[]>([]);
  const [newService, setNewService] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(0);

  const stats = useMemo(() => {
    let eventCount = 0;
    let portfolioCount = 0;
    let featuredCount = 0;
    for (const item of items) {
      if (item.entry_type === "event") eventCount += 1;
      else portfolioCount += 1;
      if (item.is_featured && item.is_published) featuredCount += 1;
    }
    return {
      total: items.length,
      eventCount,
      portfolioCount,
      featuredCount,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesType = typeFilter === "all" || item.entry_type === typeFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.client_name.toLowerCase().includes(q) ||
        item.venue.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [items, typeFilter, search]);

  function openCreateModal(defaultType: PortfolioEntryType = "event") {
    setEditingId(null);
    setEntryType(defaultType);
    setTitle("");
    setSlug("");
    setSlugEdited(false);
    setCategory(defaultType === "event" ? "Conference" : "Corporate");
    setClientName("");
    setVenue("");
    setEventDate(new Date().toISOString().slice(0, 10));
    setSummary("");
    setStory("");
    setImpactHighlights([]);
    setNewHighlight("");
    setServicesDelivered(["Online Registration", "Tablet Check-In Kiosks"]);
    setNewService("");
    setCoverImageUrl("");
    setGalleryUrls([]);
    setGalleryUrlInput("");
    setVideoUrl("");
    setIsFeatured(true);
    setIsPublished(true);
    setDisplayOrder(items.length + 1);
    setModalOpen(true);
  }

  function openEditModal(item: PortfolioItem) {
    setEditingId(item.id);
    setEntryType(item.entry_type);
    setTitle(item.title);
    setSlug(item.slug);
    setSlugEdited(true);
    setCategory(item.category);
    setClientName(item.client_name || "");
    setVenue(item.venue || "");
    setEventDate(item.event_date ? item.event_date.slice(0, 10) : "");
    setSummary(item.summary || "");
    setStory(item.story || "");
    setImpactHighlights(item.impact_highlights || []);
    setNewHighlight("");
    setServicesDelivered(item.services_delivered || []);
    setNewService("");
    setCoverImageUrl(item.cover_image_url || "");
    setGalleryUrls(item.gallery_urls || []);
    setGalleryUrlInput("");
    setVideoUrl(item.video_url || "");
    setIsFeatured(item.is_featured);
    setIsPublished(item.is_published);
    setDisplayOrder(item.display_order);
    setModalOpen(true);
  }

  function addHighlight() {
    const trimmed = newHighlight.trim();
    if (!trimmed) return;
    if (impactHighlights.length >= MAX_IMPACT_HIGHLIGHTS) {
      toast.error(`Maximum ${MAX_IMPACT_HIGHLIGHTS} impact highlights allowed.`);
      return;
    }
    if (!impactHighlights.includes(trimmed)) {
      setImpactHighlights((prev) => [...prev, trimmed]);
    }
    setNewHighlight("");
  }

  function toggleServicePreset(service: string) {
    if (servicesDelivered.includes(service)) {
      setServicesDelivered((prev) => prev.filter((s) => s !== service));
      return;
    }
    if (servicesDelivered.length >= MAX_SERVICES) {
      toast.error(`Maximum ${MAX_SERVICES} services allowed.`);
      return;
    }
    setServicesDelivered((prev) => [...prev, service]);
  }

  function addCustomService() {
    const trimmed = newService.trim();
    if (!trimmed) return;
    if (servicesDelivered.length >= MAX_SERVICES) {
      toast.error(`Maximum ${MAX_SERVICES} services allowed.`);
      return;
    }
    if (!servicesDelivered.includes(trimmed)) {
      setServicesDelivered((prev) => [...prev, trimmed]);
    }
    setNewService("");
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingCover(true);
    try {
      const url = await uploadPortfolioMedia(file);
      setCoverImageUrl(url);
      toast.success("Cover image uploaded.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not upload cover image."
      );
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (selected.length === 0) return;

    const remaining = MAX_GALLERY_PHOTOS - galleryUrls.length;
    if (remaining <= 0) {
      toast.error(`Maximum ${MAX_GALLERY_PHOTOS} gallery photos reached.`);
      return;
    }

    const filesToUpload = selected.slice(0, remaining);
    if (selected.length > remaining) {
      toast.info(`Uploading first ${remaining} photo(s) up to gallery limit.`);
    }

    setUploadingGallery(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of filesToUpload) {
        const url = await uploadPortfolioMedia(file);
        uploadedUrls.push(url);
      }
      setGalleryUrls((prev) => [...prev, ...uploadedUrls]);
      toast.success(`Uploaded ${uploadedUrls.length} gallery photo(s).`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not upload gallery photo."
      );
    } finally {
      setUploadingGallery(false);
    }
  }

  function addGalleryUrlManual() {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    if (galleryUrls.length >= MAX_GALLERY_PHOTOS) {
      toast.error(`Maximum ${MAX_GALLERY_PHOTOS} gallery photos allowed.`);
      return;
    }
    setGalleryUrls((prev) => [...prev, trimmed]);
    setGalleryUrlInput("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const payload = {
      entryType,
      title,
      slug: slug || slugify(title),
      category,
      clientName,
      venue,
      eventDate,
      summary,
      story,
      impactHighlights,
      servicesDelivered,
      coverImageUrl,
      galleryUrls,
      videoUrl,
      isFeatured,
      isPublished,
      displayOrder,
    };

    try {
      const endpoint = editingId
        ? `/api/admin/portfolio/${editingId}`
        : "/api/admin/portfolio";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Could not save portfolio entry.");
        return;
      }

      const savedItem = data.item as PortfolioItem;
      setItems((prev) =>
        sortPortfolioItems(
          editingId
            ? prev.map((it) => (it.id === editingId ? savedItem : it))
            : [savedItem, ...prev]
        )
      );
      toast.success(
        editingId ? "Portfolio entry updated!" : "Portfolio entry published!"
      );
      setModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Network error saving portfolio entry.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickToggle(
    item: PortfolioItem,
    field: "isFeatured" | "isPublished"
  ) {
    setTogglingId(item.id);
    const nextValue =
      field === "isFeatured" ? !item.is_featured : !item.is_published;

    try {
      const res = await fetch(`/api/admin/portfolio/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildApiPayloadFromItem(item, { [field]: nextValue })
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update status.");
        return;
      }

      const updated = data.item as PortfolioItem;
      setItems((prev) =>
        sortPortfolioItems(prev.map((it) => (it.id === item.id ? updated : it)))
      );
      toast.success(
        field === "isFeatured"
          ? updated.is_featured
            ? "Pinned to homepage showcase."
            : "Unpinned from homepage."
          : updated.is_published
            ? "Published to website."
            : "Moved to drafts."
      );
      router.refresh();
    } catch {
      toast.error("Network error updating item.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!itemToDelete) return;
    const target = itemToDelete;
    setDeletingId(target.id);

    try {
      const res = await fetch(`/api/admin/portfolio/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not delete portfolio item.");
        return;
      }

      setItems((prev) => prev.filter((it) => it.id !== target.id));
      toast.success(`Deleted "${target.title}".`);
      setItemToDelete(null);
      router.refresh();
    } catch {
      toast.error("Network error deleting portfolio item.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-950">
            Events Part Of &amp; Portfolio
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Showcase past events you powered, upload gallery photos and video
            highlights, and pin up to 4 items to the homepage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/portfolio"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Page
          </Link>
          <button
            type="button"
            onClick={() => openCreateModal("event")}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-900"
          >
            <Plus className="h-4 w-4" />
            Post Portfolio / Event
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Posts
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-950">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Events Been Part Of
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-950">
            {stats.eventCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Portfolio Projects
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-950">
            {stats.portfolioCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Featured on Homepage
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {Math.min(stats.featuredCount, 4)} / 4 active
          </p>
        </div>
      </div>

      {/* Starter Placeholder Callout */}
      <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
        <span className="font-semibold">Tip:</span> Any starter placeholder
        cards below can be edited directly with your real event photos, client
        names, metrics, and highlight links—or click{" "}
        <span className="font-semibold">Post Portfolio / Event</span> to add
        new entries. Only <span className="font-semibold">Admin</span> users can
        manage this section.
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { value: "all", label: "All Posts" },
              { value: "event", label: "Events Been Part Of" },
              { value: "portfolio", label: "Portfolio Projects" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setTypeFilter(tab.value)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                typeFilter === tab.value
                  ? "bg-indigo-950 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, client, venue..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Items List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            No matching portfolio entries found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Post a past event you powered or a portfolio case study to showcase
            your work.
          </p>
          <button
            type="button"
            onClick={() => openCreateModal("event")}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900"
          >
            <Plus className="h-3.5 w-3.5" />
            Post First Entry
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="relative">
                <EventBannerArtwork
                  title={item.title}
                  category={item.category}
                  bannerUrl={item.cover_image_url}
                  className="h-44"
                />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                    {item.entry_type === "event"
                      ? "Event Part Of"
                      : "Portfolio Project"}
                  </span>
                  {item.is_featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                      <Star className="h-3 w-3 fill-slate-950" />
                      Featured
                    </span>
                  )}
                </div>
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs",
                      item.is_published
                        ? "bg-emerald-500/90 text-white"
                        : "bg-slate-800/85 text-slate-200"
                    )}
                  >
                    {item.is_published ? "Published" : "Draft"}
                  </span>
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-slate-800">
                    #{item.display_order}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h2 className="text-lg font-bold text-indigo-950">
                    {item.title}
                  </h2>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    {item.client_name && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 text-indigo-600" />
                        {item.client_name}
                      </span>
                    )}
                    {item.venue && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {item.venue}
                      </span>
                    )}
                    {item.event_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-sky-600" />
                        {formatPortfolioDate(item.event_date)}
                      </span>
                    )}
                  </div>

                  {item.summary && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.summary}
                    </p>
                  )}

                  {item.impact_highlights && item.impact_highlights.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.impact_highlights.slice(0, 3).map((hl) => (
                        <span
                          key={hl}
                          className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                        >
                          {hl}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Images className="h-3.5 w-3.5 text-slate-400" />
                      {item.gallery_urls?.length ?? 0} gallery photo
                      {(item.gallery_urls?.length ?? 0) === 1 ? "" : "s"}
                    </span>
                    {item.video_url && (
                      <span className="inline-flex items-center gap-1 text-indigo-700">
                        <Video className="h-3.5 w-3.5" />
                        Video attached
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={togglingId === item.id}
                      onClick={() => handleQuickToggle(item, "isFeatured")}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition",
                        item.is_featured
                          ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      <Star
                        className={cn(
                          "h-3.5 w-3.5",
                          item.is_featured ? "fill-amber-500 text-amber-500" : ""
                        )}
                      />
                      {item.is_featured ? "Featured" : "Pin"}
                    </button>

                    <button
                      type="button"
                      disabled={togglingId === item.id}
                      onClick={() => handleQuickToggle(item, "isPublished")}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {item.is_published ? (
                        <>
                          <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          Published
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                          Draft
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.is_published && (
                      <Link
                        href={`/portfolio/${item.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => setItemToDelete(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Delete Portfolio Entry
                  </h2>
                  <p className="text-xs text-slate-500">
                    This permanently removes the post from your website.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => setItemToDelete(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/70 p-3.5 text-xs text-rose-900">
              Are you sure you want to delete{" "}
              <span className="font-semibold">{itemToDelete.title}</span>?
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => setItemToDelete(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingId ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Entry
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-indigo-950">
                  {editingId
                    ? "Edit Portfolio / Event Entry"
                    : "Post Event Been Part Of or Portfolio"}
                </h2>
                <p className="text-xs text-slate-500">
                  Add event details, metrics, cover photo, gallery photos, and
                  highlight video links.
                </p>
              </div>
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
              className="mt-5 max-h-[75vh] space-y-5 overflow-y-auto pr-1"
            >
              {/* Entry Type Switch */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Showcase Section *
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  {(
                    [
                      {
                        value: "event",
                        title: "Event We've Been Part Of",
                        hint: "Past conferences, church programs, summits",
                      },
                      {
                        value: "portfolio",
                        title: "Portfolio Project",
                        hint: "Flagship kiosk setups, bespoke portals, case studies",
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setEntryType(opt.value)}
                      className={cn(
                        "rounded-xl border p-3 text-left transition",
                        entryType === opt.value
                          ? "border-indigo-950 bg-indigo-50/70"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      )}
                    >
                      <p className="text-xs font-bold text-indigo-950">
                        {opt.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {opt.hint}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Title *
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
                    placeholder="e.g. Ghana Fintech & Payments Summit 2026"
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
                    placeholder="ghana-fintech-summit-2026"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    list="portfolio-category-presets"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Conference, Corporate, Digital Solutions..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                  <datalist id="portfolio-category-presets">
                    {CATEGORY_PRESETS.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Client / Organizer
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. West Africa Leadership Forum"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Venue / Location
                  </label>
                  <input
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="e.g. Kempinski Hotel, Accra"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Event / Project Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Display Order (lower shows first)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={displayOrder}
                    onChange={(e) =>
                      setDisplayOrder(Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Cover Photo */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Cover Photo
                    </p>
                    <p className="text-[11px] text-slate-500">
                      JPG, PNG, WebP, or GIF up to 5 MB (optional fallback
                      artwork shows if blank).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100">
                      {uploadingCover ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          Upload Cover
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="sr-only"
                        disabled={uploadingCover}
                        onChange={handleCoverUpload}
                      />
                    </label>
                    {coverImageUrl && (
                      <button
                        type="button"
                        onClick={() => setCoverImageUrl("")}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://... or use Upload Cover above"
                  className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />

                {coverImageUrl && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverImageUrl}
                      alt="Cover preview"
                      className="h-36 w-full object-cover"
                    />
                  </div>
                )}
              </div>

              {/* Gallery Photos (max 6) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Gallery Photos ({galleryUrls.length}/{MAX_GALLERY_PHOTOS})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Upload up to 6 event setup, booth, or crowd photos.
                    </p>
                  </div>
                  <label
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold",
                      galleryUrls.length >= MAX_GALLERY_PHOTOS
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                        : "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                    )}
                  >
                    {uploadingGallery ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Images className="h-3.5 w-3.5" />
                        Upload Gallery Photos
                      </>
                    )}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="sr-only"
                      disabled={
                        uploadingGallery ||
                        galleryUrls.length >= MAX_GALLERY_PHOTOS
                      }
                      onChange={handleGalleryUpload}
                    />
                  </label>
                </div>

                {galleryUrls.length < MAX_GALLERY_PHOTOS && (
                  <div className="mt-2.5 flex gap-2">
                    <input
                      type="url"
                      value={galleryUrlInput}
                      onChange={(e) => setGalleryUrlInput(e.target.value)}
                      placeholder="Or paste gallery image URL..."
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addGalleryUrlManual}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Add URL
                    </button>
                  </div>
                )}

                {galleryUrls.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                    {galleryUrls.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-900"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Gallery item ${idx + 1}`}
                          className="h-20 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryUrls((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={`Remove gallery image ${idx + 1}`}
                          className="absolute top-1 right-1 rounded-full bg-slate-950/80 p-1 text-white hover:bg-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Video Highlight URL */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Video Highlight / Reel URL (Optional)
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or Instagram/Vimeo reel URL"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  YouTube &amp; Vimeo URLs embed automatically on the detail
                  page; other reel links show a direct Watch Highlight card.
                </p>
              </div>

              {/* Summary & Story */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Card Summary (short teaser)
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="1-2 sentence overview shown on homepage & portfolio cards..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Story / Event Highlights
                </label>
                <textarea
                  rows={4}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  placeholder="Describe what your team handled, challenges solved, hardware/SMS workflow, and client feedback..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Impact Highlights */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Impact Highlights (up to {MAX_IMPACT_HIGHLIGHTS})
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addHighlight();
                      }
                    }}
                    placeholder="e.g. 950+ Guests Checked In"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addHighlight}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Add
                  </button>
                </div>
                {impactHighlights.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {impactHighlights.map((hl) => (
                      <span
                        key={hl}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                      >
                        <Sparkles className="h-3 w-3" />
                        {hl}
                        <button
                          type="button"
                          onClick={() =>
                            setImpactHighlights((prev) =>
                              prev.filter((item) => item !== hl)
                            )
                          }
                          aria-label={`Remove ${hl}`}
                          className="ml-0.5 text-emerald-700 hover:text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Services Delivered */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Services Delivered (up to {MAX_SERVICES})
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SERVICE_PRESETS.map((preset) => {
                    const selected = servicesDelivered.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => toggleServicePreset(preset)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
                          selected
                            ? "border-indigo-950 bg-indigo-950 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newService}
                    onChange={(e) => setNewService(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomService();
                      }
                    }}
                    placeholder="Add custom service tag..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addCustomService}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Add Tag
                  </button>
                </div>
              </div>

              {/* Publishing & Feature Switches */}
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-950"
                  />
                  Published on public site
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-amber-500"
                  />
                  Pin as Featured on Homepage (up to 4)
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-900 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? "Save Changes" : "Publish Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
