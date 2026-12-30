# CottonTrace

CottonTrace follows cotton from a farmer’s seed lot to a garment’s QR tag. Farmers, mandi officers, traders, processors and brands record their part of the journey. Shoppers can scan a tag to trace a garment back to its source without signing in.

[Live demo](https://cottontrace.vercel.app) · [Process guide](https://cottontrace.vercel.app/guide) · [Scan a tag](https://cottontrace.vercel.app/scan) · [Example passport](https://cottontrace.vercel.app/p/KAPAS-TEE-001)

## Current version · Phase 7

The app supports English and Hindi. Switch languages on the sign-in page or in the app menu. Field help is available alongside the forms.

| Phase | Workflow | What the app records |
|---|---|---|
| 1 | Mandi registration | Market approvals, trading and processing licences, arrivals and check-in |
| 2 | Cotton auctions | Quality grades, rate schedules, competitive bids, committee holds and awards |
| 3 | Weighing and payments | Net weight, tax, bills, payment reports, disputes and farmer confirmations |
| 4 | Inventory and dispatch | Purchase lots, partial deliveries, stock reservations and signed handoffs |
| 5 | Ginning and storage | Lint, cottonseed, waste, graded bales, storage history and cottonseed withdrawals |
| 6 | Farming and worker records | Crop activities, worker invitations, assignments and personal history |
| 7 | Product passports | Printable QR tags, public journeys in either direction, contributor privacy and ledger checks |

**Material flow**

```text
Farm → Mandi auction → Trader → Ginner
                                 ├─ Lint → Bale → Spinning → Knitting → Dyeing → Garment → Brand → QR tag
                                 └─ Cottonseed → Storage → Recorded destination
```

The app records payment reports and receipt confirmations. It does not move money. Cottonseed tracking ends when the ginner records the outgoing quantity and destination. Oil mill accounts and cottonseed sales are outside this version.

## Quick start

Use Node.js 22.12+ on the 22.x line or Node.js 24 LTS, with npm. Local development uses PGlite on port 54329. The first build downloads fonts.

**For a fresh local demo**, run these commands from the repository root in one terminal.

```bash
cp -n .env.example .env
npm ci
npm run db:local
```

Leave that terminal running. Check that `DATABASE_URL` points to the local demo and that no `DATABASE_URL_UNPOOLED`, Blob credentials or `.env.local` settings point to shared resources. Set a unique `BETTER_AUTH_SECRET` in `.env`, for example using `openssl rand -base64 32`.

> **Data loss warning**
> The demo seed clears existing records and stored documents. Use `npm run setup`, `npm run db:seed` and `npm run db:reset` only with disposable demo data. For an existing installation, see [upgrades](#upgrading-an-existing-installation).

In a second terminal, run the following commands.

```bash
npm run setup
npm run dev
```

Open [the local app](http://localhost:3000). On later starts, run only `npm run db:local` and `npm run dev` in separate terminals.

## Demo accounts

Every demo account uses the password **`cotton123`**. The sign-in page has one-click role buttons.

| Role | Email | Organisation |
|---|---|---|
| Mandi officer | mandi@cottontrace.dev | Badnawar Mandi |
| Trader | trader@cottontrace.dev | Malwa Cotton Traders |
| Second trader | trader2@cottontrace.dev | Dhar Cotton Traders |
| Farmer | farmer@cottontrace.dev | Shivam Organic Farm, Rajkot |
| Worker | worker@cottontrace.dev | Shivam Organic Farm, Rajkot |
| Farmer B | farmer2@cottontrace.dev | Vidarbha Growers Collective, Yavatmal |
| Ginner | gin@cottontrace.dev | Kadi Ginning & Pressing Co. |
| Spinner | spinner@cottontrace.dev | Kovai Spinning Mills, Coimbatore |
| Knitter | weaver@cottontrace.dev | Noyyal Knit Fabrics, Tiruppur |
| Dyer | dyer@cottontrace.dev | Bhavani Natural Dye House, Erode |
| Manufacturer | factory@cottontrace.dev | Garden City Apparel, Bengaluru |
| Brand | brand@cottontrace.dev | Kapas & Co., Mumbai |
| Auditor | auditor@cottontrace.dev | IndiCert Textile Assurance |
| Admin | admin@cottontrace.dev | CottonTrace Consortium |

A fresh demo includes [the complete mandi journey](http://localhost:3000/p/MP-COTTON-001) and [the multi-state example](http://localhost:3000/p/KAPAS-TEE-001). Existing deployments may have different records. Check [Scan](http://localhost:3000/scan) for published examples. Keep shared demo accounts and fictional credentials separate from real business records.

## Phase 1 · Mandis and traders · मंडी और व्यापारी

[Open Mandi locally](http://localhost:3000/mandi). Existing installations can run `npx prisma generate` and `npm run db:push` with the database running. Seeding resets existing data. Use demo accounts only with sample records.

1. **मंडी** — नया खाता बनाएँ और **कृषि उपज मंडी** चुनें। नाम व स्थान भरें। संस्था कोड नेटवर्क प्रशासक को दें।
2. **नेटवर्क प्रशासक** — **मंडी** पृष्ठ पर संस्था की पहचान और कोड जाँचकर मंडी स्वीकृत करें।
3. **व्यापारी** — नए खाते में **कपास व्यापारी** चुनें। स्वीकृत मंडी चुनकर लाइसेंस नंबर और वैधता तिथि दर्ज करें। जिनिंग इकाई व्यापार और प्रसंस्करण के दो अलग लाइसेंस दर्ज कर सकती है।
4. **मंडी अधिकारी** — अपने रजिस्टर से विवरण मिलाकर लाइसेंस सत्यापित करें। आवेदन अस्वीकार करने या लाइसेंस निरस्त करने का कारण दर्ज करें।
5. **किसान** — मंडी और कटाई का लॉट चुनें। अनुमानित किलो और वाहन का विवरण दर्ज करें। मंडी अधिकारी आवक स्वीकार कर सकते हैं और यात्रा पूरी होने पर आवक बंद कर सकते हैं।

The **Mandi officer** demo opens an approved market. Both demo traders start with sample trading licences. To practise manual licensing, submit a new application as the ginner and review it as the officer. On an older local demo database, run `npm run db:market-demos` once after updating the schema to add these accounts without resetting data.

Use a new account for each additional mandi or trader. The network admin approves the mandi, then the mandi officer checks licence details manually. Each mandi maintains its own register. Licences remain valid through the stated date in India. Public self-joining is disabled for farms, gins, traders and mandis.

An arrival is a visit record. It does not reserve stock, create a sale or transfer ownership. The farmer can cancel a pending visit. The officer checks in the load and closes the visit. Auctions, settlements and government registry integration are outside Phase 1.

Run `npm run test:mandi` to test the workflow with a disposable in-memory database on port 55432.

## Phase 2 · Cotton auctions · कपास की नीलामी

[Open Auctions](http://localhost:3000/auctions). For an existing local installation, run `npx prisma generate`, `npm run db:push` and `npm run db:market-demos` before starting the updated app. The last command preserves existing applications and rate decisions.

डेमो में 100 किलो की नीलामी पहले से खुली है। सीधे चरण 3 से शुरू कर सकते हैं। एक और नीलामी के लिए चरण 1 से शुरू करें।

1. **किसान** — Farmer खाते से Mandi में अपनी उपलब्ध फसल से 100 किलो की आवक Badnawar Mandi में दर्ज करें।
2. **मंडी अधिकारी** — आवक स्वीकारें। गुणवत्ता जाँच में नमी दर्ज करके सामान्य या उत्तम श्रेणी चुनें। खराब कपास को कारण सहित रोकें और दोबारा जाँचें।
3. **व्यापारी** — Malwa और Dhar के अलग खातों से Auctions में प्रति क्विंटल बोलियाँ लगाएँ। नई बोली पिछली मान्य बोली से अधिक होनी चाहिए।
4. **समिति** — Network Admin किसी मंडी के लिए किसान, उसी मंडी के अधिकारी और ज़िला प्रतिनिधि (Auditor) को उनके ईमेल से नियुक्त कर सकते हैं। सदस्य कारण दर्ज करके नीलामी रोक सकते हैं और दोबारा शुरू कर सकते हैं।
5. **निर्णय** — मंडी अधिकारी सबसे ऊँची मान्य बोली स्वीकारें। किसान व व्यापारी नीलामी के इतिहास में अनुमानित राशि देख सकते हैं। अंतिम तौल और भुगतान अगले चरण में होंगे।

Badnawar demo values are fictional. Standard cotton opens at ₹7,000 per quintal, premium cotton at ₹7,250 and the buyer pays an additional 1.5% tax. For a 100 kg demo arrival, try ₹7,300 as Malwa and ₹7,500 as Dhar. The farmer estimate is ₹7,500 and the buyer estimate is ₹7,612.50. No government data is fetched.

The admin publishes one current schedule per mandi under **Auctions → Rates & committee**. The listing keeps its original schedule through the stated expiry day in India. Expired listings require withdrawal and a fresh arrival. Trading eligibility is rechecked when submitting and awarding bids. The farmer or officer can withdraw an unawarded listing with a reason. A listed or awarded quantity is protected against direct transfers. Awards await final weighing and settlement in Phase 3.

## Phase 3 · Weighing & payments · तौल और भुगतान

Run `npm run db:market-demos` after applying the schema to an existing local demo. The Badnawar example includes a separate award for **Demo cart · 02**, so you can try weighing while the first auction stays open.

1. Sign in as **Trader · Malwa Cotton Traders**. Open **Weighing & payments** and enter **98.5 kg** for the 100 kg estimate. At ₹7,500 per quintal, the preview shows ₹7,387.50 for the farmer and ₹110.81 in trader tax, totalling ₹7,498.31.
2. Check the weight and select **Issue weighing slip**. This locks the bill, reserves the actual quantity and starts the 24-hour clock. Download the slip and purchase bill.
3. Select **Cash** or use a fictional bank or RTGS reference such as `DEMO-001`. Select **Record payment** to log a single full payment. The app records payments without moving funds.
4. Sign in as **Farmer · Shivam Organic Farm**. Open the same page and choose **Confirm receipt** or **Dispute payment**. A dispute lets the trader submit a correction and preserves the history. Confirmation unlocks the payment receipt. Open a downloaded HTML document and choose **Print → Save as PDF** for a PDF copy.

**हिंदी में अभ्यास** — मालवा के व्यापारी खाते में **तौल और भुगतान** खोलें। 98.5 किलो दर्ज करें और जाँच के बाद **तौल पर्ची जारी करें** चुनें। नकद या बैंक का उदाहरण दर्ज करके **भुगतान दर्ज करें** दबाएँ। शिवम के किसान खाते में उसी पृष्ठ पर **प्राप्ति की पुष्टि करें** चुनें या आपत्ति दर्ज करें। पुष्टि के बाद भुगतान रसीद डाउनलोड करें।

Admins set the per-purchase cash limit for future bills. With no limit configured, only bank payments are enabled. Badnawar uses a fictional ₹10,000 limit. The farmer can specify the actual receipt time in IST. For confirmed late receipts, the issuing mandi can record a penalty or waiver and a reason. This does not reduce the farmer's payment. Confirmation also moves ownership to the buyer.

## Phase 4 · Cotton inventory · कपास का स्टॉक

1. After the farmer confirms receipt, open [Cotton inventory](http://localhost:3000/inventory) as the winning trader. Each purchase has its own lot linked to the harvest, farm, mandi and bill. The farmer retains the unsold balance.
2. For a demo purchase of 98.5 kg, choose **Kadi Ginning & Pressing Co.**, enter **40.125 kg** at **₹8,000 per quintal**, and select **Dispatch cotton**. The sale value is ₹3,210 and 58.375 kg remains available. You can dispatch the balance separately. The app records the agreed resale value without collecting payment.
3. Sign in as **Ginner · Kadi Ginning**. Open [Handoffs](http://localhost:3000/transfers), match the lot and seller and choose **Accept & sign**. In **Cotton inventory**, follow the received lot back to its farm or choose **Start ginning**. Rejection or sender recall restores the reserved weight.
4. Dispatch and acceptance require a current processor licence from the original mandi. A ginner that wins a bid under its trader licence needs a separate processor licence to gin its purchase. Existing licence decisions are preserved.

**हिंदी में अभ्यास** — किसान की पुष्टि के बाद व्यापारी के **कपास का स्टॉक** में खरीद दिखेगी। जिनिंग इकाई चुनें, वज़न और प्रति क्विंटल भाव लिखें और **कपास भेजें** दबाएँ। जिनिंग इकाई के खाते से **माल भेजना / लेना** में विवरण जाँचकर माल स्वीकार करें। अब **कपास का स्टॉक** में मूल खेत का विवरण और **गांठ बनाएँ** विकल्प मिलेगा।

### Troubleshooting dispatch

- **No purchase in inventory** — Check **Weighing & payments**. The farmer must confirm receipt before the purchase becomes available.
- **No eligible processor** — Look up the mandi on the purchase lot. As the ginner, open **Mandi**, select that same market and choose **Processor**. Submit the licence number and expiry date. The issuing mandi officer reviews the application under **Licence register**. After verification, refresh the trader’s **Cotton inventory**. A licence at another mandi cannot unlock this lot.
- **Quantity in transit** — The receiving ginner must open **Handoffs** and accept the delivery. The reserved quantity stays unavailable until acceptance, rejection or recall.

### Upgrading an existing installation

Apply the additive Prisma schema changes and regenerate the client before restarting the updated app. Run `npm run db:post-purchases` against the intended database to post previously confirmed purchases. Each purchase is posted once in its own ledger transaction. The command skips posted lots and preserves payment history. For the local demo, `npm run db:market-demos` also provides a sample Badnawar processor licence for Kadi when no decision already exists. Avoid reseeding an existing installation.

## Phase 5 · Ginning and storage · जिनिंग और भंडारण

Sign in as **Ginner · Kadi Ginning** and open [Ginning & storage](http://localhost:3000/ginning). An existing local installation can run `npm run db:market-demos` to add a separate fictional **Demo · Ginning practice** delivery of 1,000 kg. This leaves the original auctions and purchases intact.

1. Under **Separate cotton**, choose the practice lot. Enter 500 kg raw cotton, 165 kg lint, 325 kg cottonseed, grade A and a storage location. Check the 10 kg of waste before selecting **Record ginning**.
2. The run creates separate lint and cottonseed lots. Each links to its harvest. **Run history** shows the weight balance and both lot codes.
3. Open **Press a bale** and enter 165 kg from the Grade A lint lot. Set the location, add any quality readings and select **Press one bale**. For smaller deliveries, draw from several lint lots of the same grade. Repeat to make another individually traceable bale.
4. Under **Storage**, move stock, see its age and location history, or record how much cottonseed left and where it went. Open a bale's lot and send it whole to a trader or spinning mill using the handoff controls. The recipient accepts in **Handoffs** and can record its location in **Bale storage**.

To record a cottonseed withdrawal, open **Storage → Manage stock & view history** on a cottonseed lot. Enter **Cottonseed out (kg)** and **Destination**, then select **Issue cottonseed**. This reduces stock and records the destination on the ledger.

The reference ranges for the demo are 30–35% lint, 60–70% cottonseed and 150–175 kg per bale. The app highlights exceptions. It retains the existing 45% maximum lint yield and rejects outputs heavier than the raw input. Waste equals input less lint and cottonseed. Bale age is measured from pressing and a review reminder appears at 365 days. Earlier aggregate bale records keep their original weights, grades and counts.

**हिंदी में अभ्यास** — काडी के जिनिंग खाते में **जिनिंग और भंडारण** खोलें। अभ्यास लॉट से 500 किलो कपास, 165 किलो रुई, 325 किलो बिनौला, ग्रेड A और भंडारण स्थान दर्ज करें। 10 किलो अपशिष्ट जाँचकर **जिनिंग दर्ज करें** दबाएँ। **गाँठ बनाएँ** में उसी ग्रेड की 165 किलो रुई चुनकर एक गाँठ बनाएँ। **भंडार** में स्थान, आयु, स्थान परिवर्तन और बिनौले की निकासी देखें।

## Phase 6 · Farming and workers · खेती और श्रमिक

On existing local installations, run `npx prisma generate`, `npm run db:push` and `npm run db:market-demos` with the database running. This adds a demo worker and a separate **Demo · Field practice** seed lot. Existing accounts and sales are preserved.

1. Sign in as **Farmer** at Shivam Organic Farm. Open [Farming & workers](http://localhost:3000/work) and select the practice lot. Choose a task and date in Indian Standard Time. Record preparation, ploughing, dry or irrigated sowing, germination, irrigation, fertiliser, weeding, pests, pesticide use, flower and boll development or picking.
2. Under **Workers**, register a worker and select the lots they can use. You can credit their work without a login. To let them enter their own work, expand their profile, create a code and share it privately. They can create an account and choose **Have a worker invitation?** during setup. Codes work once for 48 hours. Generating another code cancels the previous one.
3. Try **Worker** on the sign-in page to open [My work](http://localhost:3000/worker). Save an activity and check **History**. The farmer can filter history by worker and lot. Deactivating a worker stops new entries and keeps their history available.

The English and Hindi register also supports handling and processing tasks for traders, ginners and manufacturing teams. The shared timeline records the activity, date, method and quantity where relevant. Names, minutes, product details and notes stay in the worker and supervisor register. Recording work leaves stock unchanged. Register a harvest or processing transaction separately to create output stock.

## Phase 7 · Product passports · उत्पाद पासपोर्ट

[प्रक्रिया गाइड](http://localhost:3000/guide) में खेती, आवक, नीलामी, तौल, भुगतान, जिनिंग और परिधान का पूरा क्रम देखें। [स्कैन पृष्ठ](http://localhost:3000/scan) पर **हिंदी** चुनें और `MP-COTTON-001` डालें। **परिधान से बीज तक** में स्रोत लॉट चुनकर खेत तक जाएँ।

- [MP-COTTON-001](http://localhost:3000/p/MP-COTTON-001) is a fictional example of a completed mandi sale, trader delivery, lint separation, pressing and garment production. [KAPAS-TEE-001](http://localhost:3000/p/KAPAS-TEE-001) shows the earlier multi-state example.
- In **Passports**, the brand or garment factory that owns a finished batch can publish or edit it. **Hang tag** opens a printable QR. Set `NEXT_PUBLIC_APP_URL` to the site reachable by shoppers before building and printing. A localhost URL works only on its host computer. The ID field also accepts a passport URL.
- Individual work appears under a number by default. In the work register, **My name on product passports** lets each person publish a display name across their contributions and remove it again. Payment details, register notes, minutes and worker profiles stay private.
- Ledger checks compare material records, parent links and accepted handoffs. New issues also cover public product details. Earlier issues cover the original public ID, product name, issuer and lot. Origin uses registered production locations from seed through stitching. Retail locations do not determine origin. The label describes traceability and carries no government certification. Page views include reloads.
- For an existing local demo, run `npx prisma generate`, `npm run db:push` and `npm run db:market-demos` before rebuilding. The example uses separate fictional partners and a simulated payment. No external registry or payment service is contacted.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions, Turbopack), React 19, TypeScript |
| Auth | Better Auth (email + password, Prisma adapter, role and organisation on the user) |
| Database | Prisma 7 + PostgreSQL (`@prisma/adapter-pg`). Neon on Vercel, PGlite locally |
| File storage | Private Vercel Blob for documents, or local disk when Blob storage is unconfigured |
| Ledger | Custom permissioned ledger modelled on Hyperledger Fabric (`src/lib/chain`) |
| Styling | Tailwind CSS v4, Fraunces / Hanken Grotesk / JetBrains Mono |
| Graphics | React Three Fiber (3D garment), Motion (fibre→garment animation), custom SVG genealogy graph |
| Maps / charts | Leaflet + react-leaflet (Esri basemap), Recharts |
| Other | `qrcode` (QR SVGs), Zod (validation), Sonner (toasts) |

## How the report maps to the code

| Report section | Implementation |
|---|---|
| Digital identities for lots | `Lot` model with 10 types, including loose lint and cottonseed; codes like `BALE-2026-0001` |
| Parent → child relationships (split, mix, transform) | `LotLink`. Partial handoffs split a lot into a linked child (`…-S1`) |
| Permissioned blockchain | `src/lib/chain/ledger.ts`: SHA-256 transaction hashes, Merkle roots, hash-linked blocks, per-org MSP identities, full-chain verification |
| Smart contracts | `src/lib/chain/contracts.ts`: `LotContract`, `TransferContract`, `EventContract`, `CertificationContract`, `DocumentContract`, `SensorContract`, `PassportContract`. They enforce existence, ownership, quantity, role and **mass balance** (e.g. lint cannot exceed 45% of raw cotton input). Rejected invocations are logged. |
| Off-chain documents + hash verification | Files live in Vercel Blob (or `storage/` locally); only the SHA-256 goes on-chain. **Documents → Tamper** swaps in a forged copy and verification shows the mismatch. |
| IoT (ESP32 / Raspberry Pi, MQTT) | Device registry, `POST /api/iot/ingest` with a per-device key, range validation, Merkle-anchoring of reading batches, simulator |
| AI / analytics | `src/lib/ai/detector.ts`: robust z-scores (median/MAD) with a logistic score, plus domain rules. Findings go to an auditor review queue. |
| QR + Digital Product Passport | `/p/[id]` (public), `/api/qr/[id]`, printable hang tag at `/tag/[id]`, camera scanner at `/scan` |
| Multimedia / CG | WebGL 3D tee dyed in the passport's shade, animated fibre→yarn→fabric→garment story, interactive material-flow graph, GIS route maps, infographics |
| Role-based dashboards | Each organisation type sees its own actions, stock, handoffs and flags. Auditors, brands and admin get network-wide views. |

## Walk through a fresh demo

1. Open **Scan** and select **MP-COTTON-001**. Switch between garment-to-seed and seed-to-garment views to inspect the farm, purchase and processing steps.
2. As **Malwa Cotton Traders**, open **Auctions** and bid on the open Badnawar listing. Switch to **Dhar Cotton Traders** to submit a higher bid. The **Badnawar Mandi officer** can award the highest eligible bid.
3. For a separate exercise, use the pre-awarded **Demo cart · 02** as Malwa. Follow the weighing and payment steps in Phase 3. Switch to **Shivam Organic Farm** to confirm the recorded payment.
4. As Malwa, dispatch part of the confirmed purchase to **Kadi Ginning**. Accept the delivery as Kadi under **Handoffs**. Compare the received lot with its parent harvest.
5. In **Ginning & storage**, use the separate practice lot to create lint and cottonseed. Press the lint, then inspect the bale and cottonseed in **Storage**.
6. As **Worker**, log an activity on the field practice lot. Sign in as the farmer to find it in **History**.

## Project structure

```text
prisma/schema.prisma        Database models and relationships
prisma/                     Demo seed, account upgrades and purchase backfill
src/lib/chain/              Ledger and business rules for each transaction
src/lib/ai/detector.ts      Statistical anomaly detection and domain rules
src/lib/trace.ts            Lot genealogy and sustainability allocation
src/lib/passport.ts         Public journey, origin and record verification
src/app/(app)/              Partner dashboards and market workflows
src/app/actions/            Server actions for partner operations
src/app/worker/             Worker activity entry and history
src/app/guide/              Bilingual process guide
src/app/{scan,p,tag}/       Scanner, product passports and printable tags
tests/                      Isolated workflow and demo upgrade coverage
```

## Deployment and existing data

The `vercel-build` script generates the Prisma client, runs `prisma db push`, then builds Next.js. Review schema changes and back up an existing database before deploying. The build does not seed sample records.

- Configure PostgreSQL through `DATABASE_URL`. If set, `DATABASE_URL_UNPOOLED` supplies Prisma's direct connection for schema changes.
- Set `BETTER_AUTH_SECRET` in the hosting environment. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the deployed origin before building so sign-in and printed QR links use the intended domain.
- Connect private Vercel Blob storage for uploaded documents. Keep secrets in the hosting environment and local environment files.
- For a manually uploaded deployment, publish the updated source separately. A GitHub push triggers deployment only when the project is connected and configured to deploy that branch.

| Maintenance command | When to use it |
|---|---|
| `npm run db:market-demos` | Add missing examples to the existing local demo on port 54329. |
| `npm run db:upgrade-demo-logins` | Restore missing mandi, trader and worker shortcuts on a compatible, previously seeded demo. This command checks existing accounts and preserves passwords. |
| `npm run db:post-purchases` | Create inventory lots for earlier confirmed purchases that have no stock lot yet. |

## Limits

The permissioned ledger runs within the application. Verification detects changes to recorded data. Original measurements and licence details still depend on participants and reviewers. Demo prices, taxes and policy limits are fictional. The app does not contact a government registry.
