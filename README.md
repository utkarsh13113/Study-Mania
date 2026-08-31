# Study Mania — Full-Stack Student Productivity Platform

![Study Mania Banner](https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80)

**Study Mania** is a production-quality, data-driven student productivity web application engineered to transform how students manage their academic workloads, track study hours, maintain consistency, and analyze learning patterns.

Built following the core workflow: **Plan → Study → Track → Analyze → Improve**

---

## 🌟 Major Features

### 1. 📅 Interactive Academic Calendar
* **Multi-view support**: Month, Week, and Day calendar views.
* **Unified Event Overlay**: Schedules exams, homework deadlines, project milestones, and automatically projects logged study sessions.
* **Date Inspector Modal**: Click any date cell to review all events, due tasks, and completed study blocks.

### 2. ✅ Task & Assignment Management
* **Priority-Based Task Matrix**: Organize tasks with priority levels (P1 Urgent to P5 Optional).
* **Multi-Dimensional Filtering**: Filter by All, Today, Upcoming, Completed, and Subject.
* **Real-Time Search & Sorting**: Sort by Priority, Due Date, or Creation timestamp with instant fuzzy search.

### 3. ⏱️ Drift-Free Timestamp Study Timer
* **Modes**: Stopwatch (count-up), Countdown (custom target duration), and customizable Pomodoro (custom work, short break, long break intervals, and cycle counts).
* **Timestamp-Based Engine**: State is mathematically calculated from stored timestamps (`elapsed = accumulated_seconds + (now - started_at)`). The timer never drifts or loses time when switching tabs, minimizing the browser, or refreshing the page.
* **Multi-Tab Synchronization**: Powered by Supabase Realtime channels so timer state stays identical across all open browser tabs.
* **Post-Session Review**: Rate session productivity (1–5 stars) and record key conceptual takeaways.

### 4. 🔍 Fullscreen Distraction-Free Focus Mode
* Minimalist, full-screen dark environment showing a large glowing clock, subject badge, topic, and essential pause/stop controls.

### 5. 📖 Study History & Audit Log
* Complete audit trail of all verified study sessions with manual creation, editing, subject tags, and date range filters.
* **RFC 4180 CSV Export**: One-click download of all study session data directly from the browser.

### 6. 📊 Real-Time Analytics & Chart.js Visualizations
* **14-Day Study Trend Line Chart**: Track daily study hours over time.
* **Subject Breakdown Doughnut Chart**: Interactive percentage distribution of study time per subject.
* **Subject Duration Bar Chart**: Compare total logged hours across subjects.
* **Week-over-Week & Day-over-Day Comparisons**: Accurate mathematical percentage calculations comparing current vs prior study volume.
* **Academic Milestones**: Dynamic achievement badges from 10 hours to 500 hours based on verified database records.

### 7. 💡 Transparent Heuristic Insights & Productivity Score
* **Productivity Score (0–100)** calculated using a transparent formula:
  * Daily Goal Achievement (35%)
  * Task Execution Rate (25%)
  * 7-Day Consistency (20%)
  * Session Focus Ratings (20%)
* **Automated Data Insights**: Analyzes study balance, average deep work duration, and backlog efficiency without AI dependencies.

### 8. 📝 Notes & Cheat Sheets
* Create and organize study notes, formulas, and definitions categorized by academic subject and linked to individual study sessions.

### 9. 🔒 Data Management & Full Backups
* **JSON Full Backup & Restore**: Export complete user application data to a single portable JSON file.
* **Safe Atomic Restoration**: Schema validation and foreign-key remapping ensuring imported data is strictly assigned to the current user.
* **Permanent Data Reset**: Confirmation-protected option to wipe application records while maintaining account access.

---

## 🛠️ Technology Stack

