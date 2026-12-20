import { supabase, isSupabaseConfigured } from "../config/supabase.js";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDERED_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const emptyMealsTemplate = () => ({
  breakfast: { time: "7:30 AM - 9:30 AM", items: [] },
  lunch: { time: "12:30 PM - 2:30 PM", items: [] },
  snacks: { time: "5:00 PM - 6:00 PM", items: [] },
  dinner: { time: "7:30 PM - 9:30 PM", items: [] },
});

const getItemName = (item) => (typeof item === "string" ? item : item?.name);

const getItemNameKey = (name) => {
  const normalized = typeof name === "string" ? name.trim().toLowerCase().replace(/\s+/g, " ") : "";
  return normalized.replace(/[\s-]/g, "") === "bhelpuri" ? "bhelpuri" : normalized;
};

const normalizeSnackItem = (item) =>
  getItemNameKey(getItemName(item)) === "bhelpuri"
    ? typeof item === "string"
      ? "Bhelpuri"
      : { ...item, name: "Bhelpuri" }
    : item;

export const withEveningSnacks = (meals, day) => {
  const normalized = meals && typeof meals === "object" ? meals : {};
  const snacks = normalized.snacks && typeof normalized.snacks === "object"
    ? normalized.snacks
    : { time: "5:00 PM - 6:00 PM", items: [] };
  const existingItems = Array.isArray(snacks.items) ? [...snacks.items] : [];
  const requiredNames = day === "Tuesday"
    ? ["Tea", "Biscuit", "Toast", "Bhelpuri"]
    : ["Tea", "Biscuit", "Toast"];

  requiredNames.forEach((name) => {
    const nameKey = getItemNameKey(name);
    const exists = existingItems.some((item) => getItemNameKey(getItemName(item)) === nameKey);
    if (!exists) {
      existingItems.push({
        name,
        dietary: "Veg",
        calories: 300,
      });
    }
  });

  // Remove Bhelpuri from days other than Tuesday.
  const cleanedItems = existingItems
    .filter((item) => {
      return getItemNameKey(getItemName(item)) !== "bhelpuri" || day === "Tuesday";
    })
    .map((item) => {
      const nameKey = getItemNameKey(getItemName(item));
      if (nameKey === "biscuits") {
        return typeof item === "string"
          ? "Biscuit"
          : { ...item, name: "Biscuit" };
      }
      return normalizeSnackItem(item);
    });
  const uniqueItems = [];
  cleanedItems.forEach((item) => {
    const nameKey = getItemNameKey(getItemName(item));
    if (nameKey && !uniqueItems.some((existing) => getItemNameKey(getItemName(existing)) === nameKey)) {
      uniqueItems.push(item);
    }
  });

  return {
    ...normalized,
    snacks: {
      ...snacks,
      time: snacks.time || "5:00 PM - 6:00 PM",
      items: uniqueItems,
    },
  };
};

const normalizeMealsPayload = (meals) => {
  if (!Array.isArray(meals)) return meals;

  const normalized = {};
  meals.forEach((meal) => {
    if (meal?.mealType) {
      normalized[meal.mealType] = {
        time: meal.time || "",
        items: Array.isArray(meal.items) ? meal.items : [],
      };
    }
  });
  return normalized;
};

export const getTodayMenu = async (req, res) => {
  const todayName = DAY_NAMES[new Date().getDay()];

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data: menuRow, error } = await supabase
    .from("menus")
    .select("*")
    .eq("day", todayName)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  const isPublished = menuRow ? menuRow.is_published !== false : false;

  return res.status(200).json({
    success: true,
    data: {
      day: menuRow?.day || todayName,
      date: menuRow?.date || new Date().toISOString().split("T")[0],
      isPublished,
      meals: isPublished && menuRow?.meals
        ? withEveningSnacks(menuRow.meals, todayName)
        : withEveningSnacks(emptyMealsTemplate(), todayName),
    },
  });
};

export const getWeeklyMenu = async (req, res) => {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const includeUnpublished = req.query.includeUnpublished === "true";

  const { data: menuRows, error } = await supabase.from("menus").select("*");

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  const formattedWeekly = {};
  (menuRows || []).forEach((row) => {
    const isPublished = row.is_published !== false;
    if (!includeUnpublished && !isPublished) {
      return;
    }
    formattedWeekly[row.day] = {
      day: row.day,
      date: row.date || new Date().toISOString().split("T")[0],
      isPublished,
      meals: withEveningSnacks(row.meals || emptyMealsTemplate(), row.day),
    };
  });

  if (includeUnpublished) {
    ORDERED_DAYS.forEach((dayKey) => {
      if (!formattedWeekly[dayKey]) {
        formattedWeekly[dayKey] = {
          day: dayKey,
          date: new Date().toISOString().split("T")[0],
          isPublished: true,
          meals: withEveningSnacks(emptyMealsTemplate(), dayKey),
        };
      }
    });
  }

  return res.status(200).json({
    success: true,
    data: formattedWeekly,
  });
};

export const updateMenu = async (req, res) => {
  const day = req.body.day || req.params.id;
  const meals = normalizeMealsPayload(req.body.meals);
  const { isPublished } = req.body;

  if (!day || !ORDERED_DAYS.includes(day)) {
    return res.status(400).json({ success: false, message: "Valid day of week must be specified." });
  }

  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({ success: false, message: "Supabase database is not configured." });
  }

  const { data: existingRow } = await supabase
    .from("menus")
    .select("*")
    .eq("day", day)
    .maybeSingle();

  let updatedMeals = meals || existingRow?.meals || emptyMealsTemplate();
  if (existingRow?.meals && meals) {
    updatedMeals = { ...existingRow.meals, ...meals };
  }

  const nextPublished =
    typeof isPublished === "boolean"
      ? isPublished
      : existingRow?.is_published !== undefined
        ? existingRow.is_published
        : true;

  const { data, error } = await supabase
    .from("menus")
    .upsert(
      {
        day,
        date: existingRow?.date || new Date().toISOString().split("T")[0],
        meals: updatedMeals,
        is_published: nextPublished,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "day" }
    )
    .select()
    .single();

  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }

  return res.status(200).json({
    success: true,
    message: `Menu for ${day} updated successfully!`,
    data: {
      day: data.day,
      date: data.date,
      isPublished: data.is_published !== false,
      meals: data.meals,
    },
  });
};
