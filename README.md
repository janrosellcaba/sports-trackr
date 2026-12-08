# Sports Trackr

Keep track of all your daily sport sessions.
Find it at [sport.janrosell.com](https://sport.janrosell.com)

> nextjs + sqlite · Docker on the VPS

## Deploy

Build and push the image from your laptop (the server never compiles):

```bash
./scripts/release-docker.sh
```

On the VPS (`ion`):

```bash
cd ~/sports-trackr && ./deploy.sh
```

SQLite lives in `~/sports-trackr/data/dev.db` (bind-mounted). Deploy backs it up before any additive schema sync.
