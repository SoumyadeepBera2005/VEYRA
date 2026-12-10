# MediTrack -- Medicine Reminder Website

## Project Specification Spreadsheet

**Project type:** Responsive web application\
**Purpose:** Help users manage medicines, schedule reminders, and track
medication history.\
**Design direction:** Modern healthcare SaaS dashboard; clean,
accessible, mobile-first.\
**Working tagline:** Never miss your medicine. Stay on track.

------------------------------------------------------------------------

## 1. Project Overview

  -----------------------------------------------------------------------
  Item                                Specification
  ----------------------------------- -----------------------------------
  Project name                        MediTrack

  Application type                    Medicine reminder and tracking
                                      website

  Target devices                      Mobile, tablet, desktop

  Primary users                       Individuals managing their own
                                      medicine schedule

  Frontend                            React.js + Vite

  Styling                             Tailwind CSS

  Backend                             Node.js + Express.js

  Database                            MySQL

  Authentication                      JWT

  Icons                               Lucide React

  Charts                              Recharts

  Date/time utility                   Day.js

  PWA                                 Phase 2

  Notifications                       Browser Notifications API; push
                                      notifications in a later phase
  -----------------------------------------------------------------------

## 2. Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                React.js + Vite         Build the user
                                                  interface

  CSS framework           Tailwind CSS            Responsive styling

  Icons                   Lucide React            Consistent interface
                                                  icons

  Backend                 Node.js                 Server-side runtime

  API framework           Express.js              REST API development

  Database                MySQL                   Store users, medicines,
                                                  reminders and logs

  Authentication          JWT + bcrypt            Secure login and
                                                  password hashing

  Charts                  Recharts                Dashboard and adherence
                                                  charts

  Date/time               Day.js                  Date and time
                                                  formatting

  Notifications           Notifications API       Browser notifications
                                                  while supported

  PWA                     Web App Manifest +      Installable app
                          Service Worker          experience in Phase 2
  -----------------------------------------------------------------------

## 3. Pages and Navigation

  -------------------------------------------------------------------------------
  Page ID        Page name      Route              Purpose         Priority
  -------------- -------------- ------------------ --------------- --------------
  P01            Landing /      `/login`           Sign in to the  Must Have
                 Login                             account         

  P02            Register       `/register`        Create a new    Must Have
                                                   account         

  P03            Dashboard      `/dashboard`       Today's         Must Have
                                                   overview and    
                                                   next reminders  

  P04            Add Medicine   `/medicines/add`   Add a medicine  Must Have
                                                   and its         
                                                   schedule        

  P05            Medicine List  `/medicines`       View and manage Must Have
                                                   all medicines   

  P06            Schedule       `/schedule`        Daily and       Must Have
                                                   weekly reminder 
                                                   schedule        

  P07            Medicine       `/history`         View taken,     Must Have
                 History                           missed and      
                                                   skipped records 

  P08            Settings       `/settings`        Notification,   Must Have
                                                   theme and time  
                                                   preferences     

  P09            Profile        `/profile`         View and update Should Have
                                                   user details    
  -------------------------------------------------------------------------------

## 4. Dashboard UI Specification

  --------------------------------------------------------------------------
  Component      Information /  Desktop layout Mobile layout  Priority
                 Behaviour                                    
  -------------- -------------- -------------- -------------- --------------
  Welcome header User name and  Top header     Compact top    Must Have
                 current date                  header         

  Today's        List of        Main content   Full-width     Must Have
  medicines      scheduled      cards          stacked cards  
                 medicines                                    

  Upcoming       Next scheduled Highlight card Top summary    Must Have
  reminder       medicine and                  card           
                 time                                         

  Taken count    Number of      Statistic card Compact        Must Have
                 doses marked                  statistic      
                 taken today                                  

  Missed count   Number of      Statistic card Compact        Must Have
                 missed doses                  statistic      
                 today                                        

  Adherence rate Taken doses    Statistic /    Compact        Must Have
                 divided by due chart          statistic      
                 doses                                        

  Quick Add      Navigate to    Header or      Floating or    Must Have
                 Add Medicine   floating       prominent      
                                action         button         

  Recent         Latest         Activity panel Stacked list   Should Have
  activity       medicine                                     
                 actions                                      
  --------------------------------------------------------------------------

