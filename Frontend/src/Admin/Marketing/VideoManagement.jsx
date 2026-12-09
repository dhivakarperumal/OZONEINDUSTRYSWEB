import { useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  ChevronDown,
  Edit3,
  Film,
  LayoutGrid,
  List,
  LoaderCircle,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Slash,
  Sparkles,
  Trash2,
  UploadCloud,
  Video,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api, { getBackendAssetUrl } from "../../api";
import useAdminCachedList from "../useAdminCachedList";

const getYoutubeId = (value) => {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0];
    if (url.searchParams.get("v")) return url.searchParams.get("v");
    const parts = url.pathname.split("/").filter(Boolean);
    return parts[0] === "shorts" || parts[0] === "embed" ? parts[1] : value;
  } catch {
    return value.trim();
  }
};

const resolveMediaUrl = (url) => getBackendAssetUrl(url);

function VideoPreviewModal({ video, onClose, onEdit }) {
  const isYoutube = video.type === "youtube";
  const youtubeId = isYoutube ? getYoutubeId(video.videoId || video.video_id) : "";
  const mediaSrc = !isYoutube ? resolveMediaUrl(video.videoId || video.video_id) : "";

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-preview-title"
        className="w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-3.5 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              {isYoutube ? "YouTube" : "Uploaded"}
            </span>
            <h2 id="video-preview-title" className="truncate text-sm font-extrabold sm:text-base">
              {video.title || "Showcase Video"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video preview"
            className="shrink-0 rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="aspect-video w-full bg-slate-950">
          {isYoutube && youtubeId ? (
            <iframe
              title={video.title || "YouTube preview"}
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          ) : mediaSrc ? (
            <video src={mediaSrc} controls autoPlay className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-slate-400">
              <Video className="h-12 w-12" />
              <p className="mt-2 text-sm font-semibold">Video source unavailable</p>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3.5 sm:px-6">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
              video.active === false
                ? "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                video.active === false ? "bg-slate-400" : "bg-emerald-500"
              }`}
            />
            {video.active === false ? "Inactive" : "Active"}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(video);
              }}
              aria-label={`Edit ${video.title}`}
              title={`Edit ${video.title}`}
              className="rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] p-2.5 text-white shadow-sm transition hover:shadow-md"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}

const VideoManagement = () => {
  const {
    data: videos,
    loading,
    refreshing,
    refresh: fetchVideos,
    error: loadError,
  } = useAdminCachedList(
    "admin:videos",
    async () => {
      const response = await api.get("/videos/manage");
      if (!Array.isArray(response.data)) {
        throw new Error("The server returned invalid video data.");
      }
      return response.data;
    },
    [],
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewVideo, setPreviewVideo] = useState(null);
  const [currentVideo, setCurrentVideo] = useState({
    title: "",
    videoId: "",
    thumbnail: "",
    type: "youtube",
    active: true,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [thumbUploading, setThumbUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleDelete = async (id) => {
    if (refreshing) return;
    if (!window.confirm("Are you sure you want to delete this video?")) return;
    try {
      await api.delete(`/videos/${id}`);
      await fetchVideos();
      toast.success("Video deleted successfully");
    } catch (error) {
      console.error("Error deleting video:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to delete video");
    }
  };

  const handleOpenModal = (
    video = { title: "", videoId: "", thumbnail: "", type: "youtube", active: true },
  ) => {
    if (refreshing) return;
    setCurrentVideo({
      active: true,
      ...video,
      videoId: video.videoId || video.video_id || "",
    });
    setIsEditing(Boolean(video.id));
    setIsModalOpen(true);
  };

  const handleFileUpload = async (e) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!["video/mp4", "video/quicktime", "video/webm"].includes(file.type)) {
      toast.error("Choose an MP4, MOV, or WEBM video.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File is too large! Max 50MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("video", file);
      const response = await api.post("/videos/upload", formData);
      setCurrentVideo((previous) => ({
        ...previous,
        videoId: response.data.url,
        type: "custom",
      }));
      toast.success("Video uploaded successfully!");
    } catch (error) {
      console.error("Video upload failed:", error);
      toast.error(error.response?.data?.message || error.message || "Video upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleThumbnailUpload = async (e) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Choose a PNG, JPG, or WEBP thumbnail.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Thumbnail too large! Max 2MB.");
      return;
    }

    setThumbUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post("/videos/upload-thumbnail", formData);
      setCurrentVideo((previous) => ({ ...previous, thumbnail: response.data.url }));
      toast.success("Thumbnail ready!");
    } catch (error) {
      console.error("Thumbnail upload failed:", error);
      toast.error(error.response?.data?.message || error.message || "Thumbnail upload failed");
    } finally {
      setThumbUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (refreshing) return;
    setSaving(true);
    try {
      const videoPayload = {
        title: currentVideo.title.trim(),
        videoId: currentVideo.videoId,
        thumbnail: currentVideo.thumbnail,
        type: currentVideo.type,
        active: currentVideo.active,
      };
      if (isEditing) {
        await api.put(`/videos/${currentVideo.id}`, videoPayload);
      } else {
        await api.post("/videos", videoPayload);
      }
      setIsModalOpen(false);
      await fetchVideos();
      toast.success(isEditing ? "Video updated successfully" : "Video added successfully");
    } catch (error) {
      console.error("Error saving video:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to save video");
    } finally {
      setSaving(false);
    }
  };

  const filteredVideos = videos.filter((video) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      (video.title || "").toLowerCase().includes(query) ||
      (video.videoId || video.video_id || "").toLowerCase().includes(query);
    const matchesSource = sourceFilter === "All" || video.type === sourceFilter;
    const isActive = video.active !== false;
    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Active" && isActive) ||
      (statusFilter === "Inactive" && !isActive);

    return matchesSearch && matchesSource && matchesStatus;
  });

  const totalVideos = videos.length;
  const activeVideos = videos.filter((video) => video.active !== false).length;
  const inactiveVideos = videos.filter((video) => video.active === false).length;
  const hasFilters = Boolean(
    searchTerm.trim() || sourceFilter !== "All" || statusFilter !== "All",
  );

  const resetFilters = () => {
    setSearchTerm("");
    setSourceFilter("All");
    setStatusFilter("All");
  };

  const summaryCards = [
    {
      label: "Total Videos",
      value: totalVideos.toLocaleString(),
      subtitle: `${filteredVideos.length} matching current view`,
      badge: "Media Library",
      filterValue: "All",
      icon: Film,
      cardBg: "from-[#081A59] via-[#102E7A] to-[#1D4ED8] border-[#38B6FF]/30 shadow-blue-950/20",
      glowClass: "bg-[#38B6FF]/35",
      dotClass: "bg-[#38B6FF]",
    },
    {
      label: "Active Videos",
      value: activeVideos.toLocaleString(),
      subtitle: "Visible in website showcase",
      badge: "Live",
      filterValue: "Active",
      icon: CheckCircle2,
      cardBg: "from-[#064E3B] via-[#047857] to-[#08C98B] border-emerald-300/30 shadow-emerald-950/20",
      glowClass: "bg-emerald-200/30",
      dotClass: "bg-[#6EE7B7]",
    },
    {
      label: "Inactive Videos",
      value: inactiveVideos.toLocaleString(),
      subtitle: "Currently hidden from showcase",
      badge: "Hidden",
      filterValue: "Inactive",
      icon: Slash,
      cardBg: "from-[#1E293B] via-[#334155] to-[#475569] border-slate-300/25 shadow-slate-950/20",
      glowClass: "bg-slate-300/20",
      dotClass: "bg-slate-300",
    },
  ];

  const renderThumb = (video) => {
    if (video.thumbnail) {
      return (
        <img
          src={resolveMediaUrl(video.thumbnail)}
          alt={video.title || "Video thumbnail"}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/logo1.jpeg";
          }}
        />
      );
    }
    if (video.type === "youtube") {
      return (
        <img
          src={`https://img.youtube.com/vi/${getYoutubeId(video.videoId || video.video_id)}/hqdefault.jpg`}
          alt={video.title || "YouTube thumbnail"}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/logo1.jpeg";
          }}
        />
      );
    }
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-200 text-slate-400">
        <Video className="h-6 w-6" />
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Hero Banner */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#061844] via-[#082558] to-[#0A5253] p-6 text-white shadow-[0_18px_45px_rgba(8,26,89,0.16)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 -z-10 h-56 w-56 rounded-full bg-[#38B6FF]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 -z-10 h-56 w-56 rounded-full bg-[#08C98B]/20 blur-3xl"
        />

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Marketing Studio
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Showcase Video Management
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-blue-100/80">
              Add, organize, and preview YouTube links or uploaded installation videos for Ozone Enterprises.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void fetchVideos()}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-lg shadow-emerald-950/25 transition hover:-translate-y-0.5 hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Add New Video</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rich Gradient Summary Cards */}
      <section aria-label="Video summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.filterValue;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatusFilter(card.filterValue)}
              className={`group relative isolate flex flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${card.cardBg} p-5 text-left text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                isSelected ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#F4F7FB]" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-8 -top-8 -z-10 h-28 w-28 rounded-full blur-2xl ${card.glowClass}`}
              />
              <Icon
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 right-3 -z-10 h-20 w-20 text-white/[0.08] transition-transform duration-300 group-hover:scale-110"
              />

              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white shadow-inner backdrop-blur-md">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white">
                  <span className={`h-1.5 w-1.5 rounded-full ${card.dotClass}`} />
                  {card.badge}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/75">
                  {card.label}
                </p>
                <p className="mt-1 text-3xl font-black tracking-tight text-white tabular-nums">
                  {card.value}
                </p>
                <p className="mt-1 text-xs font-medium text-white/75">{card.subtitle}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Standalone Filter & Search Bar */}
      <section
        aria-label="Search and filter videos"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] lg:flex-row lg:items-center lg:justify-between"
      >
        {/* Left: Search */}
        <label className="relative block w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search videos by title or ID..."
            aria-label="Search videos by title"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {/* Right: Source, Status, Reset & View Switch */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          {/* Source Select */}
          <label className="relative block">
            <span className="sr-only">Filter by source</span>
            <select
              value={sourceFilter}
              onChange={(event) => setSourceFilter(event.target.value)}
              aria-label="Filter by source"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="All">All Sources</option>
              <option value="youtube">YouTube</option>
              <option value="custom">Uploaded File</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* Status Select */}
          <label className="relative block">
            <span className="sr-only">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
              className="appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-3 pr-8 text-xs font-bold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </label>

          {/* View Switch */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table mode"
              title="Table mode"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "table"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("card")}
              aria-label="Card mode"
              title="Card mode"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "card"
                  ? "bg-white text-[#081A59] shadow-xs"
                  : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <ShieldAlert className="h-5 w-5 text-rose-500" />
            <span>
              {loadError.response?.data?.message || loadError.message || "Failed to load videos."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void fetchVideos()}
            className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content */}
      {loading && videos.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white text-sm font-semibold text-slate-500">
          <LoaderCircle className="h-7 w-7 animate-spin text-[#08C98B]" />
          <span>Loading videos...</span>
        </div>
      ) : filteredVideos.length === 0 ? (
        <section className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Video className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-base font-bold text-[#081A59]">
            {hasFilters ? "No matching videos" : "No showcase videos yet"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            {hasFilters
              ? "Try adjusting your search or resetting the source/status filters."
              : "Add a YouTube link or upload an installation video to showcase your projects."}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Reset filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#08C98B] px-5 py-2.5 text-sm font-bold text-[#04241C] shadow-md transition hover:bg-[#34D399]"
            >
              <Plus className="h-4 w-4" />
              Add New Video
            </button>
          )}
        </section>
      ) : viewMode === "table" ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#08C98B]/40 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  <th className="w-16 px-4 py-4 text-center text-white">S No</th>
                  <th className="px-4 py-4 text-white">Preview</th>
                  <th className="px-4 py-4 text-white">Title</th>
                  <th className="px-4 py-4">Source</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-5 py-4 text-right text-white">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVideos.map((video, index) => {
                  const isActive = video.active !== false;
                  return (
                    <tr key={video.id} className="group transition hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3.5 text-center text-xs font-bold text-slate-500 tabular-nums">
                        {index + 1}
                      </td>

                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => setPreviewVideo(video)}
                          aria-label={`Play ${video.title}`}
                          className="relative h-14 w-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-2xs"
                        >
                          {renderThumb(video)}
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-950/30 transition group-hover:bg-slate-950/45">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#081A59] shadow">
                              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                            </span>
                          </span>
                        </button>
                      </td>

                      <td className="max-w-xs px-4 py-3.5">
                        <p className="truncate text-sm font-bold text-[#081A59]">
                          {video.title || "Untitled Video"}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-emerald-700">
                          {video.businessCode || `Record #${video.id}`}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              video.type === "youtube"
                                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80"
                                : "bg-sky-50 text-[#081A59] ring-1 ring-sky-200/80"
                            }`}
                          >
                            {video.type === "youtube" ? (
                              <Video className="h-3 w-3" />
                            ) : (
                              <Film className="h-3 w-3" />
                            )}
                            {video.type}
                          </span>
                          <span className="max-w-[160px] truncate font-mono text-[11px] text-slate-400">
                            {video.type === "youtube"
                              ? video.videoId || video.video_id
                              : "Uploaded File"}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                              : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewVideo(video)}
                            title="Play preview"
                            aria-label={`Play ${video.title}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                          >
                            <Play className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={refreshing}
                            onClick={() => handleOpenModal(video)}
                            aria-label={`Edit ${video.title}`}
                            title={`Edit ${video.title}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={refreshing}
                            onClick={() => handleDelete(video.id)}
                            aria-label={`Delete ${video.title}`}
                            title="Delete"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section
          aria-label="Video showcase cards"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {filteredVideos.map((video, index) => {
            const isActive = video.active !== false;
            return (
              <article
                key={video.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(video)}
                    className="relative block h-44 w-full overflow-hidden bg-slate-100 text-left"
                  >
                    {renderThumb(video)}
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-950/25 transition group-hover:bg-slate-950/40">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#081A59] shadow-lg transition group-hover:scale-110">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </span>
                    <span className="absolute left-3 top-3 rounded-lg bg-slate-950/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md tabular-nums">
                      S No. {index + 1}
                    </span>
                    <span
                      className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow ${
                        isActive
                          ? "bg-emerald-400 text-emerald-950"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {isActive ? "Active" : "Inactive"}
                    </span>
                  </button>

                  <div className="p-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        video.type === "youtube"
                          ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80"
                          : "bg-sky-50 text-[#081A59] ring-1 ring-sky-200/80"
                      }`}
                    >
                      {video.type}
                    </span>
                    <h3 className="mt-2 truncate text-base font-extrabold text-[#081A59]">
                      {video.title || "Untitled Video"}
                    </h3>
                    <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                      {video.type === "youtube"
                        ? video.videoId || video.video_id
                        : "Uploaded Video File"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(video)}
                    aria-label={`Play ${video.title}`}
                    title={`Play ${video.title}`}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#081A59]"
                  >
                    <Play className="h-4 w-4 text-[#38B6FF]" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={refreshing}
                      onClick={() => handleOpenModal(video)}
                      aria-label={`Edit ${video.title}`}
                      title={`Edit ${video.title}`}
                      className="rounded-lg bg-[#081A59] p-1.5 text-white transition hover:bg-[#102E7A] disabled:opacity-50"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={refreshing}
                      onClick={() => handleDelete(video.id)}
                      aria-label={`Delete ${video.title}`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {previewVideo &&
        createPortal(
          <VideoPreviewModal
            video={previewVideo}
            onClose={() => setPreviewVideo(null)}
            onEdit={(video) => handleOpenModal(video)}
          />,
          document.body,
        )}

      {/* Add/Edit Modal */}
      {isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving && !uploading && !thumbUploading) {
                setIsModalOpen(false);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="video-modal-title"
              className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#061844] via-[#082558] to-[#0A5253] px-5 py-4 text-white sm:px-7">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-md">
                    <Video className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                      <Sparkles className="h-3 w-3" />
                      Media Studio
                    </p>
                    <h3 id="video-modal-title" className="mt-0.5 text-lg font-extrabold sm:text-xl">
                      {isEditing ? "Edit Showcase Video" : "Add Showcase Video"}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close video modal"
                  className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/80 transition hover:bg-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
                  {/* Title */}
                  <div>
                    <label
                      htmlFor="video-title-input"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Video Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="video-title-input"
                      type="text"
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                      placeholder="e.g. Balcony Pleated Mosquito Screen Fitment"
                      value={currentVideo.title}
                      onChange={(e) =>
                        setCurrentVideo({ ...currentVideo, title: e.target.value })
                      }
                    />
                  </div>

                  {/* Cover Thumbnail */}
                  <div>
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Cover Thumbnail (Optional)
                    </span>
                    <div className="group relative">
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleThumbnailUpload}
                        disabled={thumbUploading}
                        className="absolute inset-0 z-10 cursor-pointer opacity-0"
                      />
                      <div
                        className={`flex items-center gap-4 rounded-2xl border-2 border-dashed p-3.5 transition ${
                          currentVideo.thumbnail
                            ? "border-[#08C98B]/50 bg-emerald-50/40"
                            : "border-slate-300 bg-slate-50/70 group-hover:border-[#08C98B]"
                        }`}
                      >
                        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                          {currentVideo.thumbnail ? (
                            <img
                              src={resolveMediaUrl(currentVideo.thumbnail)}
                              className="h-full w-full object-cover"
                              alt="Thumbnail preview"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <UploadCloud className="h-6 w-6" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#081A59]">
                            {currentVideo.thumbnail ? "Replace Thumbnail" : "Upload Custom Cover"}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                            PNG, JPG, or WEBP · Max 2 MB
                          </p>
                        </div>
                        {thumbUploading && (
                          <LoaderCircle className="h-5 w-5 animate-spin text-[#08C98B]" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Video Source Toggle & Status */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Video Source
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentVideo({
                              ...currentVideo,
                              type: "youtube",
                              videoId:
                                isEditing && currentVideo.type === "youtube"
                                  ? currentVideo.videoId
                                  : "",
                            })
                          }
                          className={`rounded-lg py-2 text-xs font-bold transition ${
                            currentVideo.type === "youtube"
                              ? "bg-[#081A59] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#081A59]"
                          }`}
                        >
                          YouTube
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentVideo({
                              ...currentVideo,
                              type: "custom",
                              videoId:
                                isEditing && currentVideo.type === "custom"
                                  ? currentVideo.videoId
                                  : "",
                            })
                          }
                          className={`rounded-lg py-2 text-xs font-bold transition ${
                            currentVideo.type === "custom"
                              ? "bg-[#081A59] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#081A59]"
                          }`}
                        >
                          Upload File
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="video-status-select"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        Showcase Status
                      </label>
                      <div className="relative">
                        <select
                          id="video-status-select"
                          value={currentVideo.active === false ? "inactive" : "active"}
                          onChange={(event) =>
                            setCurrentVideo({
                              ...currentVideo,
                              active: event.target.value === "active",
                            })
                          }
                          className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-3.5 pr-9 text-sm font-semibold text-slate-700 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        >
                          <option value="active">Active — visible</option>
                          <option value="inactive">Inactive — hidden</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Source Field */}
                  {currentVideo.type === "youtube" ? (
                    <div>
                      <label
                        htmlFor="youtube-id-input"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500"
                      >
                        YouTube URL or Video ID <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="youtube-id-input"
                        type="text"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 font-mono text-sm font-medium text-slate-800 outline-none transition focus:border-[#08C98B] focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                        placeholder="e.g. https://youtu.be/tgbNymZ7vqY or tgbNymZ7vqY"
                        value={currentVideo.videoId}
                        onChange={(e) =>
                          setCurrentVideo({ ...currentVideo, videoId: e.target.value })
                        }
                      />
                      {currentVideo.videoId && !currentVideo.thumbnail && (
                        <div className="mt-3 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/60 p-3">
                          <img
                            src={`https://img.youtube.com/vi/${getYoutubeId(currentVideo.videoId)}/hqdefault.jpg`}
                            alt="YouTube preview"
                            className="h-12 w-20 rounded-lg object-cover"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "/logo1.jpeg";
                            }}
                          />
                          <p className="text-xs font-semibold text-rose-700">
                            YouTube thumbnail detected automatically (unless you upload a custom cover).
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Video File <span className="text-rose-500">*</span>
                      </span>
                      <div
                        className={`group relative rounded-2xl border-2 border-dashed p-6 transition ${
                          currentVideo.videoId && currentVideo.type === "custom"
                            ? "border-[#08C98B] bg-emerald-50/40"
                            : "border-slate-300 bg-slate-50/70 hover:border-[#08C98B]"
                        }`}
                      >
                        <input
                          type="file"
                          accept="video/mp4,video/quicktime,video/webm"
                          onChange={handleFileUpload}
                          disabled={uploading}
                          className="absolute inset-0 z-10 cursor-pointer opacity-0"
                        />
                        <div className="flex flex-col items-center justify-center space-y-2 text-center">
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl transition ${
                              currentVideo.videoId && currentVideo.type === "custom"
                                ? "bg-[#08C98B] text-[#04241C]"
                                : "bg-white text-slate-400 shadow-xs"
                            }`}
                          >
                            {uploading ? (
                              <LoaderCircle className="h-6 w-6 animate-spin" />
                            ) : (
                              <UploadCloud className="h-6 w-6" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#081A59]">
                              {currentVideo.videoId && currentVideo.type === "custom"
                                ? "Replace Video File"
                                : "Click to Upload Video"}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                              MP4, MOV, or WEBM · Max 50 MB
                            </p>
                          </div>
                        </div>
                      </div>
                      {currentVideo.videoId && currentVideo.type === "custom" && (
                        <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#08C98B] text-[#04241C]">
                            <Play className="h-4 w-4 fill-current" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-emerald-800">
                              Video Ready for Showcase
                            </p>
                            <p className="truncate font-mono text-[10px] text-emerald-700/80">
                              {currentVideo.videoId}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <footer className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-7">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={saving || uploading || thumbUploading}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading || thumbUploading || saving || !currentVideo.videoId}
                    className="rounded-xl bg-gradient-to-r from-[#081A59] to-[#0B3B8C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {uploading || thumbUploading || saving
                      ? "Processing..."
                      : isEditing
                        ? "Save Changes"
                        : "Add Video"}
                  </button>
                </footer>
              </form>
            </section>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default VideoManagement;
