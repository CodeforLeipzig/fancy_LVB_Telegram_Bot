# otp_lvb — OpenTripPlanner for MDV / Leipzig

Dockerized OpenTripPlanner 2 instance routing on the MDV GTFS feed (Mitteldeutscher
Verkehrsverbund) with a Leipzig OpenStreetMap extract for the street network.

## Files

| File | Purpose |
|---|---|
| `Dockerfile` | Image definition: Java 25, OTP 2.10.0, graph built at image build time |
| `otp-shaded-2.10.0.jar` | OTP 2.10.0 shaded jar (Maven Central, `org.opentripplanner:otp-shaded`) |
| `data/mdv_gtfs.zip` | MDV GTFS feed — replace with the new feed when MDV publishes one, source [MDV Open Data](https://www.mdv.de/service/downloads) |
| `data/otp` | Leipzig OSM extract (PBF). Renamed to `leipzig.osm.pbf` inside the container, source [BBBike](https://download.bbbike.org/osm/bbbike/Leipzig/) |
| `build-config.json`, `router-config.json` | OTP 2 configuration (currently defaults) |

## Run

```bash
docker build -t otp-lvb:2.10 .
docker run -d -p 8087:8080 otp-lvb:2.10
```

- Debug UI: http://localhost:8080/
- GraphQL API: http://localhost:8080/otp/routers/default/index/graphql
- The graph is built during `docker build` (the `RUN` step) and stored in the image as
  `graph.obj`. Container start only loads it — no rebuild on restart.
- Rebuilding the image (after changing any input) rebuilds the graph automatically.

## Updating OTP when a new release arrives

1. Check the latest version:
   https://repo1.maven.org/maven2/org/opentripplanner/otp-shaded/maven-metadata.xml
2. Download `otp-shaded-X.Y.Z.jar` into the repo root.
3. Update the `ADD` line and the image tag in the `Dockerfile`.
4. Check the Java requirement of the new release in its documentation and adjust the
   base image if needed (currently `eclipse-temurin:25-jre`).
5. Rebuild and restart:
   ```bash
   docker build -t otp-lvb:2.10 . && docker rm -f <container> && docker run -d -p 8080:8080 otp-lvb:2.10
   ```

**Important:** never start OTP with `--build --serve` in a single process.
OTP bug #7948: the one-shot combination caches empty transit data before the graph is
built, so every transit search fails with `ArrayIndexOutOfBoundsException` while walking
still works. The Dockerfile avoids this by splitting build and serve. Outside Docker, use
two separate commands:

```bash
java -Xmx4G -jar otp-shaded-X.Y.Z.jar --build --save /path/to/data
java -Xmx4G -jar otp-shaded-X.Y.Z.jar --load --serve /path/to/data
```

## Updating the Leipzig OSM file

Refresh the extract when the current one becomes noticeably outdated (the street network
changes continuously; check the extract date). The current file is a BBBike Leipzig extract
from December 2026. Geofabrik no longer offers a Leipzig city extract — alternatives are
BBBike (https://download.bbbike.org/osm/bbbike/Leipzig/) or the full Saxony state extract
from Geofabrik (much larger).

1. Download the new Leipzig `.osm.pbf`.
2. Replace `data/otp` — keep this filename. The Dockerfile renames it to `leipzig.osm.pbf`
   inside the container because OTP 2 detects file types by file extension.
3. Rebuild and restart (see above) — the graph is rebuilt with the new street network.

## Updating the GTFS feed

When MDV publishes a new feed period, replace `data/mdv_gtfs.zip` with the new zip.
The filename must contain `gtfs` — OTP 2 auto-detects GTFS inputs by name. Then rebuild
and restart.

## Notes and known issues

- The graph build log shows `TransferIndexGenerator` NPEs for stay-seated transfers
  (sourced from `block_id` in `trips.txt` and `transfer_type=2` in `transfers.txt`).
  Harmless: those transfers are skipped, routing works without them.
- OTP 2 API notes: JSON only (no XML); the trip planning query is `planConnection` in the
  current GTFS GraphQL schema; the endpoint path includes `/routers/default/index/`.
- Heap is set to `-Xmx4G`; increase it if the GTFS feed or OSM extract grows substantially.
