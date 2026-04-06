## Build and Development Commands
- Assume local live-changing compose with volume is running to test functionality.
- Repo doesn't have or need testing at this moment.
- DO NOT edit `pyproject.toml` to add dependency's
- run `uv add package_name` for package installation. Make sure to run `uv sync` afterwards.

## Coding Style & Naming Conventions
- Never use Isinstance to perform type checking as we are running basedpyright in strict mode to catch type problems beforehand
- Don't redo changes already made unless a linter / static type checker indicates a problem.
- Python code follows PEP 8 with 4-space indentation and 100-char line length.
- Lint/formatting uses `ruff` with configuration inside `pyproject.toml`. Use `uv run ruff check --fix .` for linting.
- Static type checking uses `basedpyright` in strict mode. Use `uv run basedpyright` to check for problems.
- Always run ruff and basedpyright after applying changes, from repo root.
- When updating the real ML API surface, keep the mock compatibility service in `src/tender_ml_mock/` in sync with the same endpoints, methods, request models, and response shapes.
