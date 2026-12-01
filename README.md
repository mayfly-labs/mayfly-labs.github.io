# mayfly-labs.dev

The website for [Mayfly](https://github.com/JGalego/mayfly), served by GitHub Pages at https://mayfly-labs.dev.

It's one static page with no build step. Run `just preview` and open http://localhost:8765 to preview it, or `just preview 9000` for another port. Without [just](https://github.com/casey/just), `python3 -m http.server 8765` does the same.

The page loads nothing from other sites: fonts, logos and the demo are served from this repo.

After each Mayfly release, update the version in the install line near the end of `index.html`.

## Credits

Icons are [Tabler Icons](https://tabler.io/icons) (MIT), apart from the baby bottle and the book, drawn for Mayfly.

Fraunces and Nunito Sans are under the [SIL Open Font License](fonts/OFL.txt).

The logos in the architecture diagram are their owners' trademarks, used to name the parts they stand for. Podman's seals come from [containers/podman](https://github.com/containers/podman) (Apache-2.0); Tailscale, Hono, OpenAI and SQLite from Gil Barbara's [logos](https://github.com/gilbarbara/logos) (CC0-1.0); Dex and oauth2-proxy from [diagrams](https://github.com/mingrammer/diagrams) (MIT).
