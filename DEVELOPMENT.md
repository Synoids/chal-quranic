# DEVELOPMENT.md - Chal Quranic Management & Tutoring System

This document serves as the **Single Source of Truth** for the development of the Chal Quranic Information Management and Private Tutoring Service System. All architectural decisions, database schemas, feature requirements, business rules, UI guidelines, and implementation phases must refer to this document.

## 1. Project Overview
Chal Quranic is a private Al-Qur'an tutoring service offering both offline (primarily in Palembang) and online learning. The system aims to strengthen the online service to reach prospective students outside Palembang and to prepare the operational management for scaling from a single-teacher model to a multi-teacher model.

## 2. Existing Business Process & Current Model
- **Pricing (CONFIRMED)**: 
  - **Online**: Rp50,000/session (1 hour). Paid in advance.
  - **Offline (1 child)**: Rp80,000/session (1 hour). Paid after session.
  - **Offline (2 children)**: Rp150,000/session (1.5 hours). Paid after session.
  - **Offline (3+ children)**: Custom agreement (e.g., Rp200,000 for 2 hours). Paid after session.
  - *Notes*: Offline price includes transport. No distance variation. **No packages or subscriptions.** Frequency and schedule are fully flexible based on student needs.
- **Learning**: Online classes use Zoom (link provided after payment confirmation).
- **Scheduling**: Agreed upon manually between students and Chal Quranic. Managed in MS Word.
- **Data Management**: Student data (name, address, schedule, study time, Iqra/Qur'an level) is stored in MS Excel.
- **Communication & Reporting**: Done via WhatsApp.

## 3. Goals
1. Integrate processes currently scattered across Forms, Excel, Word, and WhatsApp.
2. Integrate online and offline student acquisition via the website, heavily promoting online services.
3. Manage student and teacher data centrally using an Account-First approach.
4. Manage assignments of students to teachers on an enrollment basis.
5. Manage learning schedules and actual teaching sessions separately.
6. Document teaching activities for every session.
7. Document student learning progress.
8. Provide students access to their schedules, learning history, and materials (Program vs. Session materials).
9. Support recap of teacher activities for payroll purposes.
10. Generate meaningful operational data for analysis.

## 4. Scope & Flow
- **Public Website** (Landing Page, Profile, Programs, Online/Offline Info)
- **Public Registration**: A prospective student/parent submits a public form (via `/apply` or `/daftar`).
  - **Multi-participant support**: One public submission can contain multiple participants.
  - One participant = one `registrations` row.
  - Rows from the same submission share the same `submission_group_id`.
  - Participant learning preferences belong to each participant individually.
  - Contact information belongs conceptually to the submitting parent/guardian.
  - Does NOT require a user account (no email/password needed upfront).
  - Primary contact channel: WhatsApp.
- **Admin Registration Management**:
  - Admins (identified by `profiles.role = 'ADMIN'`) can view and manage incoming public registrations.
  - **Registration Lifecycle (Status per participant)**:
    - `PENDING`: Public registration received / being followed up.
    - `ACTIVE`: Registration accepted administratively.
    - `REJECTED`: Registration rejected.
    - `CANCELLED`: Prospective learner cancelled / did not continue.
  - *IMPORTANT*: `ACTIVE` registration DOES NOT YET automatically create a Learner, Enrollment, or Account. Conversion to operational entities is a subsequent sub-phase.
- **Conversion Phase**: (TBD) When an application is approved, the Admin creates/links an Account, Learner, and Enrollment.
- **Student Management** (Profile, Enrollments, Schedules, Learning History, requires Account).
- **Teacher Management** (Profile, Active Enrollments/Students, Teaching History, Workload).
- **Teacher Assignment** (Based on Enrollment, not globally locking a student to one teacher).
- **Scheduling** (Manual entry of agreed routines).
- **Teaching Activity & Reporting** (Attendance, Progress, Session Materials).
- Lightweight E-Learning (Program Materials & Session Materials)
- Payroll Recap (Activity summary for payroll, not payment processing)
- Operational Analytics (Dashboards with real metrics)

## 5. Out of Scope
- Custom video conferencing / Video streaming platform
- Full LMS (like Moodle/Coursera) / Course marketplace
- Complex quiz/exam engines / Online certification
- Payment gateways / Automated payment systems (for MVP, until business flow is finalized)
- Native mobile applications
- AI tutors / AI material recommendation / AI scheduling
- Real-time chat

## 6. Actors & Permissions
| Role | Access Level | Capabilities |
| :--- | :--- | :--- |
| **Public / Prospective Student** | Unauthenticated | View landing page, programs, online/offline info. Register for an account. |
| **USER (Student)** | Authenticated | View own dashboard, active enrollments, schedule, Zoom links, learning history, and materials. (Note: "Active Student" is a business state defined by `USER + Active Enrollment`). |
| **TEACHER** | Authenticated | View own dashboard, schedule, assigned students/enrollments. Record attendance, submit teaching reports, add session materials/notes. |
| **ADMIN / Owner** | Authenticated (Full Access) | Manage programs/plans, enrollments, students, teachers, assignments, schedules, reports, payroll recaps, and analytics. |

## 7. Business Rules & Concepts
- **Account-First (CONFIRMED)**: Users register to create an account immediately.
- **Account ≠ Learner (CONFIRMED)**: An account is the person who logs in. A "Learner" is the person actually taking the classes. An account can have multiple learners (e.g., Parent managing multiple Children). Children DO NOT have their own login accounts.
- **Learner Relationship (CONFIRMED)**: Learners can be related to the account as `SELF`, `CHILD`, or `OTHER`.
- **Learner ≠ Enrollment (CONFIRMED)**: An enrollment is a learner's subscription to a specific program. A learner can have multiple enrollments over time.
- **Student is a State, Not a Role (CONFIRMED)**: There is no `STUDENT` role in Auth. A user becomes an active student when they have a Learner with an `ACTIVE` Enrollment.
- **Program vs. Service Offering (CONFIRMED)**: 
  - *Program*: "What do I learn?" (e.g., Iqra, Tahsin). Will be stored as master data in DB.
  - *Learning Mode*: Online or Offline.
- **Enrollment (CONFIRMED)**: The core domain representing a learner's active participation. Minimal states: `PENDING`, `ACTIVE`, `REJECTED`, `CANCELLED`.
- **Teacher Assignment (CONFIRMED)**: Teachers are assigned at the Enrollment level. A learner can have multiple teachers.
- **Schedule vs. Teaching Session (CONFIRMED)**: 
  - *Schedule*: The agreed-upon plan (e.g., every Monday 19:00).
  - *Teaching Session*: The actual occurrence.
- **Payment Timing (CONFIRMED)**:
  - *Online*: Paid IN ADVANCE before the session. Student receives Zoom link and PDF material only after payment confirmation.
  - *Offline*: Paid AFTER the teaching session occurs.
- **Lightweight E-Learning (CONFIRMED)**: 
  - *Program Materials*: Reusable content linked to a Program.
  - *Session Materials*: Specific context/files linked to a Teaching Session.
- **Zoom Integration (CONFIRMED)**: External links only. No Zoom API, OAuth, or automated creation. Link management format (PMI vs unique) is flexible.

## 8. Core User Flow

```mermaid
graph TD
    A[Visitor] --> B[Public Registration /daftar]
    B --> C[Submit Form registrations: PENDING]
    C --> D[WhatsApp Follow-up]
    D --> E[Admin Accepts Registration: ACTIVE]
    E --> F[Learning Service Begins]
    F --> G[Account Access Provided when available]
    G --> H[Student Login /login]
```

**Note on Public Registration Flow:**
- Public registration (`/daftar`) **DOES NOT** require an account, email, or password.
- The "Masuk" (`/login`) button is strictly for users who already have an account/access provisioned.

**Teacher / Learning Flow:**
`Enrollment Active -> Teacher Assigned -> Schedule Created -> Teaching Session Occurs -> Teacher Logs Attendance/Report/Material -> Account Views History`

## 9. Sitemap & Routes

### Public
- `/` - Home (Focus on conversion and Online Tutoring emphasis)
- `/services` - Programs & Online/Offline Info
- `/register` - Account Registration
- `/login` - Login

### Student
- `/student` - Dashboard (Shows Active Enrollment, Next Schedule, Teacher, Join Class, Progress)
- `/student/enrollments` - Manage/View Enrollments
- `/student/schedule` - Schedule
- `/student/history` - Learning History & Progress
- `/student/materials` - Program & Session Materials
- `/student/profile` - Profile

### Teacher
- `/teacher` - Dashboard
- `/teacher/schedule` - Schedule
- `/teacher/students` - Assigned Enrollments/Students
- `/teacher/sessions` - Teaching Sessions & Reports
- `/teacher/profile` - Profile

### Admin
- `/admin` - Dashboard & Analytics
- `/admin/programs` - Manage Programs & Plans
- `/admin/enrollments` - Manage Orders/Enrollments & Payments (TBD)
- `/admin/students` - Manage Students
- `/admin/teachers` - Manage Teachers
- `/admin/assignments` - Manage Teacher Assignments
- `/admin/schedules` - Manage Schedules
- `/admin/sessions` - Manage Teaching Sessions
- `/admin/payroll` - Payroll Recap

## 10. MVP (Minimum Viable Product)
Prioritize end-to-end vertical flow without locking in the payment process:
`Landing Page -> Service Selection -> Account Registration/Login -> Enrollment (Admin manually activates) -> Teacher Assignment -> Schedule -> Teaching Session -> Learning Report -> Student Learning History.`

## 11. Proposed Database Model

```mermaid
erDiagram
    USERS ||--o| PROFILES : "has"
    PROFILES {
        uuid id PK
        string role "USER, TEACHER, ADMIN"
        string full_name
        string phone
    }
    
    PROFILES ||--o{ LEARNERS : "manages"
    LEARNERS {
        uuid id PK
        uuid profile_id FK
        string relationship "SELF, CHILD, OTHER"
        string full_name
        date dob
    }

    PROGRAMS ||--o| PROGRAM_MATERIALS : "contains"
    PROGRAMS {
        uuid id PK
        string name
        string description
    }
    PROGRAM_MATERIALS {
        uuid id PK
        uuid program_id FK
        string type
        string url
    }

    LEARNERS ||--o{ ENROLLMENTS : "has"
    ENROLLMENTS {
        uuid id PK
        uuid learner_id FK
        uuid program_id FK
        string learning_mode "ONLINE, OFFLINE"
        string address "null if online"
        string status "PENDING, ACTIVE, REJECTED, CANCELLED"
        timestamp created_at
    }

    TEACHER_ASSIGNMENTS ||--o| SCHEDULES : "has"
    TEACHER_ASSIGNMENTS {
        uuid id PK
        uuid enrollment_id FK
        uuid teacher_id FK
        string status "Active/Ended"
    }

    SCHEDULES ||--o| TEACHING_SESSIONS : "has"
    SCHEDULES {
        uuid id PK
        uuid assignment_id FK
        string day_of_week
        time start_time
        string meeting_link "optional"
    }

    TEACHING_SESSIONS ||--o| SESSION_MATERIALS : "has"
    TEACHING_SESSIONS {
        uuid id PK
        uuid schedule_id FK
        date session_date
        string attendance_status
        text topic
        text teacher_notes
        text student_progress
    }
    SESSION_MATERIALS {
        uuid id PK
        uuid session_id FK
        string type
        string url
    }
    
    PAYMENTS {
        uuid id PK
        uuid session_id FK
        numeric amount
        string status "PENDING, CONFIRMED"
        string receipt_url
    }
```
*Note: `auth.users` is managed by Supabase. `PROFILES` extends user details.*

## 12. Authentication & Authorization
- **Public**: No auth required for landing/services.
- **RBAC**: ADMIN, TEACHER, USER roles.
- **Backend Enforcement**: Supabase Row Level Security (RLS) is strictly used.
  - TEACHERS can only SELECT/UPDATE data linked to their `profile_id` via `TEACHER_ASSIGNMENTS`.
  - USERS can only SELECT data linked to their `profile_id` via `ENROLLMENTS`.
  - ADMINS have full access.

## 13. Analytics Requirements
Meaningful operational metrics:
- Registered accounts vs. Active students (with active enrollments).
- Enrollment distribution by Program and Service Type (Online vs Offline).
- Enrollment growth and conversion rates.
- Teacher workload (active enrollments, session counts).
- Attendance rates and session completion.
- Geographical distribution (if captured).

## 14. Tech Stack
- **Framework**: Next.js (App Router), React, TypeScript.
- **Styling**: Tailwind CSS, shadcn/ui.
- **Database & Auth**: Supabase (PostgreSQL, Auth, RLS, Storage).
- **Validation & Forms**: Zod, React Hook Form.
- **Principles**: Type-safe, secure, maintainable, responsive, avoid overengineering.

## 15. Architecture
- **Server-First**: Leverage React Server Components and Server Actions. Client components only for interactivity.
- **Security Boundary**: Supabase RLS is the primary security layer, not just frontend conditional rendering.
- **Separation of Concerns**: Keep UI components isolated from complex data-fetching/validation logic where possible.

## 16. UI/UX Direction
- **Public Website**: Welcoming, trustworthy, modern, optimized for parents/students, highlights Online Tutoring, clear CTAs ("Daftar Sekarang"). Not a SaaS dashboard look. Simple navigation.
- **Application Dashboard**: Clean, simple, highly responsive (mobile-first approach), utilizing Indonesian language naturally. Displays dynamic states (e.g., "Anda belum memiliki program aktif" if no enrollment exists).

## 17. Development Phases
- **Phase 0 — Foundation**: Project setup, architecture, DB foundation (Profiles, auth).
- **Phase 1 — Registration & Enrollment**: Learner management, enrollment flow, programs DB foundation, RLS, UI for registration.
- **Phase 2 — Core Domain & Admin**: Admin management of programs, enrollments activation, teacher/user profiles.
- **Phase 3 — Assignment & Scheduling**: Teacher assignments based on enrollments, schedule creation.
- **Phase 4 — Teaching & Learning**: Teaching sessions, attendance, reporting, materials.
- **Phase 5 — Dashboard Integration**: Student dashboard (history, materials), Teacher dashboard (workload).
- **Phase 6 — Analytics & Payroll**: Admin analytics, Payroll recap structure.
- **Phase 7 — Hardening**: RLS audit, UI refinement, TBD flow finalization (Pricing/Payment).

## 18. Known TBD / DO NOT ASSUME
- **Payment Processing**: Whether manual bank transfers with proof of payment upload will be used exclusively, or if a payment gateway will be introduced later.
- **Cancellation / Reschedule**: Rules for missed sessions.
- **Student Program Structure**: The exact list of final real programs.
- **Payroll Formula**: How teachers are compensated (per session, per student, etc.).
- **Substitute Teacher**: Mechanism for handling absent teachers for a specific session.
- **Teaching Report**: Mandatory exact fields needed by the owner.

## 19. AI Development Rules
1. Read `DEVELOPMENT.md` completely before implementing a feature.
2. Treat it as the project's source of truth.
3. Do not add features outside the defined scope without approval.
4. Do not invent business rules.
5. If a business rule is unknown, mark it as `TBD` instead of guessing.
6. Do not overengineer.
7. Prioritize MVP and end-to-end flows.
8. Reuse existing components before creating duplicates.
9. Keep database schema, TypeScript types, validation, and UI consistent.
10. Do not use mock data after the real backend for that feature exists.
11. Never weaken authorization/RLS just to make a feature work.
12. Do not silently change database architecture.
13. Significant architectural decisions must be documented.
14. Before changing an established business rule, request confirmation.
15. Fix root causes instead of applying temporary workarounds.
16. Do not implement speculative features because they "might be useful".
17. Preserve working functionality while adding new features.
18. Keep implementation proportional to a Capstone Project with a short development timeline.

## 20. Definition of Done
A feature is done when it has:
- Functional UI with responsive behavior.
- Real data integration.
- Form/Input validation (Zod).
- Authorization (RLS & frontend checks).
- Database integrity handling.
- Loading and empty states.
- Error handling.
- No obvious regressions.

---

## Open Decisions
The following items need your confirmation before their related modules can be finalized:
1. **Payment Processing**: Will we use manual transfers with proof of payment exclusively, or integrate a gateway?
2. **Payroll Formula**: How exactly will teacher compensation be calculated based on the session logs?
3. **Substitute Teachers**: If a teacher cannot attend a specific session, how should the system handle assigning a temporary replacement?
4. **Teaching Report Detail**: What are the strict, mandatory fields Dea requires for every single teaching session report?

## Recommended First Implementation
Since the core Pricing and Service model is now confirmed (pay-per-session), development proceeds on:
- **Phase 0**: Project setup, Supabase connection, `profiles` table setup for accounts.
- **Phase 1**: Public website (Landing Page, Program presentation) and Account Registration/Login flow.
- **Phase 2 (Partial)**: Admin management of `programs` and user profiles, and building the `SERVICE_OFFERINGS` foundation.
