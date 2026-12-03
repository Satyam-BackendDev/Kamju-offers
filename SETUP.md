# Kamju Creatives – Live Offer Letter: setup (about 10 minutes)

Files in this folder:
- `index.html` – the offer letter + acceptance form (candidates see this)
- `hr.html` – link generator for HR (one personal link per candidate)
- `Code.gs` – Google backend: saves responses to a Google Sheet, documents to Google Drive, and emails you

## Step 1 – Connect the Google Sheet (where the data comes to you)
1. Log in to the company Google account and create a new Google Sheet named **Kamju Offer Responses**.
2. In the sheet: **Extensions → Apps Script**. Delete the sample code, paste all of `Code.gs`, and click Save.
3. Optional: set `NOTIFY_EMAIL` at the top to the address that should get alerts (blank = the account that owns the sheet).
4. Choose the function **setup** in the toolbar and click **Run**. Approve the permissions (Advanced → Go to project → Allow).
5. Click **Deploy → New deployment → ⚙ Select type → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and copy the **Web app URL** (starts with `https://script.google.com/macros/s/...`).

## Step 2 – Put the URL in the page
Open `index.html` in any text editor, find the CONFIG lines near the bottom and paste:
```
const SCRIPT_URL = "https://script.google.com/macros/s/XXXX/exec";
const CONTACT_EMAIL = "your company email";
```

## Step 3 – Host it (free, live link)
**Netlify (easiest):** go to app.netlify.com/drop, drag the whole folder in. You get a live link like `https://kamju-offer.netlify.app`. In Site settings you can rename it, or connect a subdomain such as `careers.kamjucreatives.com`.
(Alternatives: Vercel, Cloudflare Pages, GitHub Pages, or upload to your own hosting / website.)

## Step 4 – Send offers
1. Open `https://YOUR-SITE/hr.html`.
2. Enter the candidate's name, designation, department, CTC and manager.
3. Click **Copy link** or **Send on WhatsApp**.

When a candidate clicks **Accept offer** or **Decline**:
- a new row appears in the **Offer Responses** tab of your Google Sheet,
- their Aadhaar, PAN, KYC, photo and certificate go into a private Drive folder **Kamju Creatives – Offer Documents / <candidate name>**,
- you get an email alert with the links.

## Notes
- Keep the Sheet and the Drive folder private – they contain Aadhaar/PAN data.
- Offer terms travel inside the link. Always check the Designation/CTC columns in the sheet against what HR issued before onboarding.
- If you edit `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the same URL keeps working.
- To test: fill the form yourself with dummy data, then delete the test row and folder.
