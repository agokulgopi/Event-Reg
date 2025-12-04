# Event Scanner App

A mobile-friendly web application for event staff to manage check-ins and registrations.

## Features
*   **Entry Gate Mode**: Scans QR to mark attendance. Shows "Already Scanned" if duplicate.
*   **Food Counter Mode**: Scans QR to mark food claim. Prevents double claiming.
*   **Spot Registration**: Registers walk-ins with Name, Phone, Payment (Cash/UPI), and Membership status.

## Setup
1.  **Deploy Backend**: Ensure the Google Apps Script is deployed as a Web App (Access: Anyone).
2.  **Run App**:
    *   Open `index.html` using a local server (e.g., VS Code Live Server).
    *   *Note: Camera access requires HTTPS or localhost.*
3.  **Connect**:
    *   Click the **Settings** icon.
    *   Paste the **Google Apps Script Web App URL**.
    *   Save.

## Usage Guide

### 1. Scanning (Entry & Food)
*   Toggle between **"Entry Gate"** and **"Food Counter"** using the buttons at the top.
*   **Green Result**: Success (Welcome / Enjoy Meal).
*   **Yellow Result**: Warning (Already Scanned).
*   **Red Result**: Error (Invalid ID / Food Taken).

### 2. Spot Registration
*   Switch to the **"Spot Reg"** tab.
*   Fill in participant details.
*   **Payment**: Record if they paid via Cash or UPI.
*   **Member**: If "Yes", enter their Membership ID.
*   Click **Register**.
*   **Important**: Write the generated ID (e.g., `EVT25-0123`) on their badge manually.
