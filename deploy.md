# Deployment guide

Livrent is a static browser application. Build it with Node.js, then publish the
generated `dist/` directory. EPUB parsing/editing, PDF generation, saved plans,
and custom artwork stay in the visitor's browser; the host does not receive book
files or provide an application API. Normal web requests still reach the host,
and the browser sends its locale and opaque saved-plan-index cookies with
same-origin requests.

This guide covers GitHub Pages through Actions and a Linux MiniServer on a
private/home network. MiniServer network setup is different for IPv4
port-forwarding and direct IPv6; follow the matching section below.

## Prerequisites and local check

- A clean checkout of this repository.
- A supported Node.js LTS release and its matching npm.
- For MiniServer hosting, a domain name is recommended for HTTPS.

From the repository root:

```sh
npm ci
npm test
npm run build
npm run serve
```

The local preview is `http://localhost:4173` by default. Stop it with Ctrl+C.
For GitHub Pages and Nginx static hosting, deploy `dist/`, not the development
source tree. The systemd option also needs the private Node server files on the
MiniServer; Nginx serves only the generated site and proxies requests to them.

## GitHub Pages with Actions

### Path limitation

Livrent uses root-absolute URLs for pages and assets. A repository project site
at `https://OWNER.github.io/REPOSITORY/` is therefore **not supported**; do not
try to fix it by changing the artifact path. Use either:

- a user/organization site whose repository is named `OWNER.github.io`; or
- a custom domain configured for this Pages site and served from the domain
  root.

For this repository (`Myrly/avent-chapters`), the default project URL includes
`/avent-chapters/` and will not work without a root-path custom domain or
renaming/moving the site to a user/organization Pages repository.

### Configure Pages

1. In the repository, open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. If using a custom domain, configure its DNS and Pages custom-domain setting
   using GitHub's current custom-domain instructions. Wait for DNS to resolve
   before enabling HTTPS.
4. Add the workflow below as `.github/workflows/pages.yml`. Replace `main` if
   the deployment branch is different.
5. Push to that branch, or run the workflow with **Actions → Deploy Livrent to
   GitHub Pages → Run workflow**.

```yaml
name: Deploy Livrent to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - run: touch dist/.nojekyll
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v4
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy Pages artifact
        id: deployment
        uses: actions/deploy-pages@v4
```

The workflow builds and tests the project, then publishes only `dist/`. The
deploy job needs both `pages: write` and `id-token: write`; keep it dependent on
the build job so it waits for the uploaded artifact. Action major versions and
the Node version above follow the official examples/current releases; review
them periodically as GitHub updates supported versions.

### Verify and update

- In **Actions**, confirm both `build` and `deploy` jobs succeeded.
- Open the URL shown in the `github-pages` deployment environment. Confirm the
  home page, navigation, CSS, artwork gallery, and language selector load.
- For a custom domain, verify its DNS records and use **Settings → Pages** to
  confirm the domain and HTTPS status.
- Every push to the configured branch rebuilds and redeploys. To roll forward,
  push the intended source changes; to roll back, revert them and push again.

If deployment fails, check that Pages source is **GitHub Actions**, the deploy
job has the required permissions and `needs: build`, and the build artifact
path is exactly `dist`. If the page loads without styling or scripts, confirm
that it is served at the domain root, not under `/REPOSITORY/`.

## Linux MiniServer

The recommended setup is Nginx serving the static build. Choose either IPv4
port-forwarding or direct IPv6 exposure below; a dual-stack host can use both.
Do not expose the app's Node port (`4173`) to the Internet.

### Network setup: IPv4 with router port-forwarding

1. Give the MiniServer a stable private IPv4 address, preferably with a DHCP
   reservation in the router. For example, reserve `192.168.1.50`; use the
   address range and router UI appropriate to your network.
2. Confirm the router has a public IPv4 address. If its WAN address is private
   or in the carrier-grade NAT range, ordinary inbound port-forwarding will not
   work. Ask the ISP for a public IPv4 address, or use a separately managed
   reachable IPv6 path if available.
