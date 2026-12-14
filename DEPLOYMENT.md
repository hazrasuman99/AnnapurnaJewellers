# Going live on www.annapurnajewellers.com

The code no longer assumes `localhost`. Every address and secret comes from settings, with
the local development values as defaults, so nothing changes on your own machine.

On the server, set the values below as **environment variables**. A `:` in a setting name becomes
`__` (two underscores) in an environment variable, e.g. `App:PublicUrl` → `App__PublicUrl`.
Environment variables override `appsettings.json`, so the real secrets never need to be in git.

## 1. The website address

| Setting | Used by | Live value |
|---|---|---|
| `App__PublicUrl` | User Service (verify-email and reset-password links), Order Service (links in order emails) | `https://www.annapurnajewellers.com` |
| `Cors__AllowedOrigins__0` | Gateway, User, Product, Order and Payment Services | `https://www.annapurnajewellers.com` |
| `Cors__AllowedOrigins__1` | same | `https://annapurnajewellers.com` |

## 2. Secrets: change all of these from the development values

| Setting | Services | Note |
|---|---|---|
| `ConnectionStrings__DefaultConnection` | User, Product, Order, Payment, Cart | New database password (not `admin`) |
| `ConnectionStrings__NotificationDb` | Notification | |
| `Jwt__Key` / `Jwt__SecretKey` | **all** services, same value everywhere | A new long random string (at least 32 characters) |
| `Seed__AdminEmail`, `Seed__AdminPassword` | User Service | Only used to create the admin on an **empty** database. On a copied database, change the admin password after the first sign-in instead |
| `Razorpay__KeyId`, `Razorpay__KeySecret`, `Razorpay__WebhookSecret` | Payment | **Live** keys, not test keys |
| `Email__SmtpHost`, `Email__SmtpPort`, `Email__Username`, `Email__Password`, `Email__From` | User, Order | |
| `TwoFactor__ApiKey`, `WhatsApp__AccessToken`, `Shiprocket__Email`, `Shiprocket__Password` | as configured | |

Check each service's `appsettings.json` for the exact JWT setting name it reads (`Jwt:Key` or `Jwt:SecretKey`).

## 3. Service-to-service addresses

These default to the local ports and only need setting if the services run on other hosts or ports.

| Setting | Service | Default |
|---|---|---|
| `ReverseProxy__Clusters__…__Address` | Gateway | `http://localhost:500x/` (see `Gateway/appsettings.json`) |
| `Services__ProductService` | Order, Payment | `http://localhost:5001` |
| `Services__Gateway` | Order | `http://localhost:5000` |
| `Services__ProductServiceUrl` | Cart | `http://localhost:5001` |
| `Services__ImageService` | Product | `http://localhost:5003` |

## 4. The website (frontend)

Build it with `npm run build` in `Frontend/` and serve the `dist/` folder.

- The site calls the API at `/api` on its own address. The simplest setup is one web server
  (e.g. Nginx or Caddy) for `www.annapurnajewellers.com` that serves `dist/` and forwards `/api/`
  and `/images/` to the gateway on port 5000. Then nothing else is needed.
- If the API lives on another address instead, build with
  `VITE_API_BASE_URL=https://api.annapurnajewellers.com/api`.
- Store contact details: `VITE_STORE_PHONE_DISPLAY`, `VITE_STORE_PHONE_TEL`,
  `VITE_STORE_WHATSAPP`, `VITE_STORE_EMAIL` (see `Frontend/src/config.ts`).

## 5. Domain and HTTPS

1. At the domain registrar, point an `A` record for `@` and `www` to the server's IP address.
2. Use HTTPS. Caddy does it automatically; with Nginx use Let's Encrypt (certbot).
3. In the Razorpay dashboard, set the webhook URL to
   `https://www.annapurnajewellers.com/api/payments/webhook` (check the exact path in Payment Service).
