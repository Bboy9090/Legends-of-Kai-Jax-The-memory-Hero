# AGENTS.md

## Cursor Cloud specific instructions

### Services overview

| Service | Path | Tech | Port | Notes |
|---|---|---|---|---|
| 3D Game Client | `apps/web/` | React + Vite + Three.js | 5000 | **Primary product.** Self-contained, no backend needed. |
| Game Hub Frontend | `frontend/` | React + CRA/CRACO | 3000 | Lore/info hub. Requires backend API via `REACT_APP_BACKEND_URL`. |
| Backend API | `backend/server.py` | FastAPI + uvicorn | 8000 | Requires MongoDB (`MONGO_URL`, `DB_NAME` in `backend/.env`). |

### Running the 3D Game Client (primary)

```bash
cd apps/web && npx vite --host 0.0.0.0 --port 5000
```

This is the main product and is fully self-contained — all game data is embedded in TypeScript source files. No backend or database needed.

### Running the backend + Game Hub frontend (optional)

The backend requires a running MongoDB instance. Set env vars `MONGO_URL` and `DB_NAME` in `backend/.env`, then:

```bash
cd backend && uvicorn server:app --host 0.0.0.0 --port 8000
cd frontend && REACT_APP_BACKEND_URL=http://localhost:8000 yarn start
```

### Validation and testing

See `README.md` and `copilot-instructions.md` for canonical validation commands. Key commands:

```bash
python3 validate_all.py          # Comprehensive validation (characters + schema + cross-check)
python3 validate_characters.py   # Character data only
python3 test_schema_validation.py # Story schema only
cd apps/web && npx vite build    # Build check for 3D game client
cd frontend && npx craco build   # Build check for Game Hub frontend
```

### Gotchas

- The `emergentintegrations` Python package in `backend/requirements.txt` is a private/custom package not available on PyPI. Install core backend deps individually: `pip install fastapi uvicorn motor python-dotenv pydantic python-jose passlib python-multipart`.
- `backend/requirements.txt` has pinned version conflicts (e.g., `fastapi==0.110.1` vs `starlette==0.49.1`). Install without strict version pins.
- TypeScript strict mode (`tsc -b`) in `apps/web` shows pre-existing type errors (Three.js type mismatches). Vite builds fine since it skips strict TS checks.
- The frontend (`frontend/`) has ESLint 9.x as devDependency but no `eslint.config.js` — linting is handled internally by `react-scripts`/CRACO.
- `~/.local/bin` must be on `PATH` for Python tools (uvicorn, flake8, etc.).
- No automated test files exist in `apps/web` or `frontend`.

## Product identity governance

Read BRAND_POLICY.md, product-identity.json and ZERO_ILLUSION_STANDARD.md. Use the approved full franchise title in reports and preserve original canon/artwork and active branches. Source metadata is not proof of a playable or release-qualified build.

## Multi-Agent Single-Lane Protocol (Mandatory Across Antigravity, ChatGPT/Codex & Claude)

To prevent duplicate rewrites and drifting parallel branches, **every agent working on this repository must follow these 4 rules**:

1. **Max 1 Open PR Per Game (Always Branch From `origin/main`):**
   - Check `gh pr list` before starting. If a feature/fix PR is already open, merge or close it first instead of opening a second PR.
   - Always start new work from fresh `origin/main` (`git fetch origin && git checkout -B <branch> origin/main`). **Never** branch off an older feature branch.
2. **Split Roles, Single PR Branch:**
   - **Builder** (e.g., Antigravity or Codex) implements features on the active PR branch.
   - **Reviewer / QA** (e.g., Claude or ChatGPT) runs tests/audits and pushes fixes to that **exact same PR branch** — never create a competing side branch.
3. **Update `CURRENT_STATE.md` on Every Merge:**
   - Every merged PR must update `CURRENT_STATE.md` at the repo root with the blessed `main` SHA, what currently works, canon/visual locks, and the next single priority task.
   - Always read `CURRENT_STATE.md` first before changing any code.
4. **One Local Checkout Per Game:**
   - Keep a single local working folder synced to `origin/main` after each merge. Delete temporary/duplicate working copies once verified merged.


## Owner gameplay lock — no novel missions (2026-12-31)

The playable game must not mount reading-only Bloodward chapter missions, even in an optional archive, or award mission progress for reading. Keep original novel material and validated legacy save receipts intact outside playable navigation. Only actual gameplay missions may enter the quest list; do not stage fake combat or invent canon to fill a missing level. Prevent stale chapter routes from reopening, and regression-test the route denial and legacy save preservation.
