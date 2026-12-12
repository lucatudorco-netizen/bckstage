# Reverse proxy for bck.atlas-scales.ro

The server already runs a proxy on 80/443, so Backstage only listens on localhost:

- web: `127.0.0.1:3100`
- api: `127.0.0.1:4100`

Send `/api/*` to the api and everything else to web. Uploads go up to 500 MB, and long requests (uploads, video) need generous timeouts. Pick the block that matches the proxy on the server.

## Caddy

```caddy
bck.atlas-scales.ro {
	encode zstd gzip
	request_body {
		max_size 500MB
	}
	handle /api/* {
		reverse_proxy 127.0.0.1:4100 {
			transport http {
				read_timeout 30m
				write_timeout 30m
			}
		}
	}
	handle {
		reverse_proxy 127.0.0.1:3100
	}
}
```

## nginx

```nginx
server {
    listen 443 ssl http2;
    server_name bck.atlas-scales.ro;
    # ssl_certificate ... (certbot)

    client_max_body_size 500m;

    location /api/ {
        proxy_pass http://127.0.0.1:4100;
        proxy_request_buffering off;   # stream big uploads instead of buffering them
        proxy_read_timeout 1800s;
        proxy_send_timeout 1800s;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## Traefik (labels on a router)

Route `Host(`bck.atlas-scales.ro`) && PathPrefix(`/api`)` to `http://127.0.0.1:4100`, the rest to `http://127.0.0.1:3100`, and raise the entrypoint's `respondingTimeouts.readTimeout` to `30m`.

## Server `.env`

Same keys as `.env.example`, with:

```
APP_URL=https://bck.atlas-scales.ro
BETTER_AUTH_URL=https://bck.atlas-scales.ro
POSTGRES_PASSWORD=<long random string>
DEMO_MODE=true          # false hides demo logins and /api/dev/*
LIVE_INTEGRATIONS=      # empty = everything simulated, no credits spent
```

Cookies are `Secure` in production, so the site must be served over HTTPS for login to work.
