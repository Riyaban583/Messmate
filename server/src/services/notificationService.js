import { randomUUID } from "crypto";
import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { isMissingSchemaError } from "../utils/supabaseHelpers.js";

const buildRow = ({ recipientId, recipientRole, type, title, message, complaintId = null }) => ({
  id: `notif_${randomUUID()}`,
  recipient_id: recipientId,
  recipient_role: recipientRole,
  type,
  title: String(title || "").slice(0, 200),
  message: String(message || ""),
  complaint_id: complaintId || null,
  is_read: false,
});

export const insertNotifications = async (entries = []) => {
  if (!entries.length || !isSupabaseConfigured() || !supabase) return;
  try {
    const rows = entries.filter((e) => e?.recipientId && e?.recipientRole).map(buildRow);
    if (!rows.length) return;
    const { error } = await supabase.from("notifications").insert(rows);
    if (error) {
      if (isMissingSchemaError(error)) {
        console.warn("[Notification skipped: notifications table not migrated yet]");
        return;
      }
      console.error("[Notification insert error]", error.message);
    }
  } catch (err) {
    console.error("[Notification error]", err.message);
  }
};

export const notifyUser = async ({ recipientId, recipientRole, type, title, message, complaintId = null }) => {
  if (!recipientId || !recipientRole) return;
  await insertNotifications([{ recipientId, recipientRole, type, title, message, complaintId }]);
};

export const notifyUsersByRole = async (role, { type, title, message, complaintId = null, excludeUserId = null }) => {
  if (!isSupabaseConfigured() || !supabase) return;
  try {
    const query = supabase.from("users").select("id, is_active").eq("role", role);
    const { data, error } = await query;
    if (error || !Array.isArray(data)) return;

    const entries = data
      .filter((u) => u.id && u.id !== excludeUserId && u.is_active !== false)
      .map((u) => ({
        recipientId: u.id,
        recipientRole: role,
        type,
        title,
        message,
        complaintId,
      }));
    await insertNotifications(entries);
  } catch (err) {
    console.error("[Role notification error]", err.message);
  }
};
