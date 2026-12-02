const DAY_ORDER = [
  { day: "Monday", dayId: "mon" },
  { day: "Tuesday", dayId: "tue" },
  { day: "Wednesday", dayId: "wed" },
  { day: "Thursday", dayId: "thu" },
  { day: "Friday", dayId: "fri" },
  { day: "Saturday", dayId: "sat" },
  { day: "Sunday", dayId: "sun" },
];

const MEAL_ORDER = ["breakfast", "lunch", "snacks", "dinner"];

const normalizeType = (item) => {
  const raw = (item?.type || item?.dietary || "veg").toLowerCase();
  if (raw.includes("non")) return "non-veg";
  if (raw.includes("special")) return "special";
  if (raw.includes("jain")) return "jain";
  return "veg";
};

/**
 * Normalize backend weekly menu object ({ Monday: { day, isPublished, meals: { breakfast, ... } } })
 * into the ordered array expected by WeeklyMenu, Feedback, and ManageMenu pages.
 */
export function normalizeWeeklyMenuResponse(apiData) {
  if (!apiData) return [];
  if (Array.isArray(apiData)) return apiData;

  return DAY_ORDER.filter(({ day }) => apiData[day]).map(({ day, dayId }) => {
    const dayObj = apiData[day];
    const mealsObj = dayObj.meals || {};

    const meals = Array.isArray(mealsObj)
      ? mealsObj
      : MEAL_ORDER.filter((slot) => mealsObj[slot]).map((slot) => ({
          mealType: slot,
          time: mealsObj[slot].time || "",
          items: (mealsObj[slot].items || []).map((item, idx) => ({
            id: item.id || `${dayId}-${slot[0]}${idx + 1}`,
            name: item.name,
            type: normalizeType(item),
            dietary: item.dietary || "Veg",
            avgRating: item.avgRating ?? item.rating ?? 4.2,
            ratingCount: item.ratingCount ?? 0,
            calories: item.calories ?? 200,
            description: item.description || "",
          })),
        }));

    return {
      day,
      dayId,
      date: dayObj.date,
      isPublished: dayObj.isPublished !== false,
      meals,
    };
  });
}
