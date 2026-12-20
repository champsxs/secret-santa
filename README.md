# Secret Santa

1. Copy `config.example.json` to `config.json` and put the names in it.
   Pairs listed in `apart`, such as couples, never draw each other.
2. Run `node draw.mjs --redraw`. It builds `docs/index.html` and writes `links.txt`.
3. Commit and push. GitHub Pages serves the `docs` folder of `main`.
4. Send each person their own link from `links.txt`.

`config.json` and `links.txt` stay on your computer. The public page holds only
encrypted pairs; each link carries the key to one of them. Each redraw makes new
pairs and new links, so the old links stop working.
