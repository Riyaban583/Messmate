import { useState, useEffect } from "react";
import { Plus, Trash2, CalendarDays, AlertCircle, Pencil, Check, X, Eye, EyeOff } from "lucide-react";
import { CardSkeleton } from "../components/LoadingSkeleton";
import ConfirmModal from "../components/ConfirmModal";
import { menuApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import { normalizeWeeklyMenuResponse } from "../utils/menuNormalizer";

const daysList = [
  { dayId: "mon", label: "Monday" },
  { dayId: "tue", label: "Tuesday" },
  { dayId: "wed", label: "Wednesday" },
  { dayId: "thu", label: "Thursday" },
  { dayId: "fri", label: "Friday" },
  { dayId: "sat", label: "Saturday" },
  { dayId: "sun", label: "Sunday" },
];

const mapDietaryLabel = (type) => {
  if (type === "non-veg") return "Non-Veg";
  if (type === "jain") return "Jain";
  if (type === "special") return "Special";
  return "Veg";
};

export default function ManageMenu() {
  const toast = useToast();
  const [weeklyMenu, setWeeklyMenu] = useState([]);
  const [selectedDayId, setSelectedDayId] = useState("mon");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [newItem, setNewItem] = useState({
    mealType: "lunch",
    name: "",
    type: "veg",
    calories: "220",
    description: "",
  });

  // Edit dish modal state
  const [editingItem, setEditingItem] = useState(null);
  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const res = await menuApi.list({ includeUnpublished: true });
        if (res?.data) {
          setWeeklyMenu(normalizeWeeklyMenuResponse(res.data));
        } else {
          setError("Unable to load weekly menu.");
        }
      } catch (err) {
        setError(err?.message || "Failed to fetch weekly menu from server.");
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, []);

  const activeDayData = weeklyMenu.find((d) => d.dayId === selectedDayId) || weeklyMenu[0];

  const syncDayMenuToServer = async (dayObj) => {
    await menuApi.update(dayObj.day, {
      day: dayObj.day,
      isPublished: dayObj.isPublished,
      meals: dayObj.meals,
    });
  };

  const togglePublishDay = async () => {
    if (!activeDayData) return;
    const nextPublished = !activeDayData.isPublished;
    const updatedDay = { ...activeDayData, isPublished: nextPublished };
    const updatedMenu = weeklyMenu.map((d) => (d.dayId === selectedDayId ? updatedDay : d));

    setSaving(true);
    try {
      await syncDayMenuToServer(updatedDay);
      setWeeklyMenu(updatedMenu);
      toast.success(
        nextPublished
          ? `${activeDayData.day}'s menu is now published to students.`
          : `${activeDayData.day}'s menu hidden (draft mode).`
      );
    } catch (err) {
      toast.error(err?.message || "Failed to update publish status.");
    } finally {
      setSaving(false);
    }
  };

  const addItem = async (e) => {
    e.preventDefault();
    if (!activeDayData) return;
    if (!newItem.name.trim() || newItem.name.trim().length < 2) {
      setFormError("Dish name must be at least 2 characters.");
      return;
    }
    const cal = Number(newItem.calories);
    if (newItem.calories !== "" && (Number.isNaN(cal) || cal < 0 || cal > 5000)) {
      setFormError("Calories must be between 0 and 5000.");
      return;
    }
    setFormError("");
    setSaving(true);

    const itemToAdd = {
      id: `${selectedDayId}-${newItem.mealType.slice(0, 1)}${Date.now()}`,
      name: newItem.name.trim(),
      type: newItem.type,
      dietary: mapDietaryLabel(newItem.type),
      avgRating: 4.5,
      ratingCount: 0,
      calories: parseInt(newItem.calories, 10) || 200,
      description: newItem.description.trim() || "Freshly prepared dish",
    };

    const updatedDay = {
      ...activeDayData,
      meals: activeDayData.meals.map((m) =>
        m.mealType === newItem.mealType ? { ...m, items: [...m.items, itemToAdd] } : m
      ),
    };

    const updatedMenu = weeklyMenu.map((dayObj) =>
      dayObj.dayId === selectedDayId ? updatedDay : dayObj
    );

    try {
      await syncDayMenuToServer(updatedDay);
      setWeeklyMenu(updatedMenu);
      toast.success(`Added "${itemToAdd.name}" to ${activeDayData.day}'s ${newItem.mealType}.`);
      setNewItem({ mealType: newItem.mealType, name: "", type: "veg", calories: "220", description: "" });
    } catch (err) {
      toast.error(err?.message || "Failed to add dish.");
    } finally {
      setSaving(false);
    }
  };

  const saveEditItem = async (e) => {
    e.preventDefault();
    if (!activeDayData || !editingItem) return;
    if (!editingItem.name.trim() || editingItem.name.trim().length < 2) {
      toast.error("Dish name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    const updatedDay = {
      ...activeDayData,
      meals: activeDayData.meals.map((m) =>
        m.mealType === editingItem.mealType
          ? {
              ...m,
              items: m.items.map((item) =>
                (item.id || item._id) === editingItem.id
                  ? {
                      ...item,
                      name: editingItem.name.trim(),
                      type: editingItem.type,
                      dietary: mapDietaryLabel(editingItem.type),
                      calories: parseInt(editingItem.calories, 10) || 200,
                      description: editingItem.description.trim(),
                    }
                  : item
              ),
            }
          : m
      ),
    };

    const updatedMenu = weeklyMenu.map((dayObj) =>
      dayObj.dayId === selectedDayId ? updatedDay : dayObj
    );

    try {
      await syncDayMenuToServer(updatedDay);
      setWeeklyMenu(updatedMenu);
      setEditingItem(null);
      toast.success("Dish updated successfully.");
    } catch (err) {
      toast.error(err?.message || "Failed to update dish.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteItem = async () => {
    if (!activeDayData || !deleteTarget) return;
    setSaving(true);

    const updatedDay = {
      ...activeDayData,
      meals: activeDayData.meals.map((m) =>
        m.mealType === deleteTarget.mealType
          ? { ...m, items: m.items.filter((i) => (i.id || i._id) !== deleteTarget.id) }
          : m
      ),
    };

    const updatedMenu = weeklyMenu.map((dayObj) =>
      dayObj.dayId === selectedDayId ? updatedDay : dayObj
    );

    try {
      await syncDayMenuToServer(updatedDay);
      setWeeklyMenu(updatedMenu);
      setDeleteTarget(null);
      toast.success("Dish removed from menu.");
    } catch (err) {
      toast.error(err?.message || "Failed to remove dish.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 text-primary border border-primary-100 text-xs font-semibold">
            <CalendarDays size={14} />
            <span>Weekly Schedule Editor</span>
          </div>
          <h1 className="text-h1 pt-1">Manage 7-Day Weekly Menu</h1>
          <p className="text-body-sm">
            Add, edit, delete dishes, and control which days are published to students.
          </p>
        </div>

        {activeDayData && (
          <button
            type="button"
            disabled={saving}
            onClick={togglePublishDay}
            className={`text-xs font-semibold px-4 py-2.5 rounded-xl border inline-flex items-center gap-2 transition-colors cursor-pointer self-start md:self-auto ${
              activeDayData.isPublished
                ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
          >
            {activeDayData.isPublished ? <Eye size={15} /> : <EyeOff size={15} />}
            <span>
              {activeDayData.isPublished
                ? `${activeDayData.day}: Published to Students`
                : `${activeDayData.day}: Draft (Hidden)`}
            </span>
          </button>
        )}
      </div>

      {/* Day Selector */}
      <div className="card p-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-white">
        {daysList.map((d) => {
          const dayObj = weeklyMenu.find((w) => w.dayId === d.dayId);
          return (
            <button
              key={d.dayId}
              type="button"
              onClick={() => setSelectedDayId(d.dayId)}
              className={`flex-1 min-w-[96px] text-xs font-semibold py-2 px-3 rounded-xl border transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                selectedDayId === d.dayId
                  ? "bg-primary text-white border-primary shadow-2xs"
                  : "bg-surface-muted/70 text-ink-secondary border-border/80 hover:bg-white"
              }`}
            >
              <span>{d.label}</span>
              {dayObj && !dayObj.isPublished && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Draft" />
              )}
            </button>
          );
        })}
      </div>

      {/* Add New Item Form */}
      <form onSubmit={addItem} className="card space-y-4 border border-primary/20 bg-white">
        <h2 className="text-h3 border-b border-border/70 pb-2.5">
          Add Dish to {activeDayData?.day || "Selected Day"}&apos;s Menu
        </h2>

        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1">Meal Slot</label>
            <select
              value={newItem.mealType}
              onChange={(e) => setNewItem({ ...newItem, mealType: e.target.value })}
              className="input-field py-2 text-xs capitalize"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="snacks">Evening Snacks</option>
              <option value="dinner">Dinner</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1">Dish Name *</label>
            <input
              required
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              className="input-field py-2 text-xs"
              placeholder="e.g. Paneer Butter Masala"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1">Dietary Type</label>
            <select
              value={newItem.type}
              onChange={(e) => setNewItem({ ...newItem, type: e.target.value })}
              className="input-field py-2 text-xs"
            >
              <option value="veg">Pure Veg</option>
              <option value="non-veg">Non-Veg / Egg</option>
              <option value="special">Chef Special</option>
              <option value="jain">Jain Friendly</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1">Calories (kcal)</label>
            <input
              type="number"
              min="0"
              max="5000"
              value={newItem.calories}
              onChange={(e) => setNewItem({ ...newItem, calories: e.target.value })}
              className="input-field py-2 text-xs"
              placeholder="240"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-ink-secondary block mb-1">Description / Ingredients</label>
          <input
            value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            className="input-field py-2 text-xs"
            placeholder="e.g. Cottage cheese cooked in creamy tomato gravy"
          />
        </div>

        {formError && <p className="text-xs font-semibold text-danger">{formError}</p>}

        <div className="flex justify-end pt-1">
          <button type="submit" disabled={saving || !activeDayData} className="btn-primary text-xs py-2">
            <Plus size={15} />
            <span>{saving ? "Saving..." : `Add Dish to ${activeDayData?.day || "Menu"}`}</span>
          </button>
        </div>
      </form>

      {/* Active Day Menu Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-6">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      ) : error ? (
        <div className="card bg-rose-50/70 border-rose-200 text-rose-800 text-sm font-medium flex items-center gap-2.5">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : activeDayData ? (
        <div className="grid md:grid-cols-2 gap-6">
          {activeDayData.meals.map((meal) => (
            <div key={meal.mealType} className="card space-y-3 bg-white">
              <div className="flex items-center justify-between border-b border-border/70 pb-2">
                <div>
                  <h3 className="text-h3 capitalize">{meal.mealType}</h3>
                  {meal.time && <p className="text-[11px] text-ink-muted">{meal.time}</p>}
                </div>
                <span className="text-xs font-semibold text-ink-muted bg-surface-muted px-2.5 py-0.5 rounded-full border border-border/60">
                  {meal.items.length} dish{meal.items.length === 1 ? "" : "es"}
                </span>
              </div>

              {meal.items.length === 0 ? (
                <p className="text-xs text-ink-muted py-6 text-center">No dishes added for {meal.mealType}.</p>
              ) : (
                <ul className="space-y-2">
                  {meal.items.map((item, idx) => {
                    const itemId = item.id || item._id || idx;
                    return (
                      <li
                        key={itemId}
                        className="p-3 rounded-xl bg-surface-page/70 border border-border/60 flex items-center justify-between gap-2 hover:bg-white transition-colors"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-xs text-ink-primary block truncate">{item.name}</span>
                          <p className="text-[11px] text-ink-muted capitalize">
                            {item.dietary || item.type || "Veg"} • {item.calories || 200} kcal
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingItem({
                                id: itemId,
                                mealType: meal.mealType,
                                name: item.name,
                                type: item.type || "veg",
                                calories: String(item.calories || 200),
                                description: item.description || "",
                              })
                            }
                            className="text-ink-muted hover:text-primary p-1.5 rounded-lg hover:bg-primary-50 transition-colors cursor-pointer"
                            title="Edit item"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                id: itemId,
                                mealType: meal.mealType,
                                name: item.name,
                              })
                            }
                            className="text-ink-muted hover:text-danger p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Remove item"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      ) : null}

      {/* Edit Dish Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-ink-primary/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <form
            onSubmit={saveEditItem}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-border shadow-xl space-y-4 animate-slide-up"
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <h3 className="text-h3">Edit Dish</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-ink-muted hover:text-ink-primary p-1 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-ink-secondary block mb-1">Dish Name *</label>
                <input
                  required
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="input-field py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-ink-secondary block mb-1">Dietary Type</label>
                  <select
                    value={editingItem.type}
                    onChange={(e) => setEditingItem({ ...editingItem, type: e.target.value })}
                    className="input-field py-2 text-xs"
                  >
                    <option value="veg">Pure Veg</option>
                    <option value="non-veg">Non-Veg / Egg</option>
                    <option value="special">Chef Special</option>
                    <option value="jain">Jain Friendly</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-secondary block mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    value={editingItem.calories}
                    onChange={(e) => setEditingItem({ ...editingItem, calories: e.target.value })}
                    className="input-field py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-ink-secondary block mb-1">Description</label>
                <input
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="input-field py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/70">
              <button type="button" onClick={() => setEditingItem(null)} className="btn-outline text-xs py-2">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-xs py-2">
                <Check size={14} />
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Dish from Menu"
        message={`Are you sure you want to remove "${deleteTarget?.name || ""}" from ${activeDayData?.day}'s ${deleteTarget?.mealType || ""} menu?`}
        confirmLabel="Remove Dish"
        loading={saving}
        onConfirm={confirmDeleteItem}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
