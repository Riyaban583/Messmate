import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import {
  CalendarDays,
  Star,
  UtensilsCrossed,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Flame,
  Clock,
  ChevronRight,
  ThumbsUp,
  MapPin,
} from "lucide-react";
import Rating from "../components/Rating";
import StatusBadge from "../components/StatusBadge";
import { CardSkeleton } from "../components/LoadingSkeleton";
import { feedbackApi, menuApi, complaintsApi, suggestionsApi } from "../services/api";
import { formatDate } from "../utils/formatDate";

const MEAL_SLOTS = ["breakfast", "lunch", "snacks", "dinner"];

function getDefaultMealSlot() {
  const hour = new Date().getHours();
  if (hour >= 12 && hour < 17) return "lunch";
  if (hour >= 17 && hour < 20) return "snacks";
  if (hour >= 20 || hour < 5) return "dinner";
  return "breakfast";
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();

  const [activeMealSlot, setActiveMealSlot] = useState(getDefaultMealSlot);
  const [rating, setRating] = useState(5);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [submittedSlots, setSubmittedSlots] = useState({});

  const [todayMenu, setTodayMenu] = useState(null);
  const [myFeedbacks, setMyFeedbacks] = useState([]);
  const [myComplaints, setMyComplaints] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [votingIds, setVotingIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuError, setMenuError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      const [menuRes, fbRes, cmpRes, sugRes] = await Promise.allSettled([
        menuApi.today(),
        feedbackApi.mine(),
        complaintsApi.mine(),
        suggestionsApi.list(),
      ]);

      if (menuRes.status === "fulfilled" && menuRes.value?.data) {
        setTodayMenu(menuRes.value.data);
      } else {
        setMenuError("Unable to load today's menu from server.");
      }

      if (fbRes.status === "fulfilled" && fbRes.value?.data) {
        setMyFeedbacks(fbRes.value.data);
      }

      if (cmpRes.status === "fulfilled" && cmpRes.value?.data) {
        setMyComplaints(cmpRes.value.data);
      }

      if (sugRes.status === "fulfilled" && sugRes.value?.data) {
        setSuggestions(sugRes.value.data);
      }

      setLoading(false);
    };

    loadDashboard();
  }, []);

  const activeMealData =
    todayMenu?.meals?.[activeMealSlot] ||
    (Array.isArray(todayMenu?.meals)
      ? todayMenu.meals.find((m) => m.mealType === activeMealSlot)
      : null);

  const handleQuickRatingSubmit = async () => {
    if (!rating) return;
    setSubmittingRating(true);
    try {
      const res = await feedbackApi.submit({
        foodName: `Today's ${activeMealSlot.toUpperCase()} Meal`,
        mealType: activeMealSlot.toUpperCase(),
        rating,
        comment: `Rated today's ${activeMealSlot} service ${rating} stars.`,
      });
      if (res?.data) {
        setMyFeedbacks((prev) => [res.data, ...prev]);
      }
      setSubmittedSlots((prev) => ({ ...prev, [activeMealSlot]: true }));
      toast.success(`Rating of ${rating} stars saved.`);
    } catch (err) {
      toast.error(err?.message || "Failed to save rating.");
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleVote = async (id) => {
    if (votingIds.includes(id) || suggestions.some((item) => (item.id === id || item._id === id) && item.userVoted)) {
      return;
    }

    setVotingIds((prev) => [...prev, id]);
    try {
      const res = await suggestionsApi.vote(id);
      if (res?.data) {
        setSuggestions((prev) =>
          prev.map((item) => (item.id === id || item._id === id ? res.data : item))
        );
        toast.success(res.message || "Upvote recorded.");
      }
    } catch (err) {
      toast.error(err?.message || "Failed to record upvote.");
    } finally {
      setVotingIds((prev) => prev.filter((votingId) => votingId !== id));
    }
  };

  const topSuggestions = [...suggestions]
    .sort((a, b) => (b.upvoteCount ?? 0) - (a.upvoteCount ?? 0))
    .slice(0, 3);

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Personalized Greeting Banner */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-secondary bg-secondary-50 px-2.5 py-0.5 rounded-full border border-secondary-100">
              Hostel Dining Portal
            </span>
            <span className="text-xs font-medium text-ink-muted flex items-center gap-1">
              <Clock size={12} />
              {todayMenu?.day || new Date().toLocaleDateString("en-US", { weekday: "long" })} •{" "}
              {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            {user?.roomNumber && (
              <span className="text-xs font-medium text-ink-muted flex items-center gap-1">
                <MapPin size={12} />
                Room {user.roomNumber}
              </span>
            )}
          </div>
          <h1 className="text-h1 pt-0.5">
            {getGreeting()}, {user?.name || "Student"}
          </h1>
          <p className="text-body-sm">
            Review today&apos;s published mess menu, submit meal ratings, and track your tickets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <Link to="/menu" className="btn-outline text-xs">
            <UtensilsCrossed size={14} />
            <span>Today&apos;s Menu</span>
          </Link>
          <Link to="/weekly-menu" className="btn-primary text-xs">
            <CalendarDays size={14} />
            <span>Weekly Schedule</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Today's Menu with Meal Slot Tabs */}
      {loading ? (
        <CardSkeleton rows={3} />
      ) : menuError ? (
        <div className="card bg-rose-50/70 border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2.5">
          <AlertCircle size={18} className="shrink-0" />
          <span>{menuError}</span>
        </div>
      ) : (
        <div className="card space-y-4 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-3.5">
            <div>
              <h2 className="text-h2">Today&apos;s Mess Menu ({todayMenu?.day || "Today"})</h2>
              <p className="text-caption mt-0.5">
                {activeMealData?.time ? `Serving ${activeMealSlot}: ${activeMealData.time}` : "Select a meal slot"}
              </p>
            </div>

            <div className="flex items-center gap-1 bg-surface-muted/70 p-1 rounded-xl border border-border/60 overflow-x-auto">
              {MEAL_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setActiveMealSlot(slot)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${activeMealSlot === slot
                      ? "bg-white text-ink-primary shadow-2xs border border-border/70"
                      : "text-ink-secondary hover:text-ink-primary"
                    }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          {!todayMenu?.isPublished ? (
            <p className="text-sm text-ink-muted py-6 text-center">
              Today&apos;s menu has not been published by mess management yet.
            </p>
          ) : !activeMealData?.items || activeMealData.items.length === 0 ? (
            <p className="text-sm text-ink-muted py-6 text-center">
              No dishes listed for {activeMealSlot} today.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {activeMealData.items.map((item, idx) => {
                const ratingCount = Number(item.ratingCount ?? 0);
                const rating = Number(item.avgRating);
                const hasRatings = ratingCount > 0 && Number.isFinite(rating);
                return (
                <div
                  key={item.id || item._id || idx}
                  className="p-3.5 rounded-xl bg-surface-page/70 border border-border/70 hover:bg-white hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-sm text-ink-primary leading-snug">{item.name}</span>
                    {(item.type === "special" || item.dietary === "Special") && (
                      <Sparkles size={14} className="text-amber-500 shrink-0 mt-0.5" />
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50 text-xs text-ink-muted">
                    {hasRatings ? (
                      <span className="flex items-center gap-1 text-amber-700 font-semibold">
                        <Star size={12} className="fill-amber-400 text-amber-500" />
                        {rating.toFixed(1)} ({ratingCount})
                      </span>
                    ) : (
                      <span>No ratings yet</span>
                    )}
                    <div className="flex items-center gap-2">
                      {item.calories ? (
                        <span className="flex items-center gap-0.5 text-ink-secondary font-medium">
                          <Flame size={12} className="text-amber-600" /> {item.calories} kcal
                        </span>
                      ) : null}
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white border border-border/70">
                        {item.dietary || "Veg"}
                      </span>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          {/* Quick Meal Rating Bar */}
          <div className="pt-2 border-t border-border/60">
            {submittedSlots[activeMealSlot] ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center gap-2.5">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                <p className="text-xs sm:text-sm font-medium">
                  Rating for today&apos;s {activeMealSlot} recorded.
                </p>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-page/80 border border-border/70">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-ink-primary capitalize">
                    Rate today&apos;s {activeMealSlot} service
                  </p>
                  <Rating value={rating} onChange={setRating} size={22} showLabel={true} />
                </div>
                <div className="flex items-center gap-2">
                  <Link to="/feedback" className="btn-outline text-xs py-2">
                    Rate Individual Dishes
                  </Link>
                  <button
                    onClick={handleQuickRatingSubmit}
                    disabled={submittingRating}
                    className="btn-primary text-xs py-2"
                  >
                    <Star size={14} />
                    <span>{submittingRating ? "Saving..." : "Submit Rating"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Three-Column Student Activity Summary */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Previously Submitted Ratings */}
        <div className="card space-y-3.5 bg-white">
          <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
            <h3 className="text-h3 flex items-center gap-2">
              <Star size={16} className="text-amber-500" />
              <span>My Recent Ratings</span>
            </h3>
            <Link to="/feedback" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
              All <ChevronRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2">
              <div className="skeleton h-12 w-full" />
              <div className="skeleton h-12 w-full" />
            </div>
          ) : myFeedbacks.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              You haven&apos;t submitted any dish ratings yet.
            </p>
          ) : (
            <div className="space-y-2">
              {myFeedbacks.slice(0, 4).map((fb) => (
                <div
                  key={fb.id || fb._id}
                  className="p-2.5 rounded-xl bg-surface-page/70 border border-border/60 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink-primary truncate">{fb.foodName || fb.dishName}</p>
                    <p className="text-[11px] text-ink-muted truncate">{fb.date || "Recent"}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 shrink-0">
                    <Star size={11} className="fill-amber-400 text-amber-500" />
                    {fb.rating}/5
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Complaints */}
        <div className="card space-y-3.5 bg-white">
          <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
            <h3 className="text-h3 flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600" />
              <span>My Complaints</span>
            </h3>
            <Link to="/complaints" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
              Track <ChevronRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2">
              <div className="skeleton h-12 w-full" />
              <div className="skeleton h-12 w-full" />
            </div>
          ) : myComplaints.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              No complaints filed by your account.
            </p>
          ) : (
            <div className="space-y-2">
              {myComplaints.slice(0, 4).map((cmp) => (
                <div
                  key={cmp.id || cmp._id}
                  className="p-2.5 rounded-xl bg-surface-page/70 border border-border/60 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink-primary truncate">{cmp.title}</p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {cmp.category} • {formatDate(cmp.createdAt)}
                      {cmp.assignedStaff ? ` • ${cmp.assignedStaff.name}` : ""}
                    </p>
                    {cmp.resolutionDescription && (
                      <p className="text-[11px] text-emerald-700 font-medium truncate mt-0.5">
                        Resolution submitted: {cmp.resolutionDescription}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={cmp.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Community Food Suggestions */}
        <div className="card space-y-3.5 bg-white">
          <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
            <h3 className="text-h3 flex items-center gap-2">
              <Lightbulb size={16} className="text-amber-600" />
              <span>Top Suggestions</span>
            </h3>
            <Link to="/suggestions" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
              Browse <ChevronRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2">
              <div className="skeleton h-12 w-full" />
              <div className="skeleton h-12 w-full" />
            </div>
          ) : topSuggestions.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              No food suggestions submitted yet.
            </p>
          ) : (
            <div className="space-y-2">
              {topSuggestions.map((sug) => {
                const isVoted = Boolean(sug.userVoted);
                const suggestionId = sug.id || sug._id;
                return (
                  <div
                    key={sug.id || sug._id}
                    className="p-2.5 rounded-xl bg-surface-page/70 border border-border/60 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink-primary truncate">{sug.title}</p>
                      <p className="text-[11px] text-ink-muted">
                        {sug.category} • {sug.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isVoted || votingIds.includes(suggestionId)}
                      onClick={() => handleVote(suggestionId)}
                      aria-pressed={isVoted}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 disabled:cursor-not-allowed disabled:opacity-70 ${isVoted
                          ? "bg-primary text-white border-primary"
                          : "bg-white text-ink-secondary border-border hover:border-primary/40 hover:text-primary"
                        }`}
                    >
                      <ThumbsUp size={12} />
                      <span>{sug.upvoteCount ?? 0}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