## 5. Add / Edit Medicine Form

  -----------------------------------------------------------------------
  Field             Input type        Required          Validation /
                                                        Notes
  ----------------- ----------------- ----------------- -----------------
  Medicine name     Text              Yes               1--150 characters

  Medicine type     Select            Yes               Tablet, capsule,
                                                        syrup, injection,
                                                        drops, other

  Dosage            Text              Yes               Example: 1 tablet
                                                        or 5 ml;
                                                        user-entered

  Frequency         Select            Yes               Once daily, twice
                                                        daily, three
                                                        times daily,
                                                        custom

  Reminder times    Time picker,      Yes               One or more times
                    repeatable                          based on schedule

  Reminder days     Weekday selector  Conditional       Required for
                                                        selected-days
                                                        schedules

  Start date        Date picker       Yes               Must be a valid
                                                        date

  End date          Date picker       No                Must be on or
                                                        after start date

  Instructions      Select / text     No                Example: before
                                                        food, after food,
                                                        with food;
                                                        informational
                                                        only

  Notes             Textarea          No                Optional personal
                                                        notes

  Status            Toggle            Yes               Active or paused
  -----------------------------------------------------------------------

### Medicine Form Actions

  -----------------------------------------------------------------------
  Action                              Expected behaviour
  ----------------------------------- -----------------------------------
  Save medicine                       Validate and save medicine and
                                      schedule

  Cancel                              Return without saving

  Edit                                Load existing medicine details

  Pause                               Stop generating future reminders
                                      while retaining history

  Resume                              Continue the schedule

  Delete                              Ask for confirmation; preserve
                                      historical records according to
                                      retention rules
  -----------------------------------------------------------------------

**Safety note:** The app records user-entered medicine instructions. It
must not recommend medicines, dosages, or changes to a treatment plan.
Users should follow their clinician's or pharmacist's instructions.

## 6. Frequency and Reminder Rules

  Frequency option    Behaviour
  ------------------- ------------------------------------------
  Once daily          One reminder time per day
  Twice daily         Two reminder times per day
  Three times daily   Three reminder times per day
  Custom schedule     User chooses one or more times
  Selected days       User chooses weekdays and reminder times

  -----------------------------------------------------------------------
  Reminder feature        Behaviour               Priority
  ----------------------- ----------------------- -----------------------
  Upcoming reminder       Show the next due dose  Must Have

  Browser notification    Notify when permission  Must Have
                          is granted and browser  
                          support allows          

  Mark as Taken           Save dose status and    Must Have
                          action time             

  Mark as Skipped         Save skipped status     Must Have

  Mark as Missed          Record a dose that      Must Have
                          passes the configured   
                          grace period without    
                          action                  

  Snooze                  Temporarily postpone an Should Have
                          alert; do not change    
                          the prescribed schedule 

  Multiple reminders      Support multiple times  Must Have
                          per day                 

  Reminder permission     Explain why             Must Have
  prompt                  notification permission 
                          is needed               
  -----------------------------------------------------------------------

**Notification limitation:** A normal website timer cannot reliably
trigger alerts when the browser is closed or the device is asleep.
Reliable background reminders require a server-backed push notification
system, a service worker, push subscription handling and platform
support. Do not promise guaranteed delivery.

## 7. Schedule Page

  -----------------------------------------------------------------------
  Feature                 Description             Priority
  ----------------------- ----------------------- -----------------------
  Daily view              Show all doses          Must Have
                          scheduled for the       
                          selected day            

  Weekly view             Show a seven-day        Should Have
                          schedule                

  Timeline                Display doses in        Must Have
                          chronological order     

  Medicine filter         Filter schedule by      Should Have
                          medicine                

  Status indicator        Show upcoming, taken,   Must Have
                          missed or skipped       

  Dose action             Mark a due dose as      Must Have
                          taken or skipped        

  Date navigation         Move to previous or     Must Have
                          next day/week           
  -----------------------------------------------------------------------

## 8. Medicine History Page

  -----------------------------------------------------------------------
  Feature                 Description             Priority
  ----------------------- ----------------------- -----------------------
  Taken history           Show doses marked as    Must Have
                          taken and action time   

  Missed history          Show doses recorded as  Must Have
                          missed                  

  Skipped history         Show doses marked as    Must Have
                          skipped                 

  Date filter             Filter by date range    Must Have

  Medicine filter         Filter by a selected    Should Have
                          medicine                

  Monthly summary         Summarise dose records  Should Have
                          for a month             

  Export report           Download history as PDF Phase 2
                          or CSV                  
  -----------------------------------------------------------------------

