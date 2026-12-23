# ARCHITECTURE DECISIONS

Each heavy match has a dedicated Node worker and a bounded slot until exit. FIELD_WORKERS accepts 1–8. Per-room routing stays on the main thread. Production remains unchanged until verification. Set FIELD_WORKERS=1 to restore serial admission. Local checkpoint branch uses tmp/marathon.index to avoid altering existing staging.


Preview tooling uses a Vite-only local account fixture and a loopback server with in-process sample identity reads. The fixture is omitted from Docker and the release build. No player keys or cloud writes. Production always authenticates with Supabase. Keep the deployment image and frontend protocol in sync. Rollback should restore both previous image and Pages parent. No schema rollback is required.
