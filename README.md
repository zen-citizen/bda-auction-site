# BDA e-Auction Site Interface

A simple, clean web interface for citizens to view and explore [BDA](https://www.bdakarnataka.in) (Bangalore Development Authority) auction sites for residential properties.

## Features

- **Interactive Map View**: Explore auction sites on an interactive map powered by OpenStreetMap
- **Site Filtering & Search**: Filter sites by layout, bidding round and size or search by site number/layout
- **Detailed Site Information**: View comprehensive details for each site including dimensions, area, coordinates and site boundaries
- **Auction Information**: Complete information about eligibility, documents required, financials, and terms & conditions

## Project Structure


```
/
├── src/
│   ├── components/          # Reusable React components
│   │   ├── icons/           # Icon components
│   │   │   ├── AreaIcon.jsx
│   │   │   ├── AuctionInfoIcon.jsx
│   │   │   ├── CalendarIcon.jsx
│   │   │   ├── DocumentsIcon.jsx
│   │   │   ├── EWIcon.jsx
│   │   │   ├── ExternalLinkIcon.jsx
│   │   │   ├── HelpSupportIcon.jsx
│   │   │   ├── ImportantIcon.jsx
│   │   │   ├── MapIcon.jsx
│   │   │   ├── MoneyIcon.jsx
│   │   │   ├── NSIcon.jsx
│   │   │   ├── PaymentDetailsIcon.jsx
│   │   │   ├── PhoneIcon.jsx
│   │   │   ├── SearchIcon.jsx
│   │   │   ├── SelectMarkerIcon.jsx
│   │   │   ├── SitesIcon.jsx
│   │   │   └── WhereToBidIcon.jsx
│   │   ├── ui/              # UI component library
│   │   │   ├── alert.jsx
│   │   │   ├── button.jsx
│   │   │   ├── card.jsx
│   │   │   ├── dialog.jsx
│   │   │   ├── input.jsx
│   │   │   ├── label.jsx
│   │   │   └── select.jsx
│   │   ├── MapView.jsx      # Interactive map component
│   │   ├── MapView.css
│   │   ├── SiteFilters.jsx  # Filter and search controls
│   │   ├── SiteFilters.css
│   │   ├── SiteList.jsx     # List of sites sidebar
│   │   ├── SiteList.css
│   │   ├── SiteDetailsModal.jsx  # Site details popup
│   │   ├── SiteDetailsModal.css
│   │   ├── SiteItemTooltip.jsx    # Site tooltip component
│   │   ├── LanguageToggle.jsx     # Language switcher
│   │   └── zc-logo.svg      # Logo asset
│   ├── pages/               # Page components
│   │   ├── Home.jsx         # Landing page
│   │   ├── Home.css
│   │   ├── MapPage.jsx      # Map view page
│   │   ├── MapPage.css
│   │   ├── InfoPage.jsx     # Auction information page
│   │   └── InfoPage.css
│   ├── data/
│   │   └── sites.json       # Processed site data (generated)
│   ├── i18n/                # Internationalization
│   │   ├── config.js        # i18n configuration
│   │   └── locales/         # Translation files
│   │       ├── en/
│   │       │   └── translation.json
│   │       └── kn/
│   │           └── translation.json
│   ├── lib/                 # Utility libraries
│   │   ├── kmlParser.js     # KML file parser
│   │   ├── shapefileParser.js  # Shapefile parser
│   │   └── utils.js         # General utilities
│   ├── App.jsx              # Main app component with routing
│   ├── App.css
│   ├── main.jsx             # Application entry point
│   └── index.css            # Global styles
├── public/                  # Static assets
│   ├── favicon.svg
│   └── auctions/<id>/boundaries.kmz  # Site boundaries per auction
├── scripts/
│   └── processData.js       # CSV to JSON converter
├── auctions/<id>/sites.csv  # Source site data per auction
├── index.html               # HTML entry point
├── package.json             # Dependencies and scripts
├── vite.config.js           # Vite configuration
├── tailwind.config.js       # Tailwind CSS configuration
├── postcss.config.cjs       # PostCSS configuration
├── components.json          # shadcn/ui components config
├── .eslintrc.cjs            # ESLint configuration
├── TRANSLATION_WORKFLOW.md  # Translation workflow documentation
└── README.md                # This file

```

## Setup & Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Process site data (if needed):**
   ```bash
   npm run generate-sites
   ```
   This converts each `auctions/<id>/sites.csv` to `src/data/sites.json`

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

## Usage

### Development
- Run `npm run dev` to start the Vite development server
- The app will be available at `http://localhost:5500` (or the port shown in terminal)

### Production
- Run `npm run build` to create an optimized production build
- The built files will be in the `dist/` directory
- Deploy the `dist/` directory to any static hosting service

## Data Updates

BDA sometimes runs two or more eAuctions at the same time, so the site holds a list of auctions. Each has its own dates, rounds, sites and map boundaries. The home page shows one card per auction that has not closed, and the Map View has an eAuction picker (`/map?auction=<id>`).

Important: any time a `sites.csv` changes, run `npm run generate-sites` so `src/data/sites.json` is regenerated.

### Adding an auction

1. Pick an id from the publication number, e.g. `T-17-2026-27`.
2. Put its site list at `auctions/<id>/sites.csv` and its boundaries at `public/auctions/<id>/boundaries.kmz`.
3. Add an entry to `auctions` in `src/config/auctions.js`:
   - `id`, `number` (e.g. `T-17/2026-27`), `publicationDate`
   - `commencementAt` / `commencementDisplay`, `lastDayExpressInterestAt` / `lastDayExpressInterestDisplay`
   - `rounds[]` entries (`start`, `end`, `startDisplay`, `endDisplay`, `sitesRange`)
   The `*At`, `start` and `end` ISO timestamps (IST) decide each auction's status on the home page (Announced, Open to express interest, Bidding live now, Bidding upcoming, Closed).
4. Every `rounds[].sitesRange` uses the format `start - end` (example: `1 - 42`) and together they cover all `Sl_No` values in that auction's CSV.
5. Run:
   ```bash
   npm run generate-sites
   ```
6. Check `src/data/sites.json`: it has one entry per auction id, and each entry's `sites[].biddingSession` matches that auction's round ranges.
7. Start the app and check:
   ```bash
   npm run dev
   ```
   - Home: each current auction has its own card with its own dates.
   - Map View: the eAuction picker lists every auction; picking one shows only its sites, rounds and boundaries.

### Sites whose location isn't available yet

Sometimes the site engineer shares a site's coordinates only after the newspaper publication. Publish the site anyway:

1. In the CSV, leave that row's `Lat` and `Long` empty (or write `Not Found`). Fill in every other column as usual.
2. Run `npm run generate-sites`.

The site then appears in the site list with a "Location awaited · not on map" label, and its details open as usual with a note that its map location is still to come. It has no pin on the map, and the map's site count says how many sites are awaiting a location. When the coordinates arrive, add them to the CSV and run `npm run generate-sites` again: the site gets its pin and the labels disappear.

### Zones

Add a `Zone` column to the auction's `sites.csv` and run `npm run generate-sites`. The Map View's zone filter then lists them, and each site's details show its zone. Spell each zone the same way in every row, since each different spelling becomes its own option. A site without a zone says "Not available", and if no site has one the filter is disabled and says "Zones not available".

### Removing an auction

Once an auction has closed and its documents are on the Archive page, delete its entry from `src/config/auctions.js` and its two folders, then run `npm run generate-sites`. When every listed auction has closed, the home page shows the most recent one, marked Closed.

### Single Source of Truth

Each auction's `rounds[].sitesRange` in `src/config/auctions.js` assigns `biddingSession` during CSV parsing, so configured rounds and site data cannot drift apart.

## Technologies Used

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **React Leaflet** - Map component library
- **Leaflet** - Interactive maps
- **OpenStreetMap** - Free map tiles

## Browser Support

Modern browsers that support ES6+ features:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

ISC

