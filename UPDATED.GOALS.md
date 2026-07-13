# 3D Cabinet Configurator: Project Vision & Developer Brief

Hi there! Thanks for taking a look at the current Vercel build of our 3D Configurator. 

First, a quick note: **I am not a developer myself**. While I have a clear vision of what we need to achieve, I might not know the exact technical architecture required to get there. I am very open to your suggestions and rely on your expertise to find the best way to implement this!

As you've seen, the visual 3D engine and user interface are in a good place (built using Next.js, Three.js, React Three Fiber). However, it is currently a standalone prototype with hardcoded values. Our goal is to transform this into a dynamic, highly scalable e-commerce tool.

**Our ideal workflow mimics Tylko.com**: Users will start by browsing a library of preconfigured models. They will choose a base model, open the 3D configurator to adjust sizes/materials/layouts to their exact liking, view the final photorealistic render, and then add the custom piece directly to their cart. 

## The Grand Vision & Scalability
This cabinet configurator is just the **first of many planned configurators**. Therefore, it is critical that the architecture is **highly scalable**. We do not want to rewrite the core code for every new product; we want a unified system to control all future configurators. 

## [NEW] Reference Architecture: The Tylko Stack
For context, we are modeling our long-term trajectory on Tylko. According to their engineering requirements, here is the exact enterprise stack they currently use. While we are starting smaller, please keep this architectural endpoint in mind:
* **Configurator & Rendering:** Proprietary **TypeScript** geometry engine (The Brain), **WebGL** display layer (The Eyes), and **Unreal Engine** for on-demand high-fidelity rendering.
* **Frontend Environment:** **Nuxt** (Vue.js framework) with Server-Side Rendering (SSR).
* **Backend & APIs:** **Python**, utilizing **Django** as the core framework and **FastAPI** for high-performance needs.
* **Infrastructure:** Google Cloud Platform (**GCP**), actively migrating to Google Kubernetes Engine (**GKE**) for containerized scaling.
* **Data Platform:** **BigQuery** and **dbt** (data build tool).
* **Workflow:** **Linear** for project management, utilizing AI coding agents as "first-class assignees", and **Claude** as the primary frontier model.

## [UPDATED] 1. Headless Architecture & The Real "Source of Truth"
We are building this alongside WordPress *for now* purely to leverage WooCommerce for payments. However, our long-term plan is to migrate away from WordPress entirely. **WordPress will strictly act as a "dumb" payment terminal.** To prevent technical debt, the architecture must be strictly decoupled:
* **No WordPress Dependencies:** The configurator logic, pricing rules, physical constraints, and 3D assets MUST NOT be managed by a WordPress plugin, PHP templates, or the WP database.
* **The JSON Configuration (API-Driven):** The Next.js frontend must be built to consume a generic JSON configuration file on load. This JSON file will dictate all material availability, dimensional limits, and base prices. We will eventually feed this exact JSON structure directly from Odoo (our ERP), but for now, it can be a static file hosted on the server.
* **Clean Theme:** Because WordPress is just a temporary shell, we prefer a bare-bones, lightweight custom theme following the design guidelines we agreed.

**[NEW] Localization:** The site must include a language toggle. The initial deployment will be in LT and ENG, but the architecture must support the addition of other languages in the future.

## 2. Advanced Sizing & Section Logic
The current code has its own logic for sizing, but we need to refine this. Models are divided into sections by rows and columns. For example, in a 5x10 TV stand model, each section should have a unique identifier like `S1_1` (meaning Column 1, Row 1). We need to be able to define and control the exact sizes for *each* column and *each* row. 

## [UPDATED] 3. Dynamic Price Calculation
Currently, pricing is a dummy static string. We need a robust pricing engine where:
- Price is determined primarily by the **area of the material** + **length of edgebanding** + **furniture fittings**.
- We need the ability to add **price multipliers** for complexity. 
- The final price updates in real-time as the user interacts with the 3D viewer.
- **[NEW] Architectural Rule:** This entire pricing engine must run securely in the browser via your standalone JavaScript/TypeScript logic. WooCommerce will not calculate or validate this math.

