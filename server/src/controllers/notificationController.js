import { supabase, isSupabaseConfigured } from "../config/supabase.js";
import { isMissingSchemaError, migrationRequiredMessage } from "../utils/supabaseHelpers.js";

const mapNotification = (n) => ({
  id: n.id,
  recipientId: n.recipient_id,
  recipientRole: n.recipient_role,
  type: n.type,
  title: n.title,
  message: n.message,
  complaintId: n.complaint_id,
  isRead: Boolean(n.is_read),
  createdAt: n.created_at,
});

export const getMyNotifications = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const limit = Math.min(Number(req.query.limit) || 40, 100);
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("recipient_id", req.user.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(200).json({
          success: true,
          notifications: [],
          unreadCount: 0,
          migrationPending: true,
          message: migrationRequiredMessage,
        });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    const notifications = (data || []).map(mapNotification);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { id } = req.params;
    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .eq("recipient_id", req.user.id)
      .select("*")
      .maybeSingle();

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(503).json({ success: false, message: migrationRequiredMessage });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    if (!data) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }

    return res.status(200).json({
      success: true,
      notification: mapNotification(data),
    });
  } catch (err) {
    next(err);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    if (!isSupabaseConfigured() || !supabase) {
      return res.status(503).json({ success: false, message: "Supabase database is not configured." });
    }

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", req.user.id)
      .eq("is_read", false);

    if (error) {
      if (isMissingSchemaError(error)) {
        return res.status(200).json({ success: true, migrationPending: true });
      }
      return res.status(500).json({ success: false, message: error.message });
    }

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (err) {
    next(err);
  }
};
