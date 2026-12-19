import { useState, useEffect } from "react";
import { Plus, Lightbulb, AlertCircle } from "lucide-react";
import FoodSuggestion from "../components/FoodSuggestion";
import { CardSkeleton } from "../components/LoadingSkeleton";
import { suggestionsApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import MediaPicker from "../components/MediaPicker";

const categories = ["Breakfast", "Lunch", "Snacks", "Dinner", "Special Meal"];

export default function Suggestions() {
  const { user } = useAuth();
  const toast = useToast();

  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [votingIds, setVotingIds] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", category: categories[2], dietary: "Veg", description: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [media, setMedia] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await suggestionsApi.list();
        if (res?.data) {
          setSuggestions(res.data);
        } else {
          setLoadError("Unable to load suggestions.");
        }
      } catch (err) {
        setLoadError(err?.message || "Failed to connect to server.");
      } finally {
        setLoading(false);
      }
    };

    fetchSuggestions();
  }, []);

  const handleVote = async (id) => {
    if (!user) {
      toast.warning("Please log in to upvote suggestions.");
      return;
    }

    if (votingIds.includes(id)) return;
    setVotingIds((prev) => [...prev, id]);
    try {
      const res = await suggestionsApi.vote(id);
      if (res?.data) {
        setSuggestions((prev) =>
          prev.map((item) => (item.id === id || item._id === id ? res.data : item))
        );
        toast.success(res.message || "Vote recorded!");
      }
    } catch (err) {
      toast.error(err?.message || "Failed to record vote. Make sure you are logged in and backend is running.");
    } finally {
      setVotingIds((prev) => prev.filter((votingId) => votingId !== id));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setError("Please enter a title and description for your food suggestion.");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, value));
      media.forEach((file) => payload.append("media", file));
      setUploadProgress(media.length ? 0 : null);
      const res = await suggestionsApi.submit(payload, {
        onUploadProgress: (event) => {
          if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100));
        },
      });
      if (res?.data) {
        setSuggestions((prev) => [res.data, ...prev]);
        toast.success(res.message || "Food suggestion submitted for community voting!");
        setForm({ title: "", category: categories[2], dietary: "Veg", description: "" });
        setMedia([]);
        setUploadProgress(null);
        setShowForm(false);
      }
    } catch (err) {
      const msg = err?.message || "Failed to submit suggestion to server. Please check backend connection.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const sorted = [...suggestions].sort((a, b) => (b.upvoteCount ?? b.votes ?? 0) - (a.upvoteCount ?? a.votes ?? 0));
  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
            <Lightbulb size={14} className="text-amber-600" />
            <span>Community Menu Polling</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-ink-primary pt-1">Food Suggestions</h1>
          <p className="text-sm text-ink-secondary">
            Propose new dishes you want added to the mess menu and upvote top student ideas.
          </p>
        </div>

        <button onClick={() => setShowForm((s) => !s)} className="btn-primary shadow-md self-start md:self-auto">
          <Plus size={18} />
          <span>Suggest New Food</span>
        </button>
      </div>

      {/* Suggestion Form Modal */}
      {showForm && (
        <form onSubmit={submit} className="card space-y-4 border-2 border-primary/30 bg-white shadow-xl animate-slide-up">
          <h2 className="text-lg font-bold font-display text-ink-primary border-b border-border/70 pb-2">
            Submit Food Dish Suggestion
          </h2>

          <div>
            <label className="text-xs font-bold block mb-1">Dish Name *</label>
            <input
              type="text"
              required
              maxLength={100}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary"
              placeholder="e.g. Pav Bhaji / Cold Coffee / Paneer Kathi Roll"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold block mb-1">Meal Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-surface-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold block mb-1">Dietary Preference *</label>
              <select
                value={form.dietary}
                onChange={(e) => setForm({ ...form, dietary: e.target.value })}
                className="w-full bg-surface-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
              >
                {["Veg", "Non-Veg", "Jain", "Special"].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold block mb-1">Why should this be added? *</label>
            <textarea
              required
              maxLength={500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full bg-surface-muted/40 border border-border rounded-xl p-3 text-sm focus:outline-none focus:border-primary"
              placeholder="Explain why students will love this dish and when it should be served..."
            />
          </div>

          <MediaPicker files={media} onChange={setMedia} uploadProgress={uploadProgress} disabled={submitting} />

          {error && <p className="text-xs font-bold text-danger">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline text-xs">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary text-xs shadow-md">
              <span>{submitting ? "Submitting..." : "Post Suggestion"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Suggestions Feed */}
      <div className="space-y-4">
        {loading ? (
          <>
            <CardSkeleton rows={2} />
            <CardSkeleton rows={2} />
          </>
        ) : loadError ? (
          <div className="card bg-rose-50/70 border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" />
            <span>{loadError}</span>
          </div>
        ) : sorted.length === 0 ? (
          <div className="card text-center py-12 space-y-2 bg-white">
            <Lightbulb size={36} className="mx-auto text-amber-500/80" />
            <p className="font-bold text-ink-primary text-sm">No food suggestions yet.</p>
            <p className="text-xs text-ink-secondary">Be the first student to suggest a new dish for the mess menu!</p>
          </div>
        ) : (
          sorted.map((s) => (
            <FoodSuggestion
              key={s.id || s._id}
              suggestion={s}
              onVote={handleVote}
              isVoting={votingIds.includes(s.id || s._id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
