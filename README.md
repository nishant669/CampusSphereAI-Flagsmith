<div align="center">
  <img src="docs/banner.svg" alt="CampusSphere AI Animated Banner" width="100%" />

  <br />

  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&pause=1000&color=6366F1&center=true&vCenter=true&width=760&lines=WeMakeDevs+%C3%97+Flagsmith+Toggle+Wars+Hackathon;Track+01+%E2%80%94+Test+Something+Real;Replacing+Product+Assumptions+with+Bayesian+A%2FB+Experiments" alt="Typing Animation" />
  </a>

  <p>
    <img src="https://img.shields.io/badge/Hackathon-Toggle%20Wars%202026-6366F1?style=for-the-badge&logo=flagsmith&logoColor=white" alt="Hackathon" />
    <img src="https://img.shields.io/badge/Track-01%20Test%20Something%20Real-10B981?style=for-the-badge" alt="Track 01" />
    <img src="https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-38BDF8?style=for-the-badge&logo=react&logoColor=white" alt="React" />
    <img src="https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-22C55E?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/Database-MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  </p>
</div>

---

## Project Overview

**CampusSphere AI** is a full-stack academic ERP and student success platform enhanced with **Flagsmith Feature Flags and Bayesian Experimentation**.

Educational portals typically deploy student-facing AI assistants based on guessworkâ€”burying assistants inside secondary tabs, displaying passive low-attendance warnings, and defaulting to generic one-size-fits-all response formats. Built for the **WeMakeDevs Ã— Flagsmith Toggle Wars Hackathon (Track 01 â€” Test Something Real)**, CampusSphere AI transforms three core product assumptions into live, multivariate experiments backed by Flagsmith's Bayesian stats engine.

---

## System Architecture & Experimentation Flow

```mermaid
flowchart LR
    A[Role-Based Portal<br/>Student â€¢ Faculty â€¢ Director/HOD] -->|Evaluate Multivariate Flags| B[Flagsmith Cloud SDK]
    A -->|Academic & AI Requests| C[Express.js REST API]
    C -->|Fetch Attendance, SGPA & Marks| D[(MongoDB)]
    C -->|Dynamic Prompt Variant| E[Multi-Provider AI Service]
    A & F[Traffic Simulator CLI] -->|Conversion Events| G[Flagsmith Data Warehouse]
    G -->|Bayesian Win Probability & Lift| H[Flagsmith Experimentation Engine]
