# Garmin Connect

Sport Lab can read wellness metrics available through a Garmin Connect Personal API Key. The app includes views for sleep stages, recovery, Body Battery, stress, heart rate variability, resting heart rate, and body weight. Coverage depends on the data Garmin Connect supplies for your account. Gym workouts are recorded directly in Sport Lab.

## Connect your own account

1. Get your personal key from the [Garmin Connect Personal API Key page](https://connect.garmin.com/app/settings/personalApiToken).
2. Open your own Sport Lab installation through HTTPS or a local SSH tunnel. The app's loopback address also works when the browser runs on the Docker host.
3. In **Configuración → Fuentes de datos → Conectar Garmin** (*Settings → Data sources → Connect Garmin*), enter the key.
4. Open **Sueño**, **Recuperación**, or **Composición corporal** to see the available data. **Configuración → Fuentes de datos** shows the last successful fetch.

### HTTPS reverse proxy

Configure the proxy to send traffic to the Sport Lab Docker port. Preserve the external `Host`, including a non-default port if used, and set `X-Forwarded-Proto` to `https` at the proxy. Use a certificate trusted by your browser and access control for visitors. Add the exact external origin to the Compose service's environment, then recreate the app with its existing diary volume.

```yaml
    environment:
      SPORTLAB_GARMIN_ORIGIN: "https://sportlab.example.net"
```

### SSH tunnel

If SSH is already available on the Docker host and the Compose port is bound to loopback, run this command from your computer. Replace `your-user@nas.example.net` with your own SSH login and hostname.

```sh
ssh -N -L 127.0.0.1:33180:127.0.0.1:3180 your-user@nas.example.net
```

Open [http://127.0.0.1:33180/#ajustes](http://127.0.0.1:33180/#ajustes) while the tunnel is running.

### Read data on a trusted LAN

Set `SPORTLAB_GARMIN_LAN_ORIGIN` to the exact private HTTP origin of your installation, such as `http://192.168.1.50:3180`. This allows direct requests from private addresses to read data with the key already stored on the server. Use HTTPS or the SSH tunnel to manage the key.

### Optional encryption at rest

Set `SPORTLAB_GARMIN_ENCRYPTION_KEY` on the NAS to a private 32-byte value encoded in Base64. Generate it locally with `openssl rand -base64 32`. When the server starts with this setting, it encrypts the saved Garmin credential with AES-256-GCM. Keep the same encryption key when you recreate the container and back it up separately.

## Data handling

- The self-hosted server validates the key against Garmin Connect and keeps it in `/data/garmin.key` with owner-only permissions. Garmin requests originate from your server.
- Sport Lab accesses Garmin Connect in read-only mode. The server requests data in groups of up to three and caches recent responses in memory for five minutes.
- The JSON backup exports the Sport Lab diary. Keep backups private and manage the Garmin key separately as a password.
- This repository and its release downloads ship source code, fixtures, and screenshots made with fictional data.

The connection screen shows HTTP status codes when Garmin rejects a request. For `401` or `403`, check whether your key is still active in Garmin Connect. For `429`, wait before retrying. Use **Configuración** to replace or disconnect the key.
