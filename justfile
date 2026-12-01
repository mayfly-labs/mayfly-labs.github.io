# The site is one static page with no build step, so previewing it is serving this folder.

# List the recipes
default:
    @just --list

# Serve the site at http://localhost:8765, as GitHub Pages would, until Ctrl+C
preview port="8765":
    @echo "Previewing at http://localhost:{{port}}"
    python3 -m http.server {{port}} --bind 127.0.0.1 --directory "{{justfile_directory()}}"