3. Create router forwarding rules for **TCP 80 → MiniServer:80** and
   **TCP 443 → MiniServer:443**. These rules send only web traffic to the
   server. Do not forward SSH, the router's admin interface, or TCP 4173.
4. Allow TCP 80 and 443 in the MiniServer's host firewall. Keep other inbound
   ports closed unless separately required and secured.
5. Create an `A` DNS record for your hostname pointing to the public IPv4
   address. If the ISP changes that address, use a reputable dynamic-DNS
   updater and ensure it updates the record.
6. Test from outside the home network (for example, a phone with Wi-Fi off).
   Some routers do not support connecting back to their own public address
   from inside the LAN.

### Network setup: direct IPv6

IPv6 is routed directly to the MiniServer; it does not use IPv4-style NAT or
router port-forwarding. The router and host firewalls still need explicit,
narrow inbound rules.

1. Confirm the ISP and router provide globally routed IPv6. Give the server a
   stable address within the delegated prefix, or configure dynamic DNS to
   track prefix/address changes. Do not publish a link-local (`fe80::/10`) or
   private/ULA (`fc00::/7`) address; those are not publicly reachable.
2. In the router's IPv6 firewall, allow inbound TCP 80 and 443 to the
   MiniServer's specific global IPv6 address. This is a firewall rule, not a
   port-forward/NAT rule. Add matching host-firewall rules.
3. Preserve the ICMPv6 traffic required for IPv6 neighbor discovery and path
   MTU handling; do not block all ICMPv6 as a shortcut.
4. Create an `AAAA` DNS record pointing to the MiniServer's global IPv6 address.
   Publish it only after the service and firewall work from an external
   IPv6-capable network. If the ISP changes the IPv6 prefix, keep the record
   updated.
5. Test from outside the LAN on a network with IPv6. If the hostname also has
   an `A` record, verify the IPv4 path independently; an unreachable address
   family can make some visitors experience timeouts.

For either network path, use a domain and HTTPS for public access. Obtain a
certificate through a trusted ACME client or your certificate provider, keep
renewal working, and permit inbound TCP 80/443 as required by the chosen
validation method. Router and firewall interfaces differ by vendor and Linux
distribution; apply the rules to the correct interface and address family.
For example, on a host that uses UFW with IPv6 enabled, `sudo ufw allow 80/tcp`
and `sudo ufw allow 443/tcp` allow the web ports; verify the rules with
`sudo ufw status`. Do not add a rule opening TCP 4173.

### Option A: Nginx serves `dist/` (recommended)

Install Nginx using your distribution's package manager. These are examples,
not universal commands:

```sh
# Debian/Ubuntu
sudo apt update
sudo apt install nginx rsync

# Fedora/RHEL family
sudo dnf install nginx rsync

sudo systemctl enable --now nginx
```

Build and test on the MiniServer or another trusted build machine, then copy
the generated files to a dedicated document root:

```sh
npm ci
npm test
npm run build
sudo install -d -m 755 /var/www/livrent
sudo rsync -a --delete dist/ /var/www/livrent/
```

`rsync --delete` removes stale files **inside the destination**. Confirm that
`/var/www/livrent/` is the dedicated Livrent document root before running it.
If `rsync` is unavailable, install it using the distribution's package manager
or copy the contents of `dist/` with an equivalent method.

Create an Nginx server block, for example
`/etc/nginx/conf.d/livrent.conf` (common on RHEL-family systems) or
`/etc/nginx/sites-available/livrent` (common on Debian-family systems):

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name YOUR_DOMAIN;

    root /var/www/livrent;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Replace `YOUR_DOMAIN`. Enable the site using your distribution's Nginx layout,
then validate and reload:

```sh
sudo nginx -t
sudo systemctl reload nginx
```

