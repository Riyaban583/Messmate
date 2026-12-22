export const isMissingSchemaError = (error) => {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "PGRST204" ||
    code === "PGRST205" ||
    code === "42703" ||
    code === "42P01" ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
};

export const migrationRequiredMessage =
  "Database schema update required. Please run supabase/staff_migration.sql in your Supabase SQL Editor.";
