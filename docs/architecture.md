# Architecture

```mermaid
flowchart LR
    subgraph Browser["One React app (Vite, TypeScript, Tailwind), one route group per role"]
        PM["Project manager"]
        W1["Warehouse 1 (blue)"]
        W2["Warehouse 2 (orange)"]
        BUY["Purchasing"]
        CREW["Crew PWA"]
        TWIN["Virtual shelf, gate, tower"]
    end
    API["FastAPI: role guard on every endpoint"]
    SM["state_machine.py (all transitions)"]
    ENG["Engines M1 compat, M2 rank, M3 dispatch (OR-Tools), M4 forecast, M5 analytics"]
    HW["hardware.py: fake twins or MQTT (appendix A)"]
    DB[("SQLite WAL")]
    SSE["SSE stream"]
    Browser -->|"REST + JWT"| API
    API --> SM --> DB
    SM --> ENG
    API --> HW
    HW --> SSE
    SM --> SSE
    SSE --> Browser
    TWIN -.-> SSE
```

## Project card state machine

```mermaid
stateDiagram-v2
    [*] --> NEW: create (0%)
    NEW --> DATE_PROPOSED: propose date (5%)
    DATE_PROPOSED --> DATE_PROPOSED: delay / idle alert
    DATE_PROPOSED --> ACCEPTED: accept, M1 passes (10%)
    ACCEPTED --> STOCK_REQUESTED: send to warehouses, STEG approved R11 (15%)
    STOCK_REQUESTED --> PARTIAL_PICKED: first cart approved (25%)
    PARTIAL_PICKED --> MERGED: all carts approved, box colour (55%)
    MERGED --> DISPATCH_APPROVED: approve M3 proposal (70%)
    DISPATCH_APPROVED --> MERGED: vehicle breakdown, re-dispatch
    DISPATCH_APPROVED --> LOADED: gate check, crew + truck + kit, M1 on picked kit (85%)
    LOADED --> ON_SITE: arrival, GPS with consent (90%)
    ON_SITE --> INSTALLED: before + after photos, timer, back at warehouse (95%)
    INSTALLED --> DONE: final check + remaining payment (100%)
    DONE --> AFTER_SALES: automatic
    AFTER_SALES --> ARCHIVED: warranty ended (or demo override)
    STOCK_REQUESTED --> STOCK_REQUESTED: incident
    PARTIAL_PICKED --> STOCK_REQUESTED: incident (red ticket)
    MERGED --> STOCK_REQUESTED: incident
    LOADED --> STOCK_REQUESTED: incident
    ON_SITE --> STOCK_REQUESTED: incident
```

Every transition checks the role and the current state, runs its guard, writes an `event` row (who,
when, from, to, detail), updates `progress_pct` and pushes an SSE message.

## Data model (main tables)

```mermaid
erDiagram
    CLIENT ||--o{ PROJECT : orders
    PROJECT ||--o{ PROJECT_LINE : needs
    PROJECT ||--o{ CART : has
    CART ||--o{ CART_LINE : contains
    PROJECT ||--o{ DISPATCH : gets
    DISPATCH ||--o{ DISPATCH_CREW : includes
    PROJECT ||--o{ EVENT : logs
    PROJECT ||--o{ PHOTO : has
    PROJECT ||--o{ INCIDENT : may_have
    ITEM ||--o{ STOCK_MOVEMENT : moves
    ITEM ||--o{ CART_LINE : picked_as
    SUPPLIER ||--o{ ITEM : supplies
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    EMPLOYEE ||--o{ DISPATCH_CREW : works_in
    VEHICLE ||--o{ DISPATCH : used_by
```

The client name lives only in `client`. Warehouse endpoints never join it (privacy rule R03, with a
test).

## Hardware twins vs real hardware
`services/hardware.py` publishes the exact appendix-A payloads (`gpc/{wh}/led/set`, `…/led/clear`,
`gpc/gate/feedback`, `gpc/tower/set`). In fake mode they go to the browser over SSE. In mqtt mode
the same function publishes them to the broker. The gate endpoint accepts only a UID, looked up in
`rfid_tags`. Switching to real hardware changes nothing else.
