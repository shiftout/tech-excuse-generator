# Tech Excuse Generator

A small browser-based tool for generating corporate tech excuses on demand. Hosted in https://techexcuse.com

## Files

- `index.html` — main app markup
- `style.css` — styling and responsive layout
- `app.js` — application logic and UI interactions
- `excuses.js` — excuse database used by the generator

## Usage

1. Open `index.html` in your browser.
2. Click `Generate Excuse` or press `Space`, or pick a category: AI, Pwned, Connectivity, Apps, Device, Security or Infra / VPN.
3. Copy or share the generated excuse. Every excuse has its own permalink: `https://techexcuse.com/#<id>`.

## Adding an excuse

Add an object to the array in `excuses.js`:

```js
{
  id: "dns-again",
  text: "It was DNS. It is always DNS. Rejoining once it stops being DNS.",
  category: "infra",
  credibility: 85,
  tags: ["dns", "network"],
},
```

- `id`: unique, kebab-case. It is the permalink, so don't change it once it's live.
- `text`: the excuse. Up to about 155 characters fits the card best.
- `category`: `ai`, `pwned`, `connectivity`, `app`, `device`, `security` or `infra`.
- `credibility`: 0 to 100, sets the credibility meter.
- `tags`: a few short keywords, shown as hashtags.

Then run `node build-pages.mjs` (no dependencies) and commit the result. It rebuilds the plain-HTML category pages, `/excuses/` and `sitemap.xml`, which let search engines read the jokes without JavaScript. Update the date in the `index.html` footer first, since the pages reuse it.

## Notes

- The app uses a static excuse list in `excuses.js`.
- The excuse count in the footer is updated dynamically from the excuse array.
- Built for playful use only.
- This project is made for fun purposes only and is not intended for serious workplace use.
- Then again, what is left or even missing from adult life is the joy of being playful — a game, as the Situationist movement would have once said.
