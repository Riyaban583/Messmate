import { supabase, isSupabaseConfigured } from "../config/supabase.js";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDERED_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const emptyMealsTemplate = () => ({
  breakfast: { time: "7:30 AM - 9:30 AM", items: [] },
  lunch: { time: "12:30 PM - 2:30 PM", items: [] },
  snacks: { time: "5:00 PM - 6:00 PM", items: [] },
  dinner: { time: "7:30 PM - 9:30 PM", items: [] },
});

const fallbackWeeklyMenu = () => ({
  Monday: {
    day: "Monday",
    isPublished: true,
    meals: {
      breakfast: { time: "7:30 AM - 9:30 AM", items: [{ name: "Roti, Butter & Curd", dietary: "Veg", rating: 4.4, calories: 300 }, { name: "Poha / Upma", dietary: "Veg", rating: 4.2, calories: 260 }] },
      lunch: { time: "12:30 PM - 2:30 PM", items: [{ name: "Dal Chawal", dietary: "Veg", rating: 4.3, calories: 420 }, { name: "Sabzi & Roti", dietary: "Veg", rating: 4.2, calories: 340 }] },
      snacks: { time: "5:00 PM - 6:00 PM", items: [{ name: "Kachori / Pakoda", dietary: "Veg", rating: 4.3, calories: 260 }] },
      dinner: { time: "7:30 PM - 9:30 PM", items: [{ name: "Fried Rice", dietary: "Veg", rating: 4.4, calories: 390 }, { name: "Green Chutney", dietary: "Veg", rating: 4.1, calories: 40 }] },
    },
  },
  Tuesday: {
    day: "Tuesday",
    isPublished: true,
    meals: {
      breakfast: { time: "7:30 AM - 9:30 AM", items: [{ name: "Semolina / Suji Halwa", dietary: "Veg", rating: 4.2, calories: 280 }, { name: "Chana & Tea", dietary: "Veg", rating: 4.1, calories: 150 }] },
      lunch: { time: "12:30 PM - 2:30 PM", items: [{ name: "Dal Fry & Rice", dietary: "Veg", rating: 4.3, calories: 390 }, { name: "Aloo Gobi", dietary: "Veg", rating: 4.1, calories: 260 }] },
      snacks: { time: "5:00 PM - 6:00 PM", items: [{ name: "Samosa", dietary: "Veg", rating: 4.5, calories: 240 }] },
      dinner: { time: "7:30 PM - 9:30 PM", items: [{ name: "Mix Veg", dietary: "Veg", rating: 4.2, calories: 280 }, { name: "Dal Makhani & Roti", dietary: "Veg", rating: 4.5, calories: 430 }] },
    },
  },
  Wednesday: {
    day: "Wednesday",
    isPublished: true,
    meals: {
      breakfast: { time: "7:30 AM - 9:30 AM", items: [{ name: "Mix Veg Cheela", dietary: "Veg", rating: 4.3, calories: 280 }, { name: "Tea", dietary: "Veg", rating: 4.0, calories: 80 }] },
      lunch: { time: "12:30 PM - 2:30 PM", items: [{ name: "Veg Fried Rice", dietary: "Veg", rating: 4.4, calories: 400 }, { name: "Dal & Roti", dietary: "Veg", rating: 4.2, calories: 330 }] },
      snacks: { time: "5:00 PM - 6:00 PM", items: [{ name: "Bread Pakoda", dietary: "Veg", rating: 4.2, calories: 250 }] },
      dinner: { time: "7:30 PM - 9:30 PM", items: [{ name: "Mix Veg", dietary: "Veg", rating: 4.2, calories: 290 }, { name: "Dal + Rice", dietary: "Veg", rating: 4.3, calories: 380 }, { name: "Gajar Halwa", dietary: "Special", rating: 4.7, calories: 220 }] },
    },
  },
  Thursday: {
    day: "Thursday",
    isPublished: true,
    meals: {
      breakfast: { time: "7:30 AM - 9:30 AM", items: [{ name: "Aloo Poori", dietary: "Veg", rating: 4.5, calories: 410 }] },
      lunch: { time: "12:30 PM - 2:30 PM", items: [{ name: "Rajma Masala", dietary: "Veg", rating: 4.5, calories: 420 }, { name: "Rice & Roti", dietary: "Veg", rating: 4.2, calories: 330 }] },
      snacks: { time: "5:00 PM - 6:00 PM", items: [{ name: "Veg Cutlet & Tea", dietary: "Veg", rating: 4.1, calories: 230 }] },
      dinner: { time: "7:30 PM - 9:30 PM", items: [{ name: "Shahi Paneer", dietary: "Veg", rating: 4.6, calories: 430 }, { name: "Roti & Rice", dietary: "Veg", rating: 4.2, calories: 320 }] },
    },
  },
  Friday: {
    day: "Friday",
    isPublished: true,
    meals: {
      breakfast: { time: "7:30 AM - 9:30 AM", items: [{ name: "Bread Pakoda", dietary: "Veg", rating: 4.3, calories: 290 }, { name: "Tea / Coffee", dietary: "Veg", rating: 4.1, calories: 85 }] },
      lunch: { time: "12:30 PM - 2:30 PM", items: [{ name: "Tori / Lauki Sabzi", dietary: "Veg", rating: 4.0, calories: 270 }, { name: "Dal, Rice & Roti", dietary: "Veg", rating: 4.3, calories: 420 }] },
      snacks: { time: "5:00 PM - 6:00 PM", items: [{ name: "Chips & Sandwich", dietary: "Veg", rating: 4.2, calories: 300 }] },
      dinner: { time: "7:30 PM - 9:30 PM", items: [{ name: "Aloo Paratha", dietary: "Veg", rating: 4.4, calories: 360 }, { name: "Curd & Salad", dietary: "Veg", rating: 4.1, calories: 140 }] },
    },
  },
  Saturday: {
    day: "Saturday",
    isPublished: true,
    meals: {
      breakfast: { time: "7:30 AM - 9:30 AM", items: [{ name: "Poha / Upma", dietary: "Veg", rating: 4.2, calories: 260 }] },
      lunch: { time: "12:30 PM - 2:30 PM", items: [{ name: "Kadhi Pakoda", dietary: "Veg", rating: 4.3, calories: 380 }, { name: "Rice & Roti", dietary: "Veg", rating: 4.1, calories: 320 }] },
      snacks: { time: "5:00 PM - 6:00 PM", items: [{ name: "Maggi & Tea", dietary: "Veg", rating: 4.5, calories: 340 }] },
      dinner: { time: "7:30 PM - 9:30 PM", items: [{ name: "Kadai Paneer", dietary: "Veg", rating: 4.6, calories: 430 }, { name: "Jeera Rice", dietary: "Veg", rating: 4.2, calories: 300 }] },
    },
  },
  Sunday: {
    day: "Sunday",
    isPublished: true,
    meals: {
      breakfast: { time: "7:30 AM - 9:30 AM", items: [{ name: "Chole / Chole Bhature", dietary: "Special", rating: 4.7, calories: 470 }] },
      lunch: { time: "12:30 PM - 2:30 PM", items: [{ name: "Pav Bhaji", dietary: "Veg", rating: 4.8, calories: 400 }, { name: "Green Chutney & Chutney", dietary: "Veg", rating: 4.2, calories: 50 }, { name: "Achar", dietary: "Veg", rating: 4.0, calories: 20 }] },
      snacks: { time: "5:00 PM - 6:00 PM", items: [{ name: "Noodles / Snacks", dietary: "Veg", rating: 4.3, calories: 260 }] },
      dinner: { time: "7:30 PM - 9:30 PM", items: [{ name: "Gajar Matar", dietary: "Veg", rating: 4.3, calories: 280 }, { name: "Dal & Roti", dietary: "Veg", rating: 4.2, calories: 340 }] },
    },
  },
});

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
    const fallback = fallbackWeeklyMenu()[todayName];
    return res.status(200).json({
      success: true,
      data: {
        day: todayName,
        date: new Date().toISOString().split("T")[0],
        isPublished: true,
        meals: fallback.meals,
      },
    });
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
      meals: isPublished && menuRow?.meals ? menuRow.meals : emptyMealsTemplate(),
    },
  });
};

export const getWeeklyMenu = async (req, res) => {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(200).json({
      success: true,
      data: fallbackWeeklyMenu(),
    });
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
      meals: row.meals || emptyMealsTemplate(),
    };
  });

  if (includeUnpublished) {
    ORDERED_DAYS.forEach((dayKey) => {
      if (!formattedWeekly[dayKey]) {
        formattedWeekly[dayKey] = {
          day: dayKey,
          date: new Date().toISOString().split("T")[0],
          isPublished: true,
          meals: emptyMealsTemplate(),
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
