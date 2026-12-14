---
status: accepted
---

# The release image is self-contained: no third-party runtime services

Everything Quick Quiz needs at runtime ships inside the Docker image or lives on its `/data` volume. That means no hosted realtime services, no external auth providers, no CDN-loaded fonts, scripts or icons, and no analytics. The image has to run on a LAN or offline in a venue, needs no accounts or API keys beyond its own configuration, and sends no data about teams to anyone else.

## Consequences

- Fonts, icons and other front-end assets are bundled at build time.
- Buzz Sounds are not in the repo or image (the old clips were copyrighted film audio); the Admin uploads them to `/data`.
- Adding any feature that needs an outside service requires revisiting this ADR first.