* **Frontend**: HTML5, CSS3 (Modern Dark Slate / Navy Design System), Modular Vanilla JavaScript (ES6+).
* **Backend / Database**: [Supabase](https://supabase.com) (PostgreSQL Database, Supabase Auth, Row Level Security, Realtime).
* **Visualization**: [Chart.js](https://www.chartjs.org/) via CDN.
* **Hosting**: 100% compatible with static hosting including **GitHub Pages**, Vercel, Netlify, and Cloudflare Pages.

---

## 🏗️ System Architecture

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Browser / Client (Vanilla JS)                   │
├──────────────┬──────────────────┬─────────────────┬────────────────────┤
│  Navigation  │ Dashboard/Focus  │ Calendar/Tasks  │ Analytics/Insights │
├──────────────┴──────────────────┴─────────────────┴────────────────────┤
│               App State & Service Layer (Storage Abstraction)           │
│   ProfileService │ TaskService │ TimerService │ SessionService │ ...   │
├────────────────────────────────────────────────────────────────────────┤
│                       Supabase JavaScript Client                       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS / WSS
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                          Supabase Cloud Backend                        │
├───────────────────┬───────────────────────────────┬────────────────────┤
│   Supabase Auth   │     PostgreSQL with RLS       │ Supabase Realtime  │
│  (JWT Session)    │  (user_id = auth.uid() rules) │  (Multi-tab sync)  │
└───────────────────┴───────────────────────────────┴────────────────────┘
```

---

## 🗄️ Database Schema & Security

The application uses 8 relational tables in PostgreSQL:

1. **`profiles`**: User metadata, daily and weekly goals in minutes, streak requirement configuration, and onboarding status.
2. **`subjects`**: Academic subjects per user with custom hex color codes.
3. **`tasks`**: Assignment titles, priority (1-5), notes, due dates, and completion timestamps.
4. **`calendar_events`**: Events, exams, deadlines, and study sessions with start/end timestamps and all-day flags.
5. **`study_sessions`**: Verified study logs with duration in seconds, productivity ratings, topics, and timer modes.
6. **`notes`**: Academic notes linked to subjects and study sessions.
7. **`timer_state`**: Single active timer state per user storing timestamps, accumulated paused seconds, and Pomodoro cycle configurations.
8. **`user_settings`**: Visual themes, dashboard layout preferences, and Pomodoro presets.

### 🛡️ Row Level Security (RLS)
Security is enforced at the database layer via PostgreSQL Row Level Security:
* Every table has RLS enabled (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`).
* Strict policies verify `auth.uid() = user_id` for all `SELECT`, `INSERT`, `UPDATE`, and `DELETE` queries.
* Users can never view, update, or delete another student's data.

> [!IMPORTANT]
> **Anon Key vs Service Role Key**:
> The `SUPABASE_ANON_KEY` is a public key designed to be exposed in frontend clients. Because RLS is active on every table, the anon key only grants access to records matching the user's verified JWT authentication token. **Never put a `service_role` key in frontend code.**

---

## 🚀 Setup & Local Development

### Step 1: Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a free project.
2. In the Supabase Dashboard, navigate to the **SQL Editor**.
3. Open [`supabase/schema.sql`](supabase/schema.sql) from this repository, paste the contents into the SQL Editor, and click **Run**.

### Step 2: Configure Application Keys
You can configure credentials in either of two ways:

#### Option A: Direct In-App Setup Wizard (Recommended)
1. Open `index.html` in any web browser.
2. Click **⚙️ Configure Supabase Credentials** on the login screen.
3. Enter your Supabase **Project URL** and **Anon Key** (found in your Supabase Dashboard under *Project Settings -> API*).
4. Click **Connect Database**.

#### Option B: Edit `js/config.js`
Open `js/config.js` and set your credentials:
```javascript
window.APP_CONFIG = {
  SUPABASE_URL: "https://your-project.supabase.co",
  SUPABASE_ANON_KEY: "your-anon-public-key-here",
  ...
};
```

### Step 3: Run the Application Locally
Because Study Mania is built with pure static web technologies, you can serve it with any local HTTP server:

```powershell
# Using Python
python -m http.server 8000

# Or using Node npx http-server
npx http-server . -p 8000
```
Then navigate to `http://localhost:8000` in your browser.

---

## 🌐 GitHub Pages Deployment

1. Push this repository to GitHub.
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Branch**, select `main` (or `master`) and folder `/ (root)`.
4. Click **Save**.
5. Your application will be live at `https://<username>.github.io/<repository-name>/`.

---

## 📑 Verification & Testing Checklist

- [x] **Supabase Auth**: Sign up, profile creation trigger, email login, session persistence across reloads, and password reset flows.
- [x] **Timer Precision**: Timestamp calculation prevents drift during background tab throttling.
- [x] **Multi-Tab Realtime**: Active timer status updates across concurrent browser windows.
- [x] **Data Isolation (RLS)**: Users strictly query their own database rows via `auth.uid()`.
- [x] **Responsive Layouts**: Tested across desktop, tablet, and mobile displays.
- [x] **Accessible UI**: Keyboard navigable (Tab, Esc to close modals, Enter to submit forms), ARIA attributes, and high contrast.

---

## 📜 License
MIT License. Built for students worldwide.
