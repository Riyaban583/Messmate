import { supabase, isSupabaseConfigured } from "../config/supabase.js";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDERED_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const emptyMealsTemplate = () => ({
  breakfast: { time: "7:30 AM - 9:30 AM", items: [] },
  lunch: { time: "12:30 PM - 2:30 PM", items: [] },
  snacks: { time: "5:00 PM - 6:00 PM", items: [] },
  dinner: { time: "7:30 PM - 9:30 PM", items: [] },
});

const fallbackMeal = (items, time) => ({
  time,
  items: items.map((name) => ({
    name,
    dietary: "Veg",
    calories: 300,
  })),
});

const withEveningSnacks = (meals, day) => {
  const normalized = meals && typeof meals === "object" ? meals : {};
  const snacks = normalized.snacks && typeof normalized.snacks === "object"
    ? normalized.snacks
    : { time: "5:00 PM - 6:00 PM", items: [] };
  const existingItems = Array.isArray(snacks.items) ? snacks.items : [];
  const requiredNames = day === "Tuesday"
    ? ["Tea", "Biscuit", "Toast", "Bhelpuri"]
    : ["Tea", "Biscuit", "Toast"];

  requiredNames.forEach((name) => {
    const exists = existingItems.some((item) =>
      typeof item === "string" ? item === name : item?.name === name
    );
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
      const name = typeof item === "string" ? item : item?.name;
      return name !== "Bhelpuri" || day === "Tuesday";
    })
    .map((item) => {
      const name = typeof item === "string" ? item : item?.name;
      if (name === "Biscuits") {
        return typeof item === "string"
          ? "Biscuit"
          : { ...item, name: "Biscuit" };
      }
      return item;
    });
  const uniqueItems = [];
  cleanedItems.forEach((item) => {
    const name = typeof item === "string" ? item : item?.name;
    if (name && !uniqueItems.some((existing) =>
      (typeof existing === "string" ? existing : existing?.name) === name
    )) {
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

const fallbackWeeklyMenu = () => ({
  Monday: {
    day: "Monday",
    isPublished: true,
    meals: {
      breakfast: fallbackMeal(["Pasta / Upma", "Banana", "Orange"], "7:30 AM - 9:30 AM"),
      lunch: fallbackMeal(["Roti, Rice & Curd", "Kadhi Pakoda", "Radish Salad"], "12:30 PM - 2:30 PM"),
      snacks: fallbackMeal(["Tea", "Biscuit", "Toast"], "5:00 PM - 6:00 PM"),
      dinner: fallbackMeal(["Aloo Chole", "Puri", "Achari Onion", "Fried Chilli", "Kheer"], "7:30 PM - 9:30 PM"),
    },
  },
  Tuesday: {
    day: "Tuesday",
    isPublished: true,
    meals: {
      breakfast: fallbackMeal(["Samosa / Aloo Kachori", "Red & Green Chutney"], "7:30 AM - 9:30 AM"),
      lunch: fallbackMeal(["Aloo Methi", "Mixed Dal", "Rice"], "12:30 PM - 2:30 PM"),
      snacks: fallbackMeal(["Tea", "Biscuit", "Toast", "Bhelpuri"], "5:00 PM - 6:00 PM"),
      dinner: fallbackMeal(["Malai Kofta", "Jeera Rice", "Moong-Masoor Dal"], "7:30 PM - 9:30 PM"),
    },
  },
  Wednesday: {
    day: "Wednesday",
    isPublished: true,
    meals: {
      breakfast: fallbackMeal(["Paratha (Onion / Gobi)"], "7:30 AM - 9:30 AM"),
      lunch: fallbackMeal(["Aloo Palak", "Mixed Dal", "Veg Pulao", "Rice"], "12:30 PM - 2:30 PM"),
      snacks: fallbackMeal(["Tea", "Biscuit", "Toast"], "5:00 PM - 6:00 PM"),
      dinner: fallbackMeal(["Mixed Veg", "Dal Makhani", "Roti & Rice", "Gajar Halwa"], "7:30 PM - 9:30 PM"),
    },
  },
  Thursday: {
    day: "Thursday",
    isPublished: true,
    meals: {
      breakfast: fallbackMeal(["Aloo Puri", "Raita"], "7:30 AM - 9:30 AM"),
      lunch: fallbackMeal(["Rajma", "Cabbage Sabzi", "Rice"], "12:30 PM - 2:30 PM"),
      snacks: fallbackMeal(["Tea", "Biscuit", "Toast"], "5:00 PM - 6:00 PM"),
      dinner: fallbackMeal(["Matar Paneer", "Chole Dal", "Jeera Rice", "Roti", "Masoor Dal", "Makki Roti", "Gur"], "7:30 PM - 9:30 PM"),
    },
  },
  Friday: {
    day: "Friday",
    isPublished: true,
    meals: {
      breakfast: fallbackMeal(["Fried Idli", "Coconut Chutney"], "7:30 AM - 9:30 AM"),
      lunch: fallbackMeal(["Chole Rice", "Dal", "Roti"], "12:30 PM - 2:30 PM"),
      snacks: fallbackMeal(["Tea", "Biscuit", "Toast"], "5:00 PM - 6:00 PM"),
      dinner: fallbackMeal(["Aloo Paratha", "Tomato-Onion Chutney", "Curd", "Green Chutney", "Fried Rice"], "7:30 PM - 9:30 PM"),
    },
  },
  Saturday: {
    day: "Saturday",
    isPublished: true,
    meals: {
      breakfast: fallbackMeal(["Cheela"], "7:30 AM - 9:30 AM"),
      lunch: fallbackMeal(["Methi Paratha", "Curd", "Matar Paneer", "Chutney", "Fried Rice"], "12:30 PM - 2:30 PM"),
      snacks: fallbackMeal(["Tea", "Biscuit", "Toast"], "5:00 PM - 6:00 PM"),
      dinner: fallbackMeal(["Kadai Paneer", "Toor Dal", "Veg Biryani"], "7:30 PM - 9:30 PM"),
    },
  },
  Sunday: {
    day: "Sunday",
    isPublished: true,
    meals: {
      breakfast: fallbackMeal(["Poha"], "7:30 AM - 9:30 AM"),
      lunch: fallbackMeal(["Pav Bhaji", "Idli & Dosa with Sambar", "Dal Baati Churma", "Chole Matar & Aloo Tikki", "Golgappe"], "12:30 PM - 2:30 PM"),
      snacks: fallbackMeal(["Tea", "Biscuit", "Toast"], "5:00 PM - 6:00 PM"),
      dinner: fallbackMeal(["Gajar Matar", "Mixed Rice", "Chana Dal", "Roti"], "7:30 PM - 9:30 PM"),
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