## 9. Profile and Settings

  -----------------------------------------------------------------------
  Setting                 Options / Behaviour     Priority
  ----------------------- ----------------------- -----------------------
  Name                    Update display name     Should Have

  Email                   Display account email;  Should Have
                          verify changes          

  Change password         Secure password update  Must Have

  Notifications           Enable / disable        Must Have
                          notification            
                          preferences             

  Theme                   Light / dark            Phase 2

  Time format             12-hour / 24-hour       Should Have

  Time zone               Use device time zone or Must Have
                          explicit account        
                          setting                 

  Logout                  End the current session Must Have
  -----------------------------------------------------------------------

## 10. Responsive Design Specification

  ------------------------------------------------------------------------
  Device                 Width guideline Layout           Navigation
  ---------------- --------------------- ---------------- ----------------
  Small mobile               320--374 px Single column;   Bottom
                                         compact spacing  navigation

  Standard mobile            375--767 px Single-column    Bottom
                                         cards and forms  navigation

  Tablet                    768--1023 px Two-column       Collapsible
                                         layout where     sidebar
                                         suitable         

  Desktop              1024 px and above Sidebar + main   Fixed /
                                         dashboard        collapsible
                                                          sidebar
  ------------------------------------------------------------------------

### Responsive UI Requirements

  -----------------------------------------------------------------------
  Requirement                         Expected result
  ----------------------------------- -----------------------------------
  No horizontal overflow              All pages fit the viewport width

  Touch targets                       Buttons and controls are
                                      comfortably tappable; aim for at
                                      least 44 × 44 px

  Forms                               Inputs become full width on mobile

  Tables                              Convert to cards or provide a
                                      controlled scroll area on small
                                      screens

  Charts                              Resize to container width without
                                      clipping

  Dialogs                             Use near-full-width sheets or
                                      dialogs on mobile

  Navigation                          Bottom navigation on mobile;
                                      sidebar on larger screens

  Typography                          Readable sizes and line lengths on
                                      every device

  Images and icons                    Scale without breaking layout

  Actions                             Primary actions remain easy to find
                                      on small screens
  -----------------------------------------------------------------------

## 11. Suggested Visual Design System

  Design item          Specification
  -------------------- -------------------------------------------
  Overall style        Clean, modern healthcare SaaS
  Primary colour       `#2563EB`
  Main text            `#0F172A`
  Page background      `#F8FAFC`
  Success colour       `#16A34A`
  Warning colour       `#F59E0B`
  Card style           White surface, subtle border, soft shadow
  Border radius        12--16 px
  Font                 Inter
  Icons                Lucide React
  Desktop navigation   Left sidebar
  Mobile navigation    Bottom navigation
  Theme                Light first; dark mode in Phase 2

## 12. MySQL Database Specification

**Database name:** `meditrack_db`

### Table 1 --- `users`

  -------------------------------------------------------------------------
  Column            MySQL type        Key / Rule          Description
  ----------------- ----------------- ------------------- -----------------
  id                BIGINT            PK, AUTO_INCREMENT  User ID

  name              VARCHAR(100)      NOT NULL            User name

  email             VARCHAR(150)      UNIQUE, NOT NULL    Login email

  password_hash     VARCHAR(255)      NOT NULL            Hashed password

  created_at        TIMESTAMP         DEFAULT             Account creation
                                      CURRENT_TIMESTAMP   time

  updated_at        TIMESTAMP         ON UPDATE           Last update
                                      CURRENT_TIMESTAMP   
  -------------------------------------------------------------------------

### Table 2 --- `medicines`

  Column          MySQL type     Key / Rule                    Description
  --------------- -------------- ----------------------------- ---------------------------
  id              BIGINT         PK, AUTO_INCREMENT            Medicine ID
  user_id         BIGINT         FK → users.id                 Owner
  medicine_name   VARCHAR(150)   NOT NULL                      Medicine name
  medicine_type   VARCHAR(50)    NOT NULL                      Tablet, capsule, etc.
  dosage          VARCHAR(100)   NOT NULL                      User-entered dosage text
  frequency       VARCHAR(50)    NOT NULL                      Schedule type
  instructions    TEXT           NULL                          User-entered instructions
  notes           TEXT           NULL                          Optional notes
  start_date      DATE           NOT NULL                      Schedule start
  end_date        DATE           NULL                          Optional schedule end
  is_active       BOOLEAN        DEFAULT TRUE                  Active / paused
  created_at      TIMESTAMP      DEFAULT CURRENT_TIMESTAMP     Created time
  updated_at      TIMESTAMP      ON UPDATE CURRENT_TIMESTAMP   Updated time

