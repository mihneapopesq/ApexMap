# ApexMap F1

A Web GIS platform for Formula 1 fans to explore circuits, filter grandstands and Points of Interest (POIs), report live crowd levels, and share reviews.

## Features
* **Interactive GIS Map:** Visualizes F1 circuit layouts via `GeoJSONLayer` (Hungaroring, Monza, Red Bull Ring, Spa-Francorchamps, Silverstone, Circuit de Monaco) with a *Dark* / *Satellite* basemap toggle.
* **Dynamic POI Filtering:** Filter points of interest by category (`tribuna`, `poarta`, `parcare`, `fanzone`) and budget tier (`low`, `medium`, `high`).
* **JWT Authentication:** Secure user registration and login powered by `bcryptjs` and `jsonwebtoken`.
* **Live Crowd Reports & Reviews:** Authenticated users can submit 1–5 ★ reviews and report real-time crowd levels (`liber`, `moderat`, `aglomerat`) for any POI.

## Tech Stack
* **Frontend:** React (Vite), ArcGIS Maps SDK for JavaScript (`@arcgis/core`), Axios
* **Backend:** Node.js, Express, `pg`, `bcryptjs`, `jsonwebtoken`
* **Database:** PostgreSQL (Supabase)

## Project Structure
```text
ApexMap/
├── client/          # React + ArcGIS frontend
└── server/          # Express REST API + PostgreSQL connection
```

---

## Local Setup Tutorial

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or higher)
* A PostgreSQL database project on [Supabase](https://supabase.com)

### 1. Clone the Repository
```bash
git clone <REPO_URL>
cd ApexMap
```

### 2. Database Setup (Supabase)
Open the **SQL Editor** in your Supabase project and run the SQL scripts in order:
1. `01_init_schema.sql` — creates the tables (`users`, `circuits`, `pois`, `reviews`, `crowd_reports`).
2. `02_seed_circuits.sql` — inserts the 6 F1 circuits.
3. `03_seed_pois.sql` — inserts the POIs for each circuit.

### 3. Backend Setup
```bash
cd server
npm install
```

Create a `.env` file inside `server/` with your credentials:
```env
DATABASE_URL=postgresql://<user>:<password>@<host>:<port>/postgres
PORT=5000
JWT_SECRET=apexmap_secret_2026
```

Start the backend server:
```bash
node index.js
```
The API will run at `http://localhost:5000`.

### 4. Frontend Setup
Open a new terminal window:
```bash
cd client
npm install
npm run dev
```

Open the local URL shown by Vite (default: `http://localhost:5173`) in your browser.