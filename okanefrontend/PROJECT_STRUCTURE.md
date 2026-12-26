# Okane Notification Architecture

The notification flow is persisted end to end:

`Financial event -> Notification API -> Backend Notification Service -> PostgreSQL notifications -> Notification Bell`

Frontend

- `src/services/notificationApi.js` is the single frontend API client.
- `src/components/NotificationBell.jsx` polls the unread count and recent items, marks items read, follows `actionUrl`, and links to `/notifications`.
- `src/pages/Dashboard/Notifications.jsx` provides the bounded full inbox.
- The existing Profile notification settings persist through `/users/notification-preferences`.

Backend

- `Notification` and `NotificationType` model the persisted record and the eleven supported types.
- `NotificationService` owns creation, preference checks, dedupe keys, retrieval, read/delete operations, event hooks, deadline checks, and monthly summaries.
- `NotificationController` exposes the authenticated notification API. All user identity comes from `Principal`; no request can select another user.
- `NotificationPreferenceController` stores preferences in the existing user preference column while keeping security alerts forced on.

Database

Run `okanebackend/migration.sql` to create `notifications`. It adds a user foreign key, user/read and user/created indexes, and a `(user_id, dedupe_key)` uniqueness constraint.
