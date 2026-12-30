# Company Story Dashboard

Turns the filings file supplied with the FileSure take-home project into a year-by-year story. The company and every figure are made up.

## Run
Needs a current Node LTS release.

    npm install
    npm run dev      # local app
    npm test         # validation and calculation tests
    npm run build    # production build in dist/

## GitHub
Create an empty repository on github.com, then:

    git init
    git add .
    git commit -m "Company story dashboard"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/company-story-dashboard.git
    git push -u origin main

## Vercel
Add New > Project, import the repository, keep the Vite preset (build `npm run build`, output `dist`), and deploy. No environment variables are needed.

## How it connects
`filings.json` > `validate.js` (dates, units, duplicates) > `finance.js` (yearly figures) > `story.js` (sentences) > components. `analyze.js` ties these together.

## Decisions
- Rupees, lakhs and crores are converted to one scale.
- A filing marked Revised replaces the original; both stay visible.
- 2023-24 looks like a unit error. It is left out of the trend, not corrected by guesswork.
- No growth is calculated across a missing or unreliable year.
- The download is the original file text.

## Limits
- Uploads follow the structure of the supplied file, up to 5 MB.
- The unit-error check needs a reliable year on both sides.
- "Accounts overdue" is a rough guide, not a legal deadline.