### Table 3 --- `reminders`

  Column          MySQL type   Key / Rule                  Description
  --------------- ------------ --------------------------- ------------------
  id              BIGINT       PK, AUTO_INCREMENT          Reminder ID
  medicine_id     BIGINT       FK → medicines.id           Related medicine
  reminder_time   TIME         NOT NULL                    Time of day
  is_active       BOOLEAN      DEFAULT TRUE                Reminder enabled
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP   Created time

### Table 4 --- `reminder_days`

  -----------------------------------------------------------------------
  Column            MySQL type        Key / Rule        Description
  ----------------- ----------------- ----------------- -----------------
  id                BIGINT            PK,               Row ID
                                      AUTO_INCREMENT    

  reminder_id       BIGINT            FK → reminders.id Related reminder

  day_of_week       TINYINT           NOT NULL          1--7, documented
                                                        weekday
                                                        convention
  -----------------------------------------------------------------------

### Table 5 --- `medicine_logs`

  -------------------------------------------------------------------------
  Column            MySQL type        Key / Rule          Description
  ----------------- ----------------- ------------------- -----------------
  id                BIGINT            PK, AUTO_INCREMENT  Log ID

  user_id           BIGINT            FK → users.id       User

  medicine_id       BIGINT            FK → medicines.id   Medicine

  scheduled_at      DATETIME          NOT NULL            Intended dose
                                                          time

  action_time       DATETIME          NULL                Time user acted

  status            ENUM              NOT NULL            TAKEN, MISSED,
                                                          SKIPPED

  notes             TEXT              NULL                Optional log note

  created_at        TIMESTAMP         DEFAULT             Record creation
                                      CURRENT_TIMESTAMP   time
  -------------------------------------------------------------------------

### Table 6 --- `user_settings`

  ------------------------------------------------------------------------------
  Column                 MySQL type        Key / Rule          Description
  ---------------------- ----------------- ------------------- -----------------
  id                     BIGINT            PK, AUTO_INCREMENT  Settings ID

  user_id                BIGINT            FK → users.id,      One settings row
                                           UNIQUE              per user

  notification_enabled   BOOLEAN           DEFAULT TRUE        Notification
                                                               preference

  theme                  VARCHAR(20)       DEFAULT 'light'     light / dark

  time_format            VARCHAR(10)       DEFAULT '12h'       12h / 24h

  timezone               VARCHAR(64)       NOT NULL            IANA time zone

  updated_at             TIMESTAMP         ON UPDATE           Last update
                                           CURRENT_TIMESTAMP   
  ------------------------------------------------------------------------------

### Database Relationship Summary

  Parent table   Child table     Relationship
  -------------- --------------- --------------
  users          medicines       One-to-many
  medicines      reminders       One-to-many
  reminders      reminder_days   One-to-many
  users          medicine_logs   One-to-many
  medicines      medicine_logs   One-to-many
  users          user_settings   One-to-one

**Database implementation notes:** - Use foreign keys and indexes for
user IDs, medicine IDs and scheduled times. - Store password hashes,
never plain-text passwords. - Store timestamps consistently and convert
using the user's time zone for display and scheduling. - Prevent
duplicate dose logs for the same medicine and scheduled occurrence. -
Preserve history when a medicine is paused or deleted; consider soft
deletion. - Generate dose occurrences from the medicine schedule so that
history represents actual scheduled doses.

## 13. Backend API Specification

  Method   Endpoint                      Purpose                         Authentication
  -------- ----------------------------- ------------------------------- ----------------
  POST     `/api/auth/register`          Register user                   No
  POST     `/api/auth/login`             Login user                      No
  GET      `/api/auth/me`                Get current user                Yes
  GET      `/api/medicines`              List user's medicines           Yes
  POST     `/api/medicines`              Add medicine and schedule       Yes
  GET      `/api/medicines/:id`          Get medicine details            Yes
  PUT      `/api/medicines/:id`          Update medicine                 Yes
  PATCH    `/api/medicines/:id/status`   Pause / resume medicine         Yes
  DELETE   `/api/medicines/:id`          Soft-delete medicine            Yes
  GET      `/api/schedule`               Get schedule for a date range   Yes
  POST     `/api/logs`                   Record taken / skipped action   Yes
  GET      `/api/history`                Get filtered medicine history   Yes
  GET      `/api/dashboard`              Get dashboard summary           Yes
  GET      `/api/settings`               Get user settings               Yes
  PUT      `/api/settings`               Update user settings            Yes

