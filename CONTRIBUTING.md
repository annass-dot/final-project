# Contributing

## Branching
* `main` is always deployable. It is protected: changes go through pull requests only.
* Create one branch per feature or fix:
  `feature/chat-typing-indicator`, `fix/refresh-token-race`, `docs/erd`, `test/rbac`.

## Workflow
```bash
git switch main && git pull
git switch -c feature/<short-topic>
# ...work, commit small logical steps...
git push -u origin feature/<short-topic>
# open a PR on GitHub → CI runs → a teammate reviews → squash & merge
```

## Commit messages
Use the [Conventional Commits](https://www.conventionalcommits.org) style:
`feat(chat): add typing indicator`, `fix(auth): share refresh request`, `test(cars): cover NoSQL injection`, `docs: add ERD`.

## Definition of done
* `npm test` passes in `backend/` and `frontend/`; `npm run build` passes in `frontend/`.
* New endpoints are documented in `backend/docs/openapi.yaml` and protected by `authenticate` / `authorize`.
* UI works at 375 px, 768 px and 1440 px and is keyboard accessible.
* No secrets in the diff.
