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

const ensureSnacksMeal = (meals) => {
  const getMealType = (meal) =>
    typeof meal?.mealType === "string" ? meal.mealType.toLowerCase() : "";

  if (meals.some((meal) => getMealType(meal) === "snacks")) return meals;

  const dinnerIndex = meals.findIndex((meal) => getMealType(meal) === "dinner");
  const insertAt = dinnerIndex === -1 ? meals.length : dinnerIndex;

  return [
    ...meals.slice(0, insertAt),
    { mealType: "snacks", time: "5:00 PM - 6:00 PM", items: [] },
    ...meals.slice(insertAt),
  ];
};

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
  if (Array.isArray(apiData)) {
    return apiData.map((dayObj) => ({
      ...dayObj,
      meals: ensureSnacksMeal(Array.isArray(dayObj.meals) ? dayObj.meals : []),
    }));
  }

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
            avgRating: item.avgRating ?? null,
            ratingCount: Number(item.ratingCount ?? 0),
            calories: item.calories ?? 200,
            description: item.description || "",
          })),
        }));
    const mealsWithSnacks = ensureSnacksMeal(meals);

    return {
      day,
      dayId,
      date: dayObj.date,
      isPublished: dayObj.isPublished !== false,
      meals: mealsWithSnacks,
    };
  });
}
