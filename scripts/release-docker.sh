#!/usr/bin/env bash
# Build the production image on this machine and push to GHCR.
# The VPS never compiles — it only pulls.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

IMAGE="${IMAGE:-ghcr.io/janrosellcaba/sports-trackr}"
TAG="${TAG:-latest}"
GIT_SHA="$(git rev-parse --short HEAD)"

echo "==> Running tests (the release stops if any fail)"
npm test

echo "==> Building ${IMAGE}:${TAG} (also tagging :${GIT_SHA})"
docker build \
  --platform linux/amd64 \
  -t "${IMAGE}:${TAG}" \
  -t "${IMAGE}:${GIT_SHA}" \
  .

echo "==> Pushing ${IMAGE}:${TAG} and :${GIT_SHA}"
docker push "${IMAGE}:${TAG}"
docker push "${IMAGE}:${GIT_SHA}"

echo "✅ Image ready. On the VPS run: ./deploy.sh"
