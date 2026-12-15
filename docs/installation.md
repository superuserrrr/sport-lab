# Install and maintain Sport Lab

The demo is a separate mode with fictional data. Use the Docker edition to keep a persistent diary. It starts with example routine templates and an empty workout history.

## Docker Compose

1. Install Docker with Compose support. Download and extract the source ZIP from [Releases](https://github.com/superuserrrr/sport-lab/releases), or clone the repository.
2. Start the project from the folder containing `docker-compose.yml`.

   ```sh
   docker compose -p sportlab up --build -d
   ```

3. Open [http://127.0.0.1:3180](http://127.0.0.1:3180) on the Docker host. The port is bound to the host's loopback interface by default. For access on a trusted LAN, replace `127.0.0.1` in the Compose port mapping with the host's private LAN IPv4 address and open that address on port `3180`.

The Compose project name `sportlab` keeps the diary in the named volume `sportlab_diario`. That volume mounts at `/data` in the container. Keep it when updating or recreating the app. Use a backed-up test volume for integration tests.

## Synology Container Manager

### Install from the prebuilt image

The reference setup uses a **Synology DS224+** running Container Manager. Other **x86-64** Synology models with Container Manager may also run the prebuilt image.

1. Download `Sport-Lab-0.4.16-DSM.zip` and extract it on your computer. [Release v0.4.16](https://github.com/superuserrrr/sport-lab/releases/tag/v0.4.16)
2. In DSM, open **Container Manager → Image → Action → Import → Add from file**. Select `sportlab-local-0.4.16-amd64.tar`. The image list should show `sportlab-local:0.4.16`.
3. In **File Station**, create a project folder such as `docker/sportlab`. In **Container Manager → Project → Create**, name the project `sportlab`, select that folder, and load the extracted `docker-compose.yml`.
4. Choose how you will reach the app. Keep the loopback binding for a reverse proxy or SSH tunnel on the NAS. For trusted LAN access, edit the host address on the `ports` line to your NAS's private IPv4 address, for example `"192.168.1.50:3180:3000"`.
5. Review and start the project. The direct LAN URL in the example is `http://192.168.1.50:3180`. Open **Configuración** (*Settings*) to see the running version.

### Build on the NAS from source

1. Extract the source archive from [Releases](https://github.com/superuserrrr/sport-lab/releases).
2. Copy the contents to the `docker/sportlab` project folder. Place `Dockerfile`, `docker-compose.yml`, and `public/` at the same level.
3. Create and start the `sportlab` project using the source Compose file. Container Manager builds the image. Select the same host port binding and volume as in the prebuilt installation.

## Safe access and mobile use

The app is intended for a trusted single-user network. Keep the Docker port unforwarded on the router. For outside access, use a private VPN or an authenticated HTTPS reverse proxy or tunnel. Configure access control at the proxy before making its URL reachable to others.

On iPhone or iPad, open your Sport Lab HTTPS URL in Safari, then choose **Share → Add to Home Screen**. Open the installed shortcut once while online. During a connection interruption, sessions saved on the device appear in **Gimnasio → Historial de fuerza** (*Gym → Strength history*). They are sent to the same server when you reopen the app with access to it. **Sincronizar ahora** (*Sync now*) is available while sessions are pending.

## Updates

1. Sync any pending phone workouts in **Gimnasio → Historial de fuerza**. In **Configuración → Copia de seguridad → Descargar copia** (*Settings → Backup → Download copy*), save a JSON copy of the diary.
2. For a prebuilt install, import the new TAR using **Image** and change the `image` tag in your existing project's YAML to `sportlab-local:0.4.16`. For a source install, update the source files in the same project folder and rebuild.
3. Reapply the project with the same project name, port settings, environment variables, and `diario:/data` volume. In Compose, run `docker compose -p sportlab up -d` for an already imported image and `docker compose -p sportlab up --build -d` for source.
4. Open **Configuración** to verify the new version and check your history.

For a compatible rollback, reapply the previous image tag or rebuild the previous source with the same persistent volume.

## Backup and restore

- Choose **Configuración → Copia de seguridad → Descargar copia** to save routines and sessions as JSON.
- Choose **Restaurar una copia** (*Restore a copy*), select the JSON file, and confirm **Restaurar diario** (*Restore diary*). Restoring replaces the current diary, so export a copy first when you want to keep it.
- The database file is `/data/sportlab.sqlite` in the volume. The optional Garmin credential is stored separately and can be reconnected after a restore.