## 14. Main Application Workflow

1.  User opens the website.
2.  User registers or logs in.
3.  Dashboard displays today's medicine schedule.
4.  User adds a medicine, dosage information and reminder schedule.
5.  Backend validates and stores the data in MySQL.
6.  Schedule service creates the relevant dose occurrences.
7.  Reminder system attempts to notify the user through supported
    browser or push mechanisms.
8.  User marks a dose as Taken or Skipped.
9.  Unactioned doses are recorded as Missed according to the configured
    rule.
10. Dashboard and medicine history update from saved records.

## 15. Folder Structure

``` text
MediTrack/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── Dashboard.jsx
│       │   ├── AddMedicine.jsx
│       │   ├── MedicineList.jsx
│       │   ├── Schedule.jsx
│       │   ├── History.jsx
│       │   ├── Profile.jsx
│       │   └── Settings.jsx
│       ├── context/
│       ├── hooks/
│       ├── services/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   ├── app.js
│   └── server.js
│
├── database/
│   └── schema.sql
├── docs/
│   └── MediTrack_Specification.md
├── .gitignore
└── README.md
```

## 16. Development Roadmap

  -----------------------------------------------------------------------
  Phase             Work              Deliverables      Priority
  ----------------- ----------------- ----------------- -----------------
  Phase 1           UI design and     All page layouts  Must Have
                    responsive        and navigation    
                    frontend                            

  Phase 2           Authentication    Register, login,  Must Have
                    and database      MySQL schema      

  Phase 3           Medicine          Add, edit, pause, Must Have
                    management        resume and delete 

  Phase 4           Schedule and      Daily schedule    Must Have
                    history           and dose logs     

  Phase 5           Reminder          Browser           Must Have
                    functionality     notification and  
                                      reminder service  

  Phase 6           Testing           Mobile, tablet,   Must Have
                                      desktop and API   
                                      testing           

  Phase 7           PWA and push      Installable       Phase 2
                    notifications     experience and    
                                      background push   

  Phase 8           Reports and       Monthly reports   Phase 2
                    export            and PDF / CSV     
                                      export            
  -----------------------------------------------------------------------

## 17. Acceptance Checklist

    No. Requirement                                      Done
  ----- ------------------------------------------------ -------
      1 User can register and log in                     \[ \]
      2 User can add a medicine                          \[ \]
      3 User can edit and pause a medicine               \[ \]
      4 User can set multiple reminder times             \[ \]
      5 User can select reminder days                    \[ \]
      6 Dashboard shows today's schedule                 \[ \]
      7 User can mark a dose as taken                    \[ \]
      8 User can mark a dose as skipped                  \[ \]
      9 Unactioned doses can be recorded as missed       \[ \]
     10 History filters work correctly                   \[ \]
     11 Notification permission is handled clearly       \[ \]
     12 Layout works at 320 px mobile width              \[ \]
     13 Tablet layout works without overflow             \[ \]
     14 Desktop layout works correctly                   \[ \]
     15 Protected APIs verify user ownership             \[ \]
     16 Passwords are securely hashed                    \[ \]
     17 Time-zone and daylight-saving cases are tested   \[ \]

## 18. Out of Scope for the First Version

-   Medicine recommendation or diagnosis
-   Automatic dosage suggestions
-   Online pharmacy or medicine ordering
-   Doctor consultation
-   Family / caregiver accounts
-   AI medical assistant

These can be considered separately after the core reminder and tracking
features are stable.

------------------------------------------------------------------------

## Final Development Instruction

Build MediTrack in stages. Complete and test the responsive UI first,
then connect the Node.js API and MySQL database. Implement reminders
with clear browser permission handling and do not claim that
notifications are guaranteed when the browser or device is unavailable.

**Primary success criteria:** Every core feature must be usable on
mobile, tablet and desktop, with no broken layout, clipped controls or
horizontal page scrolling.
