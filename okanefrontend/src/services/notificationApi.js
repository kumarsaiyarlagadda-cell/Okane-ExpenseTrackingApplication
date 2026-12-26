import API from "../api";

export const notificationApi = {
  list: (limit = 25) => API.get("/notifications?limit=" + limit),
  unreadCount: () => API.get("/notifications/unread-count"),
  markRead: (id) => API.patch("/notifications/" + id + "/read"),
  markAllRead: () => API.patch("/notifications/read-all"),
  remove: (id) => API.delete("/notifications/" + id),
  refresh: () => API.post("/notifications/refresh"),
  syncStatus: () => API.post("/notifications/sync-status"),
  getPreferences: () => API.get("/users/notification-preferences"),
  savePreferences: (preferences) => API.put("/users/notification-preferences", preferences),
};
