# Career Operations System (Career OS)
## Product Requirements Document (PRD)

---

# 1. Executive Summary

## Product Name
Career Operations System (Career OS)

## Product Type
Desktop-first personal productivity platform for:
- Job discovery
- Application management
- Recruiter outreach
- Resume versioning
- Career analytics
- Opportunity intelligence

## Product Vision
Build a centralized operational system that transforms chaotic job hunting into a structured, data-driven workflow.

The platform should help users:
- discover opportunities
- manage applications
- optimize resumes
- track recruiter outreach
- improve callback rates
- organize career assets
- manage international and domestic job pipelines

Unlike traditional job trackers, Career OS focuses on:
- proactive sourcing
- opportunity intelligence
- outreach workflows
- analytics-driven iteration
- productivity-first execution

---

# 2. Goals & Objectives

## Primary Goals

### 1. Centralize Career Workflow
Create a single operational hub for all career-related workflows.

### 2. Improve Application Efficiency
Reduce friction in:
- discovering jobs
- researching companies
- applying
- tracking progress
- following up

### 3. Improve Callback Rates
Use:
- resume version tracking
- analytics
- source tracking
- recruiter outreach

To optimize career outcomes.

### 4. Support International Hiring
Provide dedicated workflows for:
- Singapore
- Dubai/UAE
- future Germany expansion

### 5. Create Repeatable Systems
Turn job hunting into:
- measurable
- repeatable
- structured operations

---

# 3. User Profile

## Primary User
Single-user MVP.

Target persona:
- Product Designer
- International job seeker
- High-volume applicant
- Desktop productivity-heavy workflow
- Uses Notion extensively
- Requires multiple resume versions
- Needs recruiter outreach support

## User Characteristics
- Applies to both domestic and international roles
- Maintains multiple resume versions
- Uses cold outreach/networking
- Researches companies deeply
- Requires structured workflows
- Needs visibility into performance metrics

---

# 4. Core Product Philosophy

## Product Principles

### 1. Productivity First
The system should optimize:
- speed
- workflows
- keyboard navigation
- information density
- operational clarity

### 2. Desktop First
Primary environment:
- laptop/desktop
- multi-pane workflows
- large tables
- contextual side panels

### 3. Human-Controlled Automation
Automation should assist, not fully automate.

Examples:
- manual sync
- manual apply tracking
- optional enrichment

### 4. Operational Intelligence
The platform should provide:
- actionable insights
- sourcing intelligence
- application performance data
- recruiter visibility

### 5. Notion as Source of Truth
Notion should function as:
- operational database
- relationship store
- analytics layer
- structured content system

---

# 5. Product Scope

## In Scope

### Job Discovery
- scrape jobs from multiple platforms
- normalize job data
- group duplicates
- enrich metadata
- organize by region

### Application Tracking
- manual application logging
- custom pipelines
- stage tracking
- application notes
- follow-up management

### Resume Versioning
- multiple resume tracking
- region-specific resumes
- performance analytics
- version history

### Recruiter Outreach
- recruiter tracking
- outreach logging
- follow-up tracking
- hiring manager discovery

### Analytics
- callback tracking
- resume performance
- source performance
- regional performance

### Company Intelligence
- funding stage
- hiring activity
- company size
- design maturity
- founders

---

## Out of Scope (MVP)

### AI Auto Applying
Not included.

### Fully Automated Applying
Not included.

### Browser Extension
Future possibility.

### Multi-user Collaboration
Future possibility.

### Real-time Sync
Avoided for MVP.

### Native Mobile App
Not included.

### Full CRM Automation
Not included.

---

# 6. System Architecture

## High-Level Architecture

```txt
Dashboard Frontend
    ↓
Backend/API Layer
    ↓
Scraping + Enrichment Services
    ↓
Normalization Layer
    ↓
Notion API
    ↓
Notion Databases
```

---

# 7. Technical Stack

## Frontend

### Framework
- Next.js App Router

### Language
- TypeScript

### Styling
- Tailwind CSS

### UI Components
- shadcn/ui

### Tables
- TanStack Table

### Charts
- Recharts

---

## Backend

### Runtime
- Node.js

### API Layer
- Next.js API routes

### Scheduling
- Cron jobs/manual triggers

---

## Database Layer

### Primary Database
- Notion API

### File Storage
- Google Drive

---

## Scraping

### Core Scraping Engine
- Playwright

### Optional Future Scaling
- Apify

---

## Automation

### Recommended
- n8n

### Optional
- Make.com

---

## Enrichment APIs

