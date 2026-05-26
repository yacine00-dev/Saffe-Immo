# 🛡️ SafeImmo - Détecteur d'Arnaques Immobilières

**SafeImmo** est un outil de type Micro-SaaS (MVP) conçu pour aider les chercheurs de logements à détecter instantanément les risques d'arnaques dans les annonces immobilières (locations et ventes).

L'application croise les données de prix de l'annonce avec les moyennes du marché local et analyse la sémantique du texte pour repérer les patterns frauduleux classiques.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![React](https://img.shields.io/badge/React-19-blue?logo=react)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4.0-38bdf8?logo=tailwind-css)
![Vite](https://img.shields.io/badge/Vite-🚀-purple?logo=vite)

---

## ✨ Fonctionnalités

- 📊 **Analyse Multi-Critères :** Calcul du score de risque global basé sur le prix au m² (40% de la note) et le contenu textuel (60% de la note).
- 🔍 **Moteur d'Analyse Hybride :**
  - **Mode Local :** Analyse sémantique instantanée basée sur un dictionnaire de patterns et d'expressions régulières (Regex) suspectes (Western Union, mandat cash, propriétaire à l'étranger, etc.).
  - **Mode IA (Optionnel) :** Analyse approfondie en connectant l'API OpenAI (`gpt-4o-mini`) pour détecter le ton, l'urgence et les histoires suspectes.
- 📉 **Indicateur d'Écart de Marché :** Calcule automatiquement la cohérence du prix au m² par rapport aux moyennes réelles des grandes villes (Paris, Bordeaux, Lyon, Marseille, etc.).
- ⏱️ **Historique Local :** Sauvegarde des anciens scans directement dans le navigateur via `localStorage`.
- 🎨 **Interface Moderne & Responsive :** Design épuré, mode sombre/clair natif via Tailwind CSS v4, jauge de risque dynamique et animations fluides.

---

## 🛠️ Stack Technique

- **Frontend :** React 19 (Hooks avancés : `useState`, `useEffect`, `useCallback`)
- **Styles :** Tailwind CSS v4 (Architecture moderne `@import "tailwindcss"`)
- **Compilation & Outillage :** Vite & PostCSS (`@tailwindcss/postcss`)
- **Gestion des Données :** Persistance locale via `Web Storage API` / `localStorage`

---

## 🚀 Installation et Lancement Local

### Prérequis
Assure-toi d'avoir installé [Node.js](https://nodejs.org/) (version 18+ recommandée).

### 1. Cloner le projet
```bash
git clone [https://github.com/ton-username/safeimmo.git](https://github.com/ton-username/safeimmo.git)
cd safeimmo