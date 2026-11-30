# API overview

Full interactive documentation, generated from the code, is at <http://localhost:8000/docs>.

- **Auth:** every endpoint except `/api/auth/users`, `/api/auth/login` and `/api/health` needs
  `Authorization: Bearer <jwt>`.
- **Roles:** checked on the server.
- **Errors:** `{"detail": "what happened and what to do", "reasons": [...]}`.

| Area | Endpoint | Roles |
|---|---|---|
| Auth | `GET /api/auth/users`, `POST /api/auth/login {employee_id}`, `GET /api/auth/me` | all (login rate limited) |
| Projects | `GET /api/projects?scope=active\|all\|after_sales\|archived`, `GET /api/projects/{id}` | pm |
| | `POST /api/projects` (create), `PUT /api/projects/{id}/lines`, `POST /api/projects/check-kit` | pm |
| | `POST /api/projects/{id}/actions/{action}`: propose_date, accept, request_stock, final_check, archive | pm |
| | `GET /api/ranking` (M2), `GET /api/events`, `GET /api/map`, `GET /api/archive`, `GET /api/templates` | pm |
| Incidents | `POST /api/incidents {project_id, type, description, lines?}` | any role |
| Dispatch | `POST /api/dispatch/propose {day, project_ids?, force?}`, `GET /api/dispatch/day/{day}` | pm |
| | `POST /api/dispatch/{id}/approve`, `…/reject`, `POST /api/dispatch/breakdown`, `GET /api/dispatch/resources` | pm |
| Warehouse | `GET /api/warehouse/queue`, `GET /api/warehouse/carts/{id}`, `POST …/light {line_id}` | wh1, wh2 (own warehouse only) |
| | `POST …/scan {line_id, qr, qty, direction}`, `POST …/approve`, `GET …/label` | wh1, wh2 |
| | `GET /api/warehouse/shelf`, `/items`, `/qr-codes`, `POST /api/warehouse/counts` | wh1, wh2 |
| Crew | `GET /api/crew/missions`, `POST /api/crew/consent` | crew (own trips only) |
| | `POST /api/crew/missions/{id}/depart`, `arrive`, `photo` (multipart), `timer/start\|stop`, `finish` | crew |
| Gate | `POST /api/gate/scan {uid}`, `GET /api/gate/tags` | crew, pm |
| Purchasing | `GET /api/purchasing/forecast` (M4), `/analytics` (M5), `/orders`, `/inventory` | purchasing, pm |
| | `POST /api/purchasing/orders {sku, qty}`, `POST /api/purchasing/orders/{id}/receive` | purchasing |
| Admin | `GET /api/admin/settings`, `PUT /api/admin/settings/{key}`, `GET /api/admin/hardware`, `PUT /api/admin/gps-speed`, `GET /api/admin/rules` | pm |
| Live | `GET /api/stream` (SSE, `?token=`), `GET /api/notifications`, `POST /api/notifications/read` | all |
| Photos | `GET /api/photos/{id}` | pm, crew of that project |