### Apollo.io
- recruiter enrichment
- company enrichment

### Hunter.io
- email verification

### Prospeo
- optional email discovery

---

# 8. Information Architecture

## Primary Navigation

```txt
Dashboard
├── India Jobs
├── International Jobs
├── Applications
├── Outreach
├── Companies
├── Recruiters
├── Resume Versions
├── Portfolio Checklist
├── Analytics
└── Settings
```

---

# 9. Core Modules

# 9.1 India Jobs Module

## Purpose
Manage domestic job opportunities.

## Key Characteristics
- high-volume workflow
- rapid filtering
- fast triage
- portal-heavy applications

## Data Sources
- LinkedIn
- Naukri
- Wellfound
- Instahyre
- Foundit

## Core Features
- table view
- filters
- saved searches
- grouped duplicates
- recruiter links
- company intelligence
- apply links
- enrichment trigger

## Fields
- Job Title
- Company
- Location
- Experience Required
- Salary
- Source
- Apply URL
- Skills
- Status
- Recruiter
- Company Size
- Created Date
- Last Seen
- Notes

---

# 9.2 International Jobs Module

## Purpose
Manage international opportunities.

## Supported Regions
- Singapore
- Dubai/UAE
- Germany (future)

## Key Characteristics
- curated workflow
- recruiter outreach-heavy
- research-oriented
- slower hiring cycles

## Sources
- MOM Employment Agencies
- LinkedIn
- company career pages
- ATS systems

## Additional Fields
- Visa Sponsorship
- Relocation Support
- Currency
- ATS Platform
- Recruiter Agency
- Hiring Activity
- Design Team Presence

---

# 9.3 Applications Module

## Purpose
Track all active applications.

## Workflow Type
Kanban + Table hybrid.

## Pipelines

### India Pipeline
```txt
Saved
Applied
Assignment
Interview
Final Round
Offer
Rejected
Ghosted
```

### International Pipeline
```txt
Saved
Researching
Outreach Sent
Applied
Recruiter Screen
Hiring Manager
Assignment
Panel Interview
Visa Discussion
Offer
Rejected
```

## Core Fields
- Job Relation
- Region
- Status
- Resume Version Used
- Portfolio Version Used
- Applied Date
- Interview Date
- Notes
- Follow-up Date
- Callback Received
- Outcome
- Application Method

---

# 9.4 Resume Versioning Module

## Purpose
Track performance and evolution of resumes.

## Resume Categories
- India Resume
- Singapore Resume
- Dubai Resume
- Startup Resume
- Enterprise Resume
- AI-focused Resume

## Core Features
- immutable version history
- Google Drive integration
- active version tracking
- performance analytics
- application relations

## Fields
- Resume Name
- Region
- Version Number
- Focus Area
- Drive Link
- ATS Score
- Notes
- Callback Rate
- Active Version
- Last Updated
- Change Log

---

# 9.5 Outreach CRM

## Purpose
Track recruiter and hiring manager communication.

## Features
- recruiter tracking
- outreach status
- follow-up reminders
- LinkedIn links
- response tracking

## Fields
- Recruiter Name
- Company
- Role
- LinkedIn URL
- Contact Source
- Outreach Sent
- Follow-up Date
- Response Status
- Notes

---

# 9.6 Companies Module

## Purpose
Track company intelligence.

## Features
- company metadata
- hiring activity
- design maturity tracking
- target company management

## Fields
- Company Name
- Website
- LinkedIn
- Industry
- Funding Stage
- Company Size
- Founders
- Design Team Exists
- Careers Page
- ATS Platform
- Hiring Activity
- Notes

---

# 9.7 Analytics Module

## Metrics

### Callback Rate
```txt
Callbacks / Applications
```

### Source Performance
Track:
- LinkedIn
- Naukri
- Recruiter outreach
- careers pages
- referrals

### Resume Performance
Track:
- version-based success
- callback rate
- region performance

### Regional Performance
Compare:
- India
- Singapore
- Dubai

---

## Dashboard Sections

### Top KPIs
- Total Applications
- Callback Rate
- Interviews
- Offers

### Charts
- application trends
- callback trends
- source performance
- resume performance

---

# 9.8 Checklist Module

## Purpose
Pre-application quality control.

## Features
- resume readiness
- portfolio QA
- ATS checks
- outreach preparation

## Example Checklist Items
- Resume updated
- Portfolio mobile tested
- Case study proofread
- ATS score checked
- Cover letter customized
- LinkedIn updated
- Outreach draft ready