Configure HTTPS for IPv4, IPv6, or both as appropriate; the TLS server block
must listen on the address families you publish in DNS. Distribution-specific
ACME/certificate installation commands vary. For example, a distribution's
Certbot Nginx integration can obtain a certificate and update the server block;
follow its current instructions rather than copying certificate paths from
another host. Keep the certificate renewal timer/service enabled. On updates,
rebuild, sync the new `dist/` to the same document root, then run `nginx -t`
and reload Nginx.

### Option B: systemd runs the Node static server behind Nginx

Use this alternative when you specifically want the existing Node server. The
systemd service serves the generated `dist/` directory; it is not an API or
application backend. Keep Nginx as the public TLS endpoint and proxy to the
Node service locally.

Install a supported Node.js LTS release. Place the project at `/opt/livrent`
(or replace that path consistently below), make the project files and `dist/`
readable by an existing unprivileged service account named `livrent` (or
replace `User` and `Group` below), then build:

If that account does not exist, create a dedicated system account using your
distribution's account-management tool; for example:

```sh
sudo useradd --system --user-group --home-dir /opt/livrent \
  --no-create-home --shell /usr/sbin/nologin livrent
```

```sh
cd /opt/livrent
npm ci
npm test
npm run build
```

Create `/etc/systemd/system/livrent.service`. Replace `livrent` with the
unprivileged service account you chose, and set `ExecStart` to the installed
Node executable path from `command -v node`. Install Node system-wide so
systemd can find it reliably; it does not load an interactive user's shell
profile.

```ini
[Unit]
Description=Livrent static site
After=network.target

[Service]
Type=simple
User=livrent
Group=livrent
WorkingDirectory=/opt/livrent
Environment=PORT=4173
ExecStart=/usr/bin/node /opt/livrent/scripts/serve.js
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
```

Load and start the service:

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now livrent
sudo systemctl status livrent
curl -I http://127.0.0.1:4173/
```

Configure Nginx with the same IPv4/IPv6 `listen` directives and domain as
above, but proxy the site requests to the local Node server:

```nginx
location / {
    proxy_pass http://127.0.0.1:4173;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Keep router rules limited to TCP 80/443 and block inbound TCP 4173 in the host
firewall. The current Node server listens on its configured port without a
loopback-only bind option, so the firewall must prevent direct LAN/WAN access
to 4173; Nginx is the public TLS endpoint. After rebuilding for an update,
restart the service and reload Nginx:

```sh
sudo systemctl restart livrent
sudo nginx -t
sudo systemctl reload nginx
sudo journalctl -u livrent -n 50 --no-pager
```

The unit-file paths and service-account setup are Linux conventions, but account
creation, Nginx site enabling, firewall commands, and package installation are
distribution-specific. Use the MiniServer's distribution documentation rather
than copying commands intended for another distribution.

## Final verification and troubleshooting

From a client outside the home network, verify DNS and HTTPS. Run only the
address-family checks that you configured:

```sh
dig +short A YOUR_DOMAIN
dig +short AAAA YOUR_DOMAIN
curl -4 -I https://YOUR_DOMAIN
curl -6 -I https://YOUR_DOMAIN
```

Also open the site in a browser and check navigation, styles, images, EPUB
preview/edit/download, PDF generation, and the language selector. For failures,
check in this order:

1. DNS records point to the current public address; remove stale `A`/`AAAA`
   records.
2. The router forwards IPv4 ports or permits the specific IPv6 destination,
   and the host firewall allows the same ports.
3. Nginx has valid configuration and a renewed certificate; use
   `sudo nginx -t` and the distribution's Nginx/systemd logs.
4. For the Node option, confirm the service is active, `PORT=4173` is not
   exposed externally, and the Nginx proxy target matches the local service.
5. Confirm the deployed document root contains the current build's `index.html`
   and assets. A missing style/script usually means a wrong root or an
   unsupported GitHub Pages `/REPOSITORY/` URL.

## References

- [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [GitHub Pages custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)
- [Nginx: serving static content](https://docs.nginx.com/nginx/admin-guide/web-server/serving-static-content/)
- [systemd service unit documentation](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)
- [Node.js downloads](https://nodejs.org/en/download)
