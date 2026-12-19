# Donazion

Group project for CS 3733 Software Engineering at WPI (B-term 2026, Prof. Heineman). There were 4 of us on the team: Nick Wirth, Peter Seyouri, Vance Penny and me, Alfred Gabriel. We built it from mid November to early December. This is my copy of our team repo, the original is on WPI's GitLab.

Live site (it'll probably go down at some point once we shut off AWS): https://staging.d1t510xexmmy5y.amplifyapp.com

![Home page](screenshots/home.jpg)

## What it does

Donazion connects people who want to donate stuff with donation centers that actually need it. It has 3 kinds of users.

The Organization runs the site. It keeps the catalog of categories and items, and every item has a fair price range. Items can be added one at a time or bulk uploaded from a CSV, and there's a dashboard with totals for all the donation centers.

Donation centers register themselves and keep a wishlist of items they want. Their dashboard shows their inventory and how much it's worth.

Donors don't need an account. They can find a center from the list, on a map by zip code, or by searching which centers have an item on their wishlist. Then they pack a box for that center and get a receipt when they donate it.

![Find donation centers](screenshots/find-centers.jpg)

![Preparing a box](screenshots/box.jpg)

## How it's built

The front end is Next.js and React with TypeScript, built as a static site and hosted on AWS Amplify. The back end is one AWS Lambda per use case behind API Gateway, and they all talk to a MySQL database on RDS. Logins use Amazon Cognito. We deployed all the Lambdas and routes with AWS CDK from the repo instead of clicking around in the console.

- `frontend/` is the Next.js app, `src/app` has a folder for each page
- `backend/` has a folder for each Lambda, the CDK stack is in `backend/lib` and the tables are in `backend/schema.sql`

## What I worked on

- Set up the front end at the start (Next.js, vitest with Testing Library, the shared header)
- Drafted the database tables for our API design and wrote `schema.sql`
- Remove Category. It won't remove a category if any of its items were donated or are on someone's wishlist, otherwise it deletes the items and the category in one transaction
- Remove Category Item. This one is a soft delete (an `active` flag), so items that already got donated still show up with their names in old boxes and inventory
- Search DonationCenters by Wishlist, the Lambda with paging and the search on the donor page (Nick restyled the page at the end)
- Remove DonationCenter, and the Lambda for the donation center dashboard
- Got the app ready to host on Amplify (static export, the Cognito login address, CORS on the Lambdas)
- Helped Nick with Change Password
- Unit tests for my Lambdas with `node:test` and a fake database, so we could test them without touching AWS

## Running it

Front end:

```bash
cd frontend
npm ci
npm run dev
```

Then go to http://localhost:3000. It uses our deployed API, so it only works while our AWS stuff is still running.

Front end tests are `npm test` in `frontend/`. The Categories page tests broke when the UI got redesigned right before the deadline and I haven't fixed them yet. For the Lambdas that have tests (the ones I wrote), run `npm install` and then `npm test` in that Lambda's folder.

Deploying the back end yourself would take some work. The CDK stack points at our API Gateway and the Lambdas need a MySQL database, so you'd need your own AWS account, a `backend/.env` with the DB settings (see `backend/.env.example`), and the tables from `schema.sql`.
