# WIOA Career Pathway Tracker

![Desktop dashboard preview](preview.png)

A browser-only participant management dashboard for WIOA Career Navigators. No database, server, account, or build process is required.

## Main features

- Quick Add participant workflow: enter name and SID, select up to 10 planned activities, and automatically create the participant's activity list and career pathway
- Home dashboard with participant metrics, search, filters, sorting, progress, contact-risk color coding, active training, WEX, follow-up, and planned exits
- Individual participant dashboard with pathway milestones, contacts, barriers, tasks, documents, activities, progress scoring, summaries, and case-note drafts
- Standard milestone templates for Adult, DW, ISY, and OSY programs
- Drag-and-drop participant milestone and template reordering
- Automatic reminders for contact, training verification, WEX site visits, employer evaluations, credential documentation, expiring items, milestone targets, and exit reviews
- Career Navigator dashboard and centralized Pending Requests approval queue
- Approval request tracking for eligibility, supportive services, ITA/training, WEX, OJT, incentives, needs-related payments, exits, and custom requests
- Request statuses, priorities, needed-by dates, approver assignments, correction notes, decisions, participant links, and CSV export
- CSV, Excel-compatible `.xls`, print/PDF, JSON backup, and JSON restore
- CSV and `.xlsx` participant import with common NEworks/report column-name matching
- Dark mode, responsive layout, local browser storage, and offline caching

## Run locally

Open `index.html` directly in a modern browser. Most features work from the file system. For offline caching and the installable web-app behavior, use a local web server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy to GitHub Pages

1. Create a new GitHub repository.
2. Upload all files in this folder to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`, then save.
6. Open the GitHub Pages URL shown by GitHub.

No code changes are required for a project-site URL such as `https://username.github.io/repository-name/`.

## Import columns

The importer recognizes common variations of these columns:

- Participant Name / Name / Customer Name
- SID / State ID / Participant ID
- Program / Program Type
- Career Navigator / Assigned Staff / Case Manager
- Last Meaningful Contact / Last Contact Date / Last Case Note Date
- Enrollment Date / Participation Date
- Planned Exit Date / Projected Exit Date
- Employer
- Training Provider / Provider / School / Worksite
- Current Activity / Activity
- Activity Status
- Barrier / Barrier Type

Use `sample-import.csv` as a starting template.

## Data and privacy

Participant data is saved to browser `localStorage` on the device and browser profile being used. It is not sent to a server by this application. Use the JSON backup feature regularly. Browser storage is not a substitute for an approved system of record, organizational security controls, access management, or required WIOA documentation procedures.

Approval requests are stored in the same local browser dataset and are included in JSON backups and restores.


## Quick Add participants

1. Select **Quick Add Participant** in the sidebar or **Quick Add** above the participant list.
2. Enter the participant name and SID.
3. Select one or more of the 10 planned activities.
4. Select **Create Participant**.
5. The application creates planned activity records and a career pathway containing the foundational milestones plus the selected activities.
6. The participant dashboard opens automatically so the program, dates, provider, contact details, documents, and other information can be completed later.
