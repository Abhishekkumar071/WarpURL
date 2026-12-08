import { useState, useEffect } from "react";
import { X, Link2, Type, CalendarClock, Save } from "lucide-react";
import toast from "react-hot-toast";
import { urlAPI, extractShortSlug } from "../../api/client";
import Button from "./Button";

function toDateTimeLocal(isoString) {
  if (!isoString) return "";
  return isoString.slice(0, 16);
}

export default function EditLinkModal({ url, onClose, onUpdated }) {
  const shortCode = extractShortSlug(url?.shortUrl);
  const [title, setTitle] = useState(url?.title || "");
  const [originalUrl, setOriginalUrl] = useState(url?.originalUrl || "");
  const [expiresAt, setExpiresAt] = useState(toDateTimeLocal(url?.expiresAt));
  const [clearExpiration, setClearExpiration] = useState(false);
  const [active, setActive] = useState(url?.active ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const h = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedUrl = originalUrl.trim();
    if (!/^https?:\/\/.+/.test(trimmedUrl)) {
      toast.error("Destination URL must start with http:// or https://");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        originalUrl: trimmedUrl,
        active,
        clearExpiration,
        expiresAt: !clearExpiration && expiresAt ? `${expiresAt}:00` : null,
      };
      const { data } = await urlAPI.update(shortCode, payload);
      toast.success("Changes saved.");
      onUpdated(data);
      onClose();
    } catch (err) {
      if (!err?.isRateLimited) {
        toast.error(err.response?.data?.message || "Could not save changes");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(28, 25, 23, 0.45)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[22px] bg-white border border-paper-200 shadow-studio-modal overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-paper-200">
          <div>
            <h2 className="text-base font-bold text-ink-900">Edit short link</h2>
            <p className="text-xs font-mono-custom text-terracotta-600 mt-0.5">/{shortCode}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-ink-400 hover:bg-paper-100 hover:text-ink-900 transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          <div>
            <label className="label-xs">Title (optional)</label>
            <div className="input-wrap">
              <Type size={15} className="text-ink-400" />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="e.g. Autumn product release"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-xs">Destination URL</label>
            <div className="input-wrap">
              <Link2 size={15} className="text-ink-400" />
              <input
                type="url"
                value={originalUrl}
                onChange={(e) => setOriginalUrl(e.target.value)}
                required
                className="input-field"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="label-xs mb-0">Expiration date &amp; time</label>
              {url?.expiresAt && (
                <label className="flex items-center gap-1.5 text-xs text-ink-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clearExpiration}
                    onChange={(e) => setClearExpiration(e.target.checked)}
                    className="rounded border-paper-300 text-terracotta-600 focus:ring-terracotta-500"
                  />
                  Remove expiration
                </label>
              )}
            </div>
            <div className="input-wrap">
              <CalendarClock size={15} className="text-ink-400" />
              <input
                type="datetime-local"
                value={expiresAt}
                disabled={clearExpiration}
                onChange={(e) => {
                  setExpiresAt(e.target.value);
                  setClearExpiration(false);
                }}
                className="input-field disabled:opacity-50"
              />
            </div>
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between px-4 py-3 rounded-xl border border-paper-200 bg-paper-50/80">
            <div>
              <div className="text-sm font-semibold text-ink-900">Link routing</div>
              <div className="text-xs text-ink-500">
                {active ? "Visitors can open this link right away" : "Link is paused and shows unavailable"}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => setActive((a) => !a)}
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                active ? "bg-sage-600" : "bg-paper-300"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  active ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-paper-200">
            <Button type="button" variant="ghost" onClick={onClose} size="sm">
              Cancel
            </Button>
            <Button type="submit" loading={saving} size="sm">
              <Save size={14} /> Save changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
