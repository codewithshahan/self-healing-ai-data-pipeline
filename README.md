
# Self-Healing AI Data Pipeline with Node.js

A reusable Node.js web data pipeline that turns unpredictable web data into clean, validated JSON for **REST APIs, AI agents, frontends, and RAG workflows**.

Built with **Bright Data Scraper Studio**, Node.js, and Clean Architecture principles.

## Architecture

```text
Web
 ↓
Bright Data Scraper Studio
 ↓
Dataset Adapter
 ↓
Normalize → Validate → Deduplicate
 ↓
Snapshot + O(N) Delta Comparison
 ↓
REST API / CLI / AI Agent / RAG
````

The core application works with a stable:

```js
{ id, value, label, metadata }
```

contract instead of depending on website-specific HTML or DOM structure.

## Features

* Self-healing web extraction
* Payload-agnostic data contract
* Node.js REST API
* Stateful JSON snapshots
* O(N) historical delta detection
* Created / updated / removed tracking
* Data validation and anomaly detection
* Interactive Texas real-estate tracker
* AI/RAG-ready structured output

## Project Structure

```text
src/
├── api/          # REST API
├── cli/          # Terminal applications
├── collectors/   # Bright Data/any scraper tool collection clients
└── pipeline/
    ├── adapters.js
    ├── normalize.js
    ├── validate.js
    ├── deduplicate.js
    ├── compare.js
    ├── classify.js
    └── snapshot.js
```

## Quick Start

### 1. Install

```bash
git clone <your-repository-url>
cd <your-repository>
npm install
```

### 2. Configure

Create `.env`:

```env
PORT=3000
BRIGHTDATA_API_TOKEN=your_token
BRIGHTDATA_COLLECTOR_ID=your_collector_id
```

### 3. Run

```bash
npm run track
```

Or start the API:

```bash
npm run dev
```

## Developer Scraper Workflow

Bright Data's CLI is used for **developer-side scraper creation, testing, and self-healing**:

```bash
npx -p @brightdata/cli bdata login
```

The Node.js application itself consumes the published collector through the **Collection API**, keeping scraper infrastructure separate from application logic.

## Real-World Example

The final implementation includes a **Texas Real Estate Price Tracker** that can:

* Select Houston or Dallas
* Filter listings by bedrooms
* Collect live HAR.com data
* Compare against previous snapshots
* Detect price changes
* Detect new and removed listings
* Display the results in the terminal

## Learn More (My blogs)
https://dev.to/codewithshahan
https://www.freecodecamp.org/news/author/codewithshahan/
https://medium.com/@codewithshahan

```
```
