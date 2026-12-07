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
      breakfast: {
        time: "7:30 AM - 9:30 AM",
        items: [
          { name: "Pasta / Upma", dietary: "Veg", rating: 4.3, calories: 280 },
          { name: "Banana / 2 Orange", dietary: "Veg", rating: 4.5, calories: 110 },
        ],
      },
      lunch: {
        time: "12:30 PM - 2:30 PM",
        items: [
          { name: "Roti", dietary: "Veg", rating: 4.3, calories: 180 },
          { name: "Chawal", dietary: "Veg", rating: 4.2, calories: 210 },
          { name: "Dahi", dietary: "Veg", rating: 4.4, calories: 120 },
          { name: "Kadhi Pakoda", dietary: "Veg", rating: 4.5, calories: 340 },
          { name: "Mooli Sabzi Bhujia", dietary: "Veg", rating: 4.1, calories: 160 },
        ],
      },
      snacks: { time: "5:00 PM - 6:00 PM", items: [] },
      dinner: {
        time: "7:30 PM - 9:30 PM",
        items: [
          { name: "Aloo Chole", dietary: "Veg", rating: 4.5, calories: 320 },
          { name: "Puri", dietary: "Veg", rating: 4.4, calories: 310 },
          { name: "Achari Pyaz", dietary: "Veg", rating: 4.2, calories: 60 },
          { name: "Fried Mirch", dietary: "Veg", rating: 4.1, calories: 40 },
          { name: "Fryums", dietary: "Veg", rating: 4.3, calories: 120 },
          { name: "Kheer", dietary: "Special", rating: 4.8, calories: 220 },
        ],
      },
    },
  },
  Tuesday: {
    day: "Tuesday",
    isPublished: true,
    meals: {
      breakfast: {
        time: "7:30 AM - 9:30 AM",
        items: [
          { name: "Samosa / Dal Kachori (2 Pcs)", dietary: "Veg", rating: 4.6, calories: 360 },
          { name: "Red & Green Chutney", dietary: "Veg", rating: 4.3, calories: 50 },
        ],
      },
      lunch: {
        time: "12:30 PM - 2:30 PM",
        items: [
          { name: "Aloo Methi", dietary: "Veg", rating: 4.2, calories: 240 },
          { name: "Mix Dal", dietary: "Veg", rating: 4.3, calories: 220 },
          { name: "Chawal", dietary: "Veg", rating: 4.2, calories: 210 },
          { name: "Chaach", dietary: "Veg", rating: 4.5, calories: 80 },
        ],
      },
      snacks: {
        time: "5:00 PM - 6:00 PM",
        items: [{ name: "Bhel Puri", dietary: "Special", rating: 4.7, calories: 240 }],
      },
      dinner: {
        time: "7:30 PM - 9:30 PM",
        items: [
          { name: "Malai Kofta", dietary: "Special", rating: 4.7, calories: 410 },
          { name: "Jeera Rice", dietary: "Veg", rating: 4.4, calories: 250 },
          { name: "Moong Masoor Dal", dietary: "Veg", rating: 4.2, calories: 210 },
        ],
      },
    },
  },
  Wednesday: {
    day: "Wednesday",
    isPublished: true,
    meals: {
      breakfast: {
        time: "7:30 AM - 9:30 AM",
        items: [{ name: "Paratha (Pyaz / Gobi)", dietary: "Veg", rating: 4.5, calories: 340 }],
      },
      lunch: {
        time: "12:30 PM - 2:30 PM",
        items: [
          { name: "Aloo Pyaz (Green)", dietary: "Veg", rating: 4.2, calories: 250 },
          { name: "Mix Dal", dietary: "Veg", rating: 4.3, calories: 220 },
          { name: "Veg Raita", dietary: "Veg", rating: 4.4, calories: 130 },
          { name: "Chawal", dietary: "Veg", rating: 4.2, calories: 210 },
        ],
      },
      snacks: { time: "5:00 PM - 6:00 PM", items: [] },
      dinner: {
        time: "7:30 PM - 9:30 PM",
        items: [
          { name: "Mix Veg", dietary: "Veg", rating: 4.2, calories: 230 },
          { name: "Dal Makhani", dietary: "Veg", rating: 4.7, calories: 340 },
          { name: "Roti", dietary: "Veg", rating: 4.3, calories: 180 },
          { name: "Fried Rice", dietary: "Veg", rating: 4.4, calories: 310 },
          { name: "Gajar Halwa", dietary: "Special", rating: 4.9, calories: 260 },
        ],
      },
    },
  },
  Thursday: {
    day: "Thursday",
    isPublished: true,
    meals: {
      breakfast: {
        time: "7:30 AM - 9:30 AM",
        items: [
          { name: "Aloo Poori", dietary: "Veg", rating: 4.6, calories: 390 },
          { name: "Sprouts", dietary: "Veg", rating: 4.3, calories: 140 },
        ],
      },
      lunch: {
        time: "12:30 PM - 2:30 PM",
        items: [
          { name: "Rajma", dietary: "Veg", rating: 4.7, calories: 310 },
          { name: "Gobi (Patta / Phool)", dietary: "Veg", rating: 4.2, calories: 210 },
          { name: "Tikki", dietary: "Veg", rating: 4.4, calories: 190 },
          { name: "Chawal", dietary: "Veg", rating: 4.3, calories: 210 },
        ],
      },
      snacks: { time: "5:00 PM - 6:00 PM", items: [] },
      dinner: {
        time: "7:30 PM - 9:30 PM",
        items: [
          { name: "Sarson ka Saag", dietary: "Special", rating: 4.7, calories: 280 },
          { name: "Makke ki Roti", dietary: "Veg", rating: 4.6, calories: 260 },
          { name: "Gud (Jaggery)", dietary: "Veg", rating: 4.5, calories: 90 },
          { name: "Mix Dal", dietary: "Veg", rating: 4.3, calories: 220 },
        ],
      },
    },
  },
  Friday: {
    day: "Friday",
    isPublished: true,
    meals: {
      breakfast: {
        time: "7:30 AM - 9:30 AM",
        items: [
          { name: "Fried Idli", dietary: "Veg", rating: 4.4, calories: 270 },
          { name: "Nariyal Chutney", dietary: "Veg", rating: 4.5, calories: 90 },
        ],
      },
      lunch: {
        time: "12:30 PM - 2:30 PM",
        items: [
          { name: "Chole Chawal", dietary: "Veg", rating: 4.7, calories: 420 },
          { name: "Baingan Masala", dietary: "Veg", rating: 4.1, calories: 230 },
          { name: "Chaach", dietary: "Veg", rating: 4.5, calories: 80 },
          { name: "Roti", dietary: "Veg", rating: 4.3, calories: 180 },
        ],
      },
      snacks: { time: "5:00 PM - 6:00 PM", items: [] },
      dinner: {
        time: "7:30 PM - 9:30 PM",
        items: [
          { name: "Aloo Paratha", dietary: "Veg", rating: 4.6, calories: 350 },
          { name: "Tamatar Pyaz Chutney", dietary: "Veg", rating: 4.3, calories: 70 },
          { name: "Dahi", dietary: "Veg", rating: 4.4, calories: 120 },
          { name: "Hari Chutney", dietary: "Veg", rating: 4.2, calories: 40 },
          { name: "Fried Rice", dietary: "Veg", rating: 4.4, calories: 300 },
        ],
      },
    },
  },
  Saturday: {
    day: "Saturday",
    isPublished: true,
    meals: {
      breakfast: {
        time: "7:30 AM - 9:30 AM",
        items: [{ name: "Cheela", dietary: "Veg", rating: 4.4, calories: 260 }],
      },
      lunch: {
        time: "12:30 PM - 2:30 PM",
        items: [
          { name: "Methi Paratha", dietary: "Veg", rating: 4.4, calories: 310 },
          { name: "Dahi", dietary: "Veg", rating: 4.3, calories: 120 },
          { name: "Matar Pyaz Shimla Mirch", dietary: "Veg", rating: 4.2, calories: 220 },
          { name: "Sauce", dietary: "Veg", rating: 4.0, calories: 40 },
          { name: "Fried Rice", dietary: "Veg", rating: 4.4, calories: 300 },
        ],
      },
      snacks: { time: "5:00 PM - 6:00 PM", items: [] },
      dinner: {
        time: "7:30 PM - 9:30 PM",
        items: [
          { name: "Kadai Paneer", dietary: "Special", rating: 4.8, calories: 410 },
          { name: "Tuar Dal", dietary: "Veg", rating: 4.3, calories: 210 },
          { name: "Veg Biryani", dietary: "Veg", rating: 4.6, calories: 380 },
          { name: "Jalebi", dietary: "Special", rating: 4.8, calories: 240 },
        ],
      },
    },
  },
  Sunday: {
    day: "Sunday",
    isPublished: true,
    meals: {
      breakfast: {
        time: "7:30 AM - 9:30 AM",
        items: [{ name: "Poha", dietary: "Veg", rating: 4.5, calories: 260 }],
      },
      lunch: {
        time: "12:30 PM - 2:30 PM",
        items: [
          { name: "Week 1: Pav Bhaji + Chowmein / Sweet Corn + Chocolate Pastry", dietary: "Special", rating: 4.9, calories: 520 },
          { name: "Week 2: Idli + Dosa + Sambar + Nariyal Chutney + Jam Roll (Pink)", dietary: "Special", rating: 4.8, calories: 480 },
          { name: "Week 3: Dal + Baati + Churma + Lehsun Chutney + Chaach + Fried Rice", dietary: "Special", rating: 4.9, calories: 560 },
          { name: "Week 4: Chole Bhature + Aloo Tikki + Rasgulla", dietary: "Special", rating: 4.9, calories: 540 },
        ],
      },
      snacks: { time: "5:00 PM - 6:00 PM", items: [] },
      dinner: {
        time: "7:30 PM - 9:30 PM",
        items: [
          { name: "Gajar Matar", dietary: "Veg", rating: 4.3, calories: 220 },
          { name: "Namkeen Chawal", dietary: "Veg", rating: 4.4, calories: 280 },
          { name: "Chane ki Dal", dietary: "Veg", rating: 4.3, calories: 230 },
          { name: "Roti", dietary: "Veg", rating: 4.2, calories: 180 },
        ],
      },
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
      meals: isPublished && menuRow?.meals ? menuRow.meals : emptyMealsTemplate(),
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
