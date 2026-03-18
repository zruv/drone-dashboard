# sub-zero v1.2 | Tactical Drone Dashboard

Welcome to the official guide for **sub-zero v1.2**, a high-performance, minimalist drone telemetry dashboard designed to look and feel like a multi-window Linux terminal environment.

## 1. Project Philosophy
Sub-zero was built to bridge the gap between complex MAVLink data and a clean, tactical user interface. It focuses on:
*   **Real-time Response:** Near-instant updates for flight modes and critical telemetry.
*   **Tactical Aesthetics:** A charcoal `#282828` background with a multi-color coding system for data categorization.
*   **Terminal Simulation:** Every module is encapsulated in a "Linux Terminal" window with custom title bars and console styling.

---

## 2. Feature Overview

### 📡 Core Telemetry (Top Row)
*   **Energy & Power (Amber):** Live battery percentage, total current consumption, and precise voltage monitoring.
*   **GPS Constellation (Emerald):** Tracking of satellite count, GPS Fix type (3D Fix, DGPS, etc.), and precision (HDOP).
*   **AHRS & IMU (Red):** Artificial horizon visualizer with real-time Roll and Pitch indicators.
*   **Vibration Analysis (Red):** Live graph-style bars monitoring X, Y, and Z vibration levels to detect sensor noise or mechanical issues.

### 🗺️ Tactical Navigation (Bottom Row)
*   **Integrated Map (Cyan):** A custom-themed OpenStreetMap that follows the drone's GPS coordinates in real-time. Includes overlays for Heading and GPS coordinates.
*   **Mission Control (Cyan):** Advanced calculations including:
    *   **Home Distance:** 3D distance from takeoff point.
    *   **WP Distance:** Distance to the next waypoint.
    *   **Wind Estimator:** Live wind speed estimation in m/s.

### 💻 System Logs
*   **Live Stream:** A console-style window showing a summary of incoming MAVLink packets, ground speed, and barometric altitude.

---

## 3. Technical Architecture

The system operates using a three-tier bridge:

1.  **Pixhawk (MAVLink):** The flight controller sends raw MAVLink data via USB or Telemetry Radio.
2.  **Backend (Python/FastAPI):** 
    *   Connects to MAVProxy via UDP (`127.0.0.1:14550`).
    *   Parses packets using `pymavlink`.
    *   Pushes data to the web via **WebSockets (Socket.io)** for zero-lag updates.
3.  **Frontend (React/Tailwind):**
    *   A modern Vite-based React application.
    *   Styled with **Tailwind CSS v4** for a high-performance CSS-in-JS experience.
    *   Uses **Framer Motion** for smooth visual transitions in the AHRS and vibration bars.

---

## 4. Operational Instructions

### Starting the System
1.  **MAVProxy:** Start your link and forward it to the local port:
    ```bash
    mavproxy.py --master=/dev/ttyACM0 --out=udp:127.0.0.1:14550
    ```
2.  **Backend:** Run the bridge script:
    ```bash
    cd sub-zero/backend
    python3 bridge.py
    ```
3.  **Frontend:** Launch the dashboard:
    ```bash
    cd sub-zero/frontend
    npm run dev
    ```

<!-- ### Terminal Color Coding
*   **Red:** Critical / Motion / Sensors
*   **Amber:** Power / Battery
*   **Emerald:** Health / Connection
*   **Cyan:** Navigation / Map -->

---

*sub-zero v1.2 - Stealth Protocol Active*
