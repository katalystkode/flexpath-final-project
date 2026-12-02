# Matrix I/O - Modular Synthesizer Patch Storage App

## Overview

Matrix I/O is a full-stack web application and a modular synthesizer patch storage system. It gives Eurorack modular synthesists a platform for saving and recalling their patches.

Hardware modular synthesizers do not have a "save preset" button - once you unplug your patch cables and turn the knobs to make a new sound, that patch is gone unless you write everything down or take photos. I built Matrix I/O to solve that problem with an interactive browser workspace backed by a Spring Boot REST API and MySQL database.

In terms of the project structure:
- **Items (`rack_modules`):** Individual hardware synth modules added to a user's **Active Rack**, along with their plotted faceplate calibration data (inputs, outputs, knobs/attenuators, and custom controls).
- **Groups (`saved_patches`):** Complete **Patches** made up of placed modules from the user's Active Rack, virtual case size (`48`, `60`, `84`, or `104 HP`), patch cable connections, knob positions, BPM, and patch notes.

## Features

- **Rack Manager:** Search the module database (with SQL `LIKE` search and module type filtering) to add modules to your Active Rack. Click on a module to map input jacks, output jacks, rotary knobs, attenuators directly onto the faceplate image, plotting their x, y coordinates. Create custom parameters so every detail of every module is documented in the patch. All functions have full Undo/Redo support.
- **Patch Studio:** Arrange `1U` and `3U` modules inside a virtual Eurorack case (`1 HP` snapping and row management), create patch connections in a drop down menu which automatically generate a virtual patch cable from point A to point B using the plotted x, y coordinates, dial in knob positions, and add BPM and patch notes.
- **Saved Patches & Patch Vault:** Save patches as either private or public. Browse, search, sort, and inspect your own patches in **Saved Patches**, view public patches from other users in **Patch Vault** (and save copies to your own library), or load a saved patch back into Patch Studio to edit it.
- **User Auth & Admin Console:** JWT login and registration with `USER` and `ADMIN` roles. Users can manage their own modules, patches, and account settings, while admins can open the **Admin Console** from the Settings menu to view, edit, and delete modules, patches, and users across the app.

## Tech Stack

- **Frontend:** React 18, Vite, React Router, Tailwind CSS, custom CSS, Bootstrap Icons
- **Backend:** Java 17, Spring Boot 3, Spring Security (`security-jwt`), Spring JDBC (`JdbcTemplate`)
- **Database:** MySQL (`users`, `roles`, `modules`, `rack_modules`, `saved_patches`)
- **Testing:** JUnit 5 & Spring Boot Test (backend), Vitest & React Testing Library (frontend)

## Running the Project Locally

### 1. Database Setup (MySQL)
1. Open MySQL Workbench (or the MySQL CLI) and run `database/create-database.sql`.
2. This creates the `flexpath_final` (and `flexpath_final_test`) database, sets up the tables and foreign keys, seeds the starter module catalog, and creates a default admin account.

### 2. Backend Setup (Spring Boot)
1. Open the `backend` folder in IntelliJ IDEA (or use Maven from the terminal).
2. Set the `DB_USERNAME` and `DB_PASSWORD` environment variables for your local MySQL setup (`DB_HOST`, `DB_PORT`, and `DB_NAME` automatically default to `localhost:3306/flexpath_final` locally when not set in `backend/src/main/resources/application.properties`):
   ```properties
   spring.datasource.url=jdbc:mysql://${DB_HOST:localhost}:${DB_PORT:3306}/${DB_NAME:flexpath_final}
   spring.datasource.username=${DB_USERNAME}
   spring.datasource.password=${DB_PASSWORD}
   ```
3. Run `SpringBootApplication` on port `8080` (or run `mvn spring-boot:run` inside `backend/`).

### 3. Frontend Setup (React + Vite)
1. Open a terminal in the `frontend` folder and install dependencies:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Open the local localhost link shown in the terminal (usually `http://localhost:5173`). Vite is configured to proxy `/api` and `/auth` requests to `http://localhost:8080`.

### Default Admin Login
The SQL script seeds an admin user for testing admin permissions and the Admin Console:
- **Username:** `admin`
- **Password:** `matrix`

You can also register a regular `USER` account right from the sign-up form on the home page to test standard user permissions vs. admin permissions.

## Running Tests

**Frontend tests & coverage (from `frontend/`):**
```bash
npm run test
npm run coverage
```

**Backend tests (from `backend/` or in IntelliJ):**
```bash
mvn test
```
