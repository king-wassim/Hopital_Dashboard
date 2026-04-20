# Contributing

## Branching

- Create short-lived branches from `main`
- Use clear names, for example: `feat/auth-refresh-token` or `fix/patient-validation`

## Commit Message Convention

Use Conventional Commits style:

- `feat: ...`
- `fix: ...`
- `refactor: ...`
- `docs: ...`
- `chore: ...`

Example:

`feat(api): add hospital-scoped patient uniqueness check`

## Pull Request Checklist

Before opening a pull request, verify:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

Also include:

- Summary of change and motivation
- Screenshots for UI changes
- Notes about migration or environment changes if applicable

## Coding Standards

- Keep functions small and focused
- Prefer explicit typing over `any`
- Avoid hidden side effects in service methods
- Add comments only for non-obvious logic

## Security Notes

- Never commit real secrets or production credentials
- Rotate `JWT_SECRET` in non-local environments
- Keep `.env.local` out of version control
