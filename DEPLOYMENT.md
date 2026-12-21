# Shared site content

The admin panel and public site read and save content through the Python server, so uploaded images and edits are shared across desktop and mobile browsers.

Run locally with `python server.py`, then open `http://localhost:8080`. The default admin login is `admin` / `admin`.

Before deploying, set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in the hosting service. The server stores content in `site-data.json` by default. On Railway, attach a persistent volume mounted at `/data` and set `DATA_FILE=/data/site-data.json`; without a volume, content may be lost when the service is redeployed.

After signing in, the admin panel remembers that browser until you log out or the server restarts. Use this only on a personal device.