## 4. State Management & Saving
- **Session Persistence**: If a user accidentally closes their tab, they should not lose their progress.
- **Undo/Redo**: The interface must support a robust Undo/Redo feature.
- **Save Functionality**: The "Save" button needs to actually save the configuration (either via an account login or a unique generated URL).

## [UPDATED] 5. Cart & Checkout Handoff (The Strict Boundary)
When a user clicks "Add to Cart", the configurator and WordPress must communicate via a strict API handoff:
1.  **The Payload:** The frontend pushes exactly two things to a custom WooCommerce REST API endpoint: the **final calculated price** and a **raw XML text string** containing the manufacturing specs.
2.  **The Cart:** WordPress acts as a blind passthrough. It creates a "Custom Furniture" line item, forces the cart to use the frontend's exact price, and hides the XML string as order metadata. I will provide XML template. 
3.  **The Webhook:** The exact moment payment clears, WordPress must fire a webhook containing the XML file and customer data to an external fulfillment URL (eventually our Odoo system). After this, WordPress's job is done.

## 6. [UPDATED] Performance, Visuals & Immersion
- **Efficiency is Key:** The configurator must run smoothly on low-to-mid-range laptops with integrated graphics.
- **Immersive Experience:** The site cannot rely on static images. We need an interactive, immersive feel throughout. We want interactive background animations or dynamic elements on other pages.
- **Hero Animation:** The homepage requires a top banner animation showcasing the process pipeline: *Configure -> We Build It -> Furniture at Home*.
- **Mobile Optimized:** The entire experience must be flawlessly optimized for mobile browsers.

## 7. User Onboarding & Interface
- **Walkthrough Tools:** Implement an onboarding tutorial, an FAQ section, and slide-in tooltips (see Tylko for examples) to guide new users.

## 8. [UPDATED] Material States & Logic
- **Color Set Selection:** The configurator must support multi-color configurations (different colors on predetermined panels). **We do not want users to pick any custom palette color for every panel.** We will use curated "color sets." Reference the [Treku Aura Collection](https://www.treku.com/en/blog/producto/aura-collection/) for this logic. This specific color data must be passed to the manufacturing XML.
- **Pre-rendered Asset Swapping:** A global state manager must synchronize color/material selections bi-directionally across the page, updating both the HTML image sources and the Three.js canvas textures simultaneously.

## [UPDATED] 9. The "Brain" vs "Eyes" & XML Manufacturing Export
When an order is placed, the system needs to automatically generate a specialized XML file containing the exact structural data, section sizes, hardware, and material selections of the custom cabinet. 

- **Strict Separation of Concerns:** The logic that calculates constraints, limits, and generates this XML (The Brain) must be a standalone TypeScript module. Do not tangle the XML generation or math inside the Three.js rendering loop (The Eyes). Three.js should only draw what the logic module tells it to.


## 10. Communication & Workflow SLA
**Feedback Turnaround:** Please note that I will do my best but will rarely be able to provide feedback within a standard two (2) business day window. If you are approaching a blocker and need my review or input, you must let me know well in advance so I can plan accordingly.

---

### [UPDATED] Questions for You:
1. **Full-Stack Capability:** Are you comfortable building this headless architecture, managing both the standalone Next.js/Three.js frontend and the strict, blind-passthrough API bridge to WooCommerce?
2. **Design & UI Capabilities:** We require a developer who can independently handle UI/UX design updates. Are you comfortable making design decisions without needing us to hire a separate designer?
3. **Data Initialization:** How will you structure the frontend application to consume a master `config.json` file on load so that we can control materials, prices, and limits externally without touching the Next.js or WordPress code?
4. **Code Quality:** How will you ensure the core business logic (pricing, XML generation, physical constraints) remains strictly modular and untangled from the Three.js visual rendering code?