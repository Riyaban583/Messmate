import { useEffect, useState } from "react";
import { CalendarDays, Clock, Lock, UtensilsCrossed } from "lucide-react";
import { staffApi } from "../services/api";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MEAL_ORDER = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "snacks", label: "Evening Snacks" },
  { key: "dinner", label: "Dinner" },
];

const getItemName = (item) => (typeof item === "string" ? item : item?.name || "");
const getItemDietary = (item) => (typeof item === "object" && item?.dietary ? item.dietary : "Veg");

export default function StaffMenu() {
  const [tab, setTab] = useState("today");
  const [todayMenu, setTodayMenu] = useState(null);
  const [weeklyMenus, setWeeklyMenus] = useState([]);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadMenu = async () => {
      setLoading(true);
      setError("");
      try {
        const [todayRes, weekRes] = await Promise.all([staffApi.todayMenu(), staffApi.weeklyMenu()]);
        if (!active) return;
        const tData = todayRes?.data || null;
        setTodayMenu(tData);
        if (tData?.day) setSelectedDay(tData.day);
        const rawWeekly = weekRes?.data;
        const normalizedWeekly = Array.isArray(rawWeekly)
          ? rawWeekly
          : rawWeekly && typeof rawWeekly === "object"
            ? Object.values(rawWeekly)
            : [];
        setWeeklyMenus(normalizedWeekly);
      } catch (err) {
        if (!active) return;
        setError(err.message || "Failed to load mess menu.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMenu();
    return () => {
      active = false;
    };
  }, []);

  const currentDayDoc =
    tab === "today"
      ? todayMenu
      : (Array.isArray(weeklyMenus) ? weeklyMenus.find((m) => m?.day === selectedDay) : weeklyMenus?.[selectedDay]) || {
          day: selectedDay,
          meals: {},
        };

  const meals = currentDayDoc?.meals || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-display font-bold text-ink-primary">Hostel Mess Menu</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-surface-muted text-ink-secondary border border-border">
              <Lock size={11} />
              Read-Only
            </span>
          </div>
          <p className="text-sm text-ink-secondary">
            View today&apos;s dishes and the complete weekly schedule. Only Admin can modify menu items.
          </p>
        </div>

        <div className="inline-flex bg-white p-1 rounded-xl border border-border self-start">
          <button
            type="button"
            onClick={() => setTab("today")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === "today" ? "bg-primary text-white" : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Today&apos;s Menu
          </button>
          <button
            type="button"
            onClick={() => setTab("weekly")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === "weekly" ? "bg-primary text-white" : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Weekly Schedule
          </button>
        </div>
      </div>

      {error && <div className="card border-rose-200 bg-rose-50 text-rose-800 text-sm">{error}</div>}

      {tab === "weekly" && (
        <div className="flex flex-wrap gap-2">
          {DAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                selectedDay === day
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-ink-secondary border-border hover:border-ink-muted"
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-border" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
            <CalendarDays size={16} className="text-primary" />
            <span>{currentDayDoc?.day || selectedDay} Menu</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MEAL_ORDER.map(({ key, label }) => {
              const meal = meals[key] || {};
              const items = Array.isArray(meal.items) ? meal.items : [];
              return (
                <div key={key} className="card space-y-3">
                  <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-primary-50 text-primary flex items-center justify-center">
                        <UtensilsCrossed size={15} />
                      </div>
                      <h3 className="text-base font-bold font-display text-ink-primary">{label}</h3>
                    </div>
                    {meal.time && (
                      <span className="text-xs text-ink-muted flex items-center gap-1">
                        <Clock size={12} />
                        {meal.time}
                      </span>
                    )}
                  </div>

                  {!items.length ? (
                    <p className="text-xs text-ink-muted py-4">No dishes configured for {label.toLowerCase()}.</p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((item, idx) => (
                        <li
                          key={`${key}-${idx}`}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-muted/50 border border-border/50 text-sm"
                        >
                          <span className="font-medium text-ink-primary">{getItemName(item)}</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-border text-ink-secondary">
                            {getItemDietary(item)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
