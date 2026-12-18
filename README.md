# BRIEFORA AI
### Intelligent Client Brief-to-Delivery Workspace

BRIEFORA AI is an AI-assisted project management workspace designed for digital agencies and software development teams. It transforms client ideas into structured project requests, AI-generated scope drafts, approved project plans, and transparent project delivery workflows.

## Overview

BRIEFORA AI helps agencies manage the complete client project lifecycle:

1. Clients submit project requirements through a guided form.
2. AI analyses the submitted brief and generates a structured draft.
3. Agency staff review and approve the proposed scope.
4. Approved requests are converted into projects.
5. Teams manage milestones, tasks, files, and collaboration.
6. Clients track project progress through a secure client portal.

**Important:** AI-generated content is a draft and requires human review and approval.

## Key Features

### Client Intake
- Public landing page.
- Multi-step project brief submission.
- Project types and requirement collection.
- Request reference and status tracking.

### AI Brief Analyst
- AI-assisted brief analysis.
- Structured project summaries.
- Requirements and clarification questions.
- Assumptions, risks, and suggested phases.
- Human review before approval.

### Agency Dashboard
- Role-aware dashboard.
- Request management and filtering.
- Project management.
- Team management and invitations.
- Organization and profile settings.

### Project Management
- Project creation and status tracking.
- Milestone management.
- Task creation, assignment, and priorities.
- Task comments and collaboration.
- Project activity timeline.
- Project file management.

### Client Portal
- Client-specific project access.
- Client-visible milestones and tasks.
- Project progress tracking.
- Notifications.
- Comments and feedback.

### Security
- Supabase authentication.
- Role-based authorization.
- Organization and client access boundaries.
- Row Level Security (RLS).
- Private project file storage.
- Server-side environment variables.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack application |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Supabase | Authentication, PostgreSQL and Storage |
| Gemini API | AI-powered brief analysis |
| Lucide React | Icons |
| Git & GitHub | Version control |
| Vercel | Deployment |

## Project Structure

```text
briefora-ai/
├── app/
│   ├── app/
│   │   ├── dashboard/
│   │   ├── notifications/
│   │   ├── projects/
│   │   ├── requests/
│   │   ├── settings/
│   │   └── team/
│   ├── auth/
│   ├── client/
│   ├── login/
│   └── start-project/
├── src/
│   ├── features/
│   │   └── auth/
│   └── lib/
│       └── supabase/
├── public/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Getting Started

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Open the Project

```bash
cd briefora-ai
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root.

Add the following variables:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

GEMINI_API_KEY=your_gemini_api_key
```

Replace the placeholder values with your own credentials.

**Security:** Never commit `.env.local`, API keys, passwords, or private credentials to GitHub.

### 5. Configure Supabase

1. Create a Supabase project.
2. Configure Supabase Authentication.
3. Set up the required PostgreSQL tables and relationships.
4. Configure Row Level Security policies.
5. Configure the private `project-files` Storage bucket.
6. Add the Supabase credentials to `.env.local`.

### 6. Run the Development Server

```bash
npm run dev
```

Open:

http://localhost:3000

### 7. Create a Production Build

```bash
npm run build
```

## Application Routes

| Route | Description |
|---|---|
| `/` | Public landing page |
| `/start-project` | Client project submission |
| `/login` | User authentication |
| `/app/dashboard` | Agency dashboard |
| `/app/requests` | Project request management |
| `/app/projects` | Project management |
| `/app/team` | Team management |
| `/app/settings` | Organization settings |
| `/app/notifications` | Agency notifications |
| `/client/dashboard` | Client dashboard |
| `/client/projects/[id]` | Client project details |

## User Roles

- **Agency Admin:** Manages the organization, team, settings, requests, and projects.
- **Project Manager:** Reviews requests, manages projects, milestones, and tasks.
- **Team Member:** Works on assigned projects and tasks.
- **Client:** Views their own projects and permitted updates.

## Security and Privacy

BRIEFORA AI is designed with access control and data privacy in mind.

- Protected application routes.
- Server-side authorization checks.
- Client-specific project access.
- Private file storage.
- Role-based permissions.
- Environment-based API credentials.

## Deployment

The application is intended for deployment using Vercel.

Deployment steps:

1. Push the source code to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables.
4. Deploy the application.
5. Configure the production site URL and Supabase settings.
6. Verify authentication and the primary project workflow.

**Production URL:** To be added after deployment.

## Project Status

Core application workflows have been implemented and tested, including client intake, AI-assisted analysis, agency request review, project management, team management, and the client portal.

Build and selected security checks have been completed. Mobile QA, browser console review, and production deployment remain part of final verification.

## Internship Project

**Project Name:** BRIEFORA AI  
**Project Type:** Full-Stack SaaS MVP  
**Prepared by:** Vanshika Khandelwal  
**Organization:** VIRELEO

---

*BRIEFORA AI — From client brief to successful project delivery.*