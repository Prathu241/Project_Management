# ProjectHub: setup, run and deploy guide

This guide goes from a fresh machine to a running app on your computer (Part 1), and then to a live website (Part 2).

---

## Part 1: Run locally (Windows / macOS / Linux)

### Step 1: Install the tools (one time)

| Tool | Why | Download |
|---|---|---|
| **Node.js 20 LTS** (or 18+) | runs the server and builds the frontend | https://nodejs.org |
| **MongoDB Community Server** | the database | https://www.mongodb.com/try/download/community |
| **MongoDB Compass** | GUI to see your data | https://www.mongodb.com/try/download/compass |
| **Git** (optional) | to clone instead of using the zip | https://git-scm.com |

**MongoDB install notes**
- **Windows:** run the `.msi` installer, choose **Complete**, and keep **"Install MongoD as a Service"** ticked. MongoDB then starts automatically with Windows. The installer can also install Compass.
- **macOS (Homebrew):**
  ```bash
  brew tap mongodb/brew
  ```
  ```bash
  brew install mongodb-community
  ```
  ```bash
  brew services start mongodb-community
  ```
- **Linux / no install (Docker):**
  ```bash
  docker run -d -p 27017:27017 --name mongo mongo:7
  ```

Check that everything is installed by opening a terminal (Windows: *PowerShell*) and running:
```bash
node -v
```
```bash
npm -v
```
`node -v` should print v18 or higher.

### Step 2: Check MongoDB with Compass
1. Open **MongoDB Compass** → **New connection**.
2. URI: `mongodb://localhost:27017` → **Connect**.
3. If it connects, the database server is running. If it fails, MongoDB isn't running. On Windows, open *Services* and start **MongoDB Server**.

### Step 3: Get the code
Pick one:
- **Zip:** extract `ProjectHub.zip`, then open a terminal inside the extracted `ProjectHub` folder.
- **Git:**
  ```bash
  git clone https://github.com/Prathu241/Project_Management.git
  ```
  ```bash
  cd Project_Management
  ```

### Step 4: Install dependencies
```bash
npm run setup
```
This installs the root, `server` and `client` packages. It takes 1–3 minutes.

### Step 5: Create the server config file
macOS / Linux:
```bash
cp server/.env.example server/.env
```
Windows PowerShell:
```bash
copy server\.env.example server\.env
```
The defaults already point at your local MongoDB (`mongodb://127.0.0.1:27017/projecthub`). You don't need to change anything to run locally.

### Step 6: Load demo data (optional but recommended)
```bash
npm run seed
```
This **wipes and refills** the `projecthub` database with demo users, teams, tasks, updates, milestones and meetings. Refresh Compass to see the `projecthub` database and its collections.

### Step 7: Start the app
```bash
npm run dev
```
- Web app: **http://localhost:5173**
- API: http://localhost:5000/api/health

Press `Ctrl + C` to stop.

### Step 8: Log in

| Role | Username | Password |
|---|---|---|
| Super Admin | `superadmin` | `Super@123` |
| Admin | `admin` | `Admin@123` |
| Guide | `guide1` / `guide2` | `Guide@123` |
| Team Lead | `lead1` / `lead2` / `lead3` | `Lead@123` |
| Member | `member1` … `member7` | `Member@123` |

Demo credentials are available after running `npm run seed`; enter them in the regular sign-in form.

### Common problems

| Problem | Fix |
|---|---|
| `MongooseServerSelectionError` / `ECONNREFUSED 127.0.0.1:27017` | MongoDB isn't running. Start the service (Windows *Services* → MongoDB Server; macOS `brew services start mongodb-community`). |
| `Port 5000 already in use` (common on macOS because of AirPlay) | Set `PORT=5001` in `server/.env`, then start with `API_URL=http://localhost:5001 npm run dev`. Alternatively, turn off AirPlay Receiver. |
| `npm` not recognised | Reinstall Node.js and reopen the terminal. |
| Blank page or logged out after reseeding | Log out and log in again. Seeding creates new user IDs. |
| Want to start with an empty database | Skip `npm run seed`. Register at `/register` and promote yourself to super admin in Compass: open the `users` collection, edit your document and set `role` to `"super_admin"`. |

---

## Part 2: Deploy online (free): MongoDB Atlas + Render

The server also serves the React app, so you deploy **one web service** and **one database**.

### Step 1: Put the code on GitHub
It's already at `https://github.com/Prathu241/Project_Management`. Push any changes to `main`.

### Step 2: Create the cloud database (MongoDB Atlas)
1. Sign up at https://www.mongodb.com/cloud/atlas → **Create** a free **M0** cluster.
2. **Database Access** → *Add new database user*. Set a username and password, and save them.
3. **Network Access** → *Add IP address* → **Allow access from anywhere** (`0.0.0.0/0`). Render's IPs change, so a fixed allow-list won't work.
4. **Connect** → *Drivers* → copy the URI and add the database name `projecthub` before the `?`:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/projecthub?retryWrites=true&w=majority
   ```
5. In Compass, you can connect with this same URI to see your live data.

### Step 3: Create the web service (Render)
1. Sign up at https://render.com with GitHub → **New → Web Service** → pick `Project_Management`.
2. Fill in:
   - **Runtime:** Node
   - **Build command:** `npm run setup && npm run build`
   - **Start command:** `npm start`
   - **Instance type:** Free
3. **Environment variables:**

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | your Atlas URI from Step 2 |
   | `JWT_SECRET` | a long random string, e.g. the output of `openssl rand -hex 32` or any 40+ random characters |
   | `CLIENT_URL` | your Render URL, e.g. `https://projecthub-xxxx.onrender.com` (set it after the first deploy, then redeploy) |

4. Click **Create Web Service**. When the deploy finishes, open the URL.

### Step 4: Create your first accounts
Pick one:
- **Demo data, seeded from your own computer** (Render's free tier has no shell):
  1. In your local `server/.env`, temporarily set `MONGO_URI=` to your **Atlas** URI.
  2. Run:
     ```bash
     npm run seed
     ```
  3. Set `MONGO_URI` back to `mongodb://127.0.0.1:27017/projecthub`.
  4. **Change the demo passwords immediately** on the live site: log in as `superadmin` → Settings → Change password, and use Admin → Users → reset for the others.
- **Clean start:** register at `/register`, set your `role` to `super_admin` in Compass (connected to Atlas), and log in again. Then create admins, guides and batches from the app.

### Step 5: Things to know in production
- **The free Render tier sleeps** after 15 min of inactivity, so the first request then takes about 30–50 s. Paid plans don't sleep.
- **File uploads** are saved to the server disk, which Render's free tier wipes on every deploy. For permanent uploads, add a **Render Disk** (paid), mount it at `/opt/render/project/src/server/uploads`, and set `UPLOAD_DIR` to that path.
- **Custom domain:** Render → Settings → Custom Domains. Update `CLIENT_URL` to match.

### Alternative: your own server (VPS) with Docker
On any Ubuntu server with Docker installed:
```bash
git clone https://github.com/Prathu241/Project_Management.git
```
```bash
cd Project_Management
```
```bash
JWT_SECRET=$(openssl rand -hex 32) CLIENT_URL=https://your-domain.com docker compose up -d --build
```
```bash
docker compose exec app node src/seed.js --force
```
The app runs on port 5000 (the seed command is optional demo data). Put **Caddy** or **Nginx** in front for HTTPS, for example with Caddy:
```
your-domain.com {
  reverse_proxy localhost:5000
}
```