---

# 10. Scraping Architecture

## Scraping Workflow

```txt
Manual Sync Trigger
    ↓
Scraper Workers
    ↓
Raw Jobs Collection
    ↓
Normalization
    ↓
Deduplication
    ↓
Canonical Job Creation
    ↓
Notion Sync
```

---

## Sources

### India
- LinkedIn
- Naukri
- Wellfound
- Foundit
- Instahyre

### International
- MOM directory
- LinkedIn
- ATS systems
- careers pages

---

## ATS Platforms
- Greenhouse
- Lever
- Workable
- Ashby
- BambooHR

---

# 11. Deduplication System

## Architecture

### Raw Jobs Table
Stores all scraped jobs.

### Canonical Jobs Table
Stores grouped jobs.

---

## Deduplication Logic
Compare:
- normalized title
- company
- location
- description similarity
- ATS URLs

---

## Grouped Source Structure

Example:

```txt
Senior Product Designer
 ├── LinkedIn
 ├── Greenhouse
 ├── Recruiter Agency
 └── Wellfound
```

---

# 12. Enrichment System

## Public Enrichment (MVP)

### Extract:
- recruiter names
- hiring manager names
- LinkedIn URLs
- ATS platform
- careers links

---

## Optional Enrichment

### Apollo
- recruiter discovery
- company intelligence

### Hunter
- email verification

---

## Trigger Strategy
Manual enrichment only.

Example:
```txt
User clicks “Enrich Contacts”
```

---

# 13. Sync Architecture

## Sync Philosophy
Avoid real-time complexity.

---

## Workflow

```txt
Dashboard Action
    ↓
API Layer
    ↓
Notion Update
    ↓
UI Refresh
```

---

## Bidirectional Sync

### Supported
- dashboard updates Notion
- Notion updates dashboard

### Avoided
- realtime websocket syncing

---

# 14. UX Design System

## UX Inspiration
- Linear
- Attio
- Notion
- Ashby
- Teal

---

## UX Principles

### Information Density
Optimize for heavy workflows.

### Keyboard Friendly
Fast navigation.

### Multi-pane Layouts
Avoid excessive modals.

### Contextual Actions
Actions should remain visible.

---

## Layout Structure

### Left Sidebar
Primary navigation.

### Main Content
Table-heavy workspace.

### Right Context Panel
Details + actions.

---

# 15. Power Features

## Saved Filters
Examples:
- Singapore + AI
- Dubai + Visa Sponsorship
- India + Founding Designer

---

## Quick Apply Session

Example:

```txt
Goal: Apply to 5 Singapore jobs
```

Workflow:
- shortlist
- enrich
- apply
- outreach
- follow-up

---

## Keyboard Shortcuts

Examples:
- CMD + K → global search
- J/K → navigate jobs
- A → mark applied
- E → enrich contacts
- F → follow-up

---

# 16. MVP Scope

## Included
- dashboards
- notion sync
- scraping
- deduplication
- applications
- outreach tracking
- analytics
- resume versioning
- company intelligence

---

## Deferred
- AI scoring
- auto applying
- browser extension
- mobile app
- real-time collaboration
- advanced CRM automation

---

# 17. Risks & Challenges

## LinkedIn Rate Limiting
Mitigation:
- manual sync
- Playwright sessions
- low-frequency scraping

---

## Notion API Performance
Mitigation:
- batching
- caching
- pagination
- selective syncing

---

## Data Duplication
Mitigation:
- canonical models
- normalization layer

---

## Enrichment API Costs
Mitigation:
- manual enrichment trigger
- high-priority-only enrichment

---

# 18. Future Roadmap

## Phase 2
- AI job matching
- resume recommendations
- outreach drafting
- smart prioritization

---

## Phase 3
- browser extension
- automation workflows
- application autofill

---

## Phase 4
- multi-user support
- SaaS conversion
- recruiter CRM expansion

---

# 19. Success Metrics

## Product Metrics
- daily active usage
- applications tracked
- outreach actions completed
- jobs synced successfully

---

## Career Metrics
- callback rate improvement
- interview conversion
- recruiter response rate
- resume performance improvement

---

# 20. Final Product Positioning

Career OS is not a traditional job tracker.

It is:
- a sourcing engine
- an application CRM
- a recruiter outreach system
- a career intelligence dashboard
- a productivity operating system for job hunting

The product should feel like:
- an operational command center
- a productivity tool
- a personal career intelligence platform

rather than:
- a generic job board
- a simple Kanban tracker
- a passive application logger.

