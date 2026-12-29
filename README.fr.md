# Homebridge HA Virtual Devices

> Regroupe les capteurs environnementaux issus de Home Assistant et de Matter dans des accessoires HomeKit natifs via Homebridge.

[![Build](https://github.com/fmontant/homebridge-ha-virtual-devices/actions/workflows/build.yml/badge.svg)](https://github.com/fmontant/homebridge-ha-virtual-devices/actions/workflows/build.yml)
[![npm version](https://img.shields.io/npm/v/homebridge-ha-virtual-devices.svg)](https://www.npmjs.com/package/homebridge-ha-virtual-devices)
[![certified-by-homebridge](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/homebridge/plugins/latest/assets/badges/homebridge-ha-virtual-devices.json&style=flat&logo=homebridge&logoColor=white&label=)](https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge)
[![Homebridge](https://img.shields.io/badge/Homebridge-2.x-orange)](https://homebridge.io/)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-Compatible-blue)](https://www.home-assistant.io/)
[![Node.js](https://img.shields.io/badge/Node.js-22+-green)](https://nodejs.org/)
[![Licence](https://img.shields.io/github/license/fmontant/homebridge-ha-virtual-devices)](LICENSE)

![Homebridge HA Virtual Devices](docs/images/banner.png)

---

## Pourquoi ce plugin ?

Apple Maison permet d'afficher les capteurs de température, mais leur présentation reste limitée et ils sont souvent difficiles à identifier au sein de l'application.

Ce plugin exploite les capteurs environnementaux provenant de Home Assistant, de Matter ou des deux sources simultanément. Il regroupe leurs informations compatibles dans des thermostats HomeKit en lecture seule, pour une présentation plus claire dans Apple Maison.

Chaque accessoire affiche :

- La température actuelle.
- L'humidité relative (lorsqu'elle est disponible).
- Le niveau de batterie (lorsqu'il est disponible).
- L'état de disponibilité du capteur.

Aucune commande de chauffage ou de climatisation n'est exposée.

Les accessoires sont strictement destinés à la consultation des informations environnementales.

---

## Fonctionnalités

### Découverte automatique

- Découverte des capteurs environnementaux compatibles depuis Home Assistant.
- Intégration directe de capteurs Matter compatibles, sans dépendance obligatoire à Home Assistant.
- Utilisation indépendante ou simultanée des deux sources.
- Création des accessoires HomeKit correspondants et synchronisation des appareils.

### Synchronisation en temps réel

- Communication avec Home Assistant via son API WebSocket.
- Réception des mises à jour des capteurs Matter intégrés.
- Actualisation des informations publiées dans HomeKit.
- Détection des capteurs Home Assistant indisponibles.
- Reconnexion automatique à Home Assistant après une perte de connexion.

### Catalogue persistant

Le plugin conserve un catalogue local des appareils découverts.

Pour chaque appareil, il mémorise notamment :

- les préférences utilisateur ;
- les favoris ;
- les appareils masqués ;
- les appareils archivés ;
- les dates de découverte et de dernière communication.

### Interface d'administration

L'interface Homebridge intégrée permet notamment de :

- parcourir le catalogue des appareils ;
- rechercher un appareil ;
- filtrer les appareils ;
- consulter les informations détaillées ;
- gérer les favoris ;
- masquer ou archiver des appareils ;
- modifier les préférences.

### Outils de développement

Le projet intègre un toolkit complet permettant d'automatiser les principales opérations de développement.

Les commandes disponibles incluent notamment :

| Commande | Description |
|----------|-------------|
| `npm run dev` | Déploie le plugin sur le NAS puis exécute un diagnostic complet |
| `npm run install-on-nas` | Compile et installe le plugin sur le NAS |
| `npm run doctor` | Vérifie l'environnement Homebridge et l'état du plugin |
| `npm run logs` | Consulte les journaux Homebridge avec ou sans filtre |
| `npm run prepare-release` | Prépare une nouvelle publication |
| `npm run release` | Publie le plugin sur npm |

La documentation complète est disponible dans :

```text
docs/developer-documentation/toolkit/
```

---

## Captures d'écran

### Apple Maison

Les thermostats virtuels apparaissent comme des accessoires HomeKit natifs dans l'application Maison.

![Apple Home](docs/images/apple-home.png)

Les informations disponibles dépendent des capacités du capteur :

- Température
- Humidité
- Niveau de batterie
- État de disponibilité

---

### Interface Homebridge

Le plugin intègre une interface d'administration directement dans Homebridge.

Elle permet notamment de :

- consulter le catalogue des appareils ;
- rechercher et filtrer les capteurs ;
- gérer les favoris ;
- masquer ou archiver des appareils ;
- modifier les préférences d'un appareil ;
- afficher des informations détaillées.

![Homebridge UI](docs/images/homebridge-ui.png)

---

## Installation

### Depuis Homebridge

Rechercher :

```text
homebridge-ha-virtual-devices
```

Puis installer le plugin depuis l'interface Homebridge.

---

### Depuis npm

```bash
sudo npm install -g homebridge-ha-virtual-devices
```

---

## Configuration

Depuis la version 2.0, Home Assistant et Matter peuvent être activés indépendamment ou simultanément. Au moins une source doit être activée.

### Home Assistant uniquement

Ce mode conserve le fonctionnement historique du plugin.

```json
{
  "platform": "HAVirtualDevices",
  "name": "HA Virtual Devices",
  "homeAssistantEnabled": true,
  "matterEnabled": false,
  "haUrl": "http://homeassistant.local:8123",
  "token": "YOUR_LONG_LIVED_ACCESS_TOKEN"
}
```

### Matter uniquement

Home Assistant n'est pas nécessaire dans ce mode.

```json
{
  "platform": "HAVirtualDevices",
  "name": "HA Virtual Devices",
  "homeAssistantEnabled": false,
  "matterEnabled": true
}
```

Après enregistrement, les capteurs Matter compatibles peuvent être ajoutés depuis l'interface du plugin.

Pour partager un capteur déjà installé dans Apple Maison :

1. Ouvrir les réglages du capteur dans Apple Maison.
2. Choisir l'option d'activation du mode jumelage.
3. Récupérer le nouveau code de partage Matter.
4. Activer Matter dans la configuration du plugin.
5. Saisir le code dans le panneau d'ajout d'un capteur Matter.
6. Valider l'ajout du capteur.

### Home Assistant et Matter simultanément

```json
{
  "platform": "HAVirtualDevices",
  "name": "HA Virtual Devices",
  "homeAssistantEnabled": true,
  "matterEnabled": true,
  "haUrl": "http://homeassistant.local:8123",
  "token": "YOUR_LONG_LIVED_ACCESS_TOKEN"
}
```

Les capteurs des deux sources coexistent dans le catalogue. Un même capteur physique n'est pas automatiquement fusionné lorsqu'il est découvert par les deux sources.

### Paramètres de configuration

| Paramètre | Obligatoire | Description |
|-----------|-------------|-------------|
| `name` | Oui | Nom de la plateforme dans Homebridge |
| `homeAssistantEnabled` | Non | Active Home Assistant, activé par défaut |
| `matterEnabled` | Non | Active Matter, désactivé par défaut |
| `haUrl` | Si Home Assistant est activé | Adresse de Home Assistant |
| `token` | Si Home Assistant est activé | Jeton d'accès longue durée |
| `ignoredDevices` | Non | Appareils Home Assistant à ignorer |
| `debug` | Non | Active les journaux détaillés |

---

## Appareils pris en charge

Le plugin exploite les capteurs environnementaux compatibles provenant de deux sources indépendantes :

- **Home Assistant** : découverte des capteurs intégrés dans Home Assistant.
- **Matter** : intégration directe des capteurs Matter compatibles après leur association au plugin.

Les informations suivantes peuvent être exploitées lorsqu'elles sont disponibles :

| Information | Prise en charge |
|-------------|-----------------|
| Température | Oui |
| Humidité relative | Oui |
| Niveau de batterie | Oui |

Les informations compatibles d'un appareil sont regroupées dans un accessoire HomeKit de type thermostat, en lecture seule.

Les données disponibles dépendent des capacités du capteur et des informations fournies par sa source.

Un capteur physique découvert par Home Assistant et Matter peut apparaître deux fois dans le catalogue. La version 2.0 ne fusionne pas automatiquement les appareils issus des deux sources.

---

## Architecture

```text
       Home Assistant                 Capteurs Matter
             |                              |
        API WebSocket                 Protocole Matter
             |                              |
             v                              v
   Fournisseur Home Assistant       Fournisseur Matter
             |                              |
             +--------------+---------------+
                            |
                            v
                    Catalogue commun
                            |
                            v
                 Gestion des accessoires
                            |
                            v
                 Thermostats HomeKit
                            |
                            v
                      Apple Maison
```

Les fournisseurs Home Assistant et Matter alimentent le même catalogue persistant.

Les mises à jour reçues depuis les sources actives sont transmises aux accessoires HomeKit correspondants.

Le plugin peut fonctionner avec Home Assistant uniquement, Matter uniquement, ou les deux sources simultanément.

---

## Documentation développeur

Documentation technique destinée aux développeurs et aux contributeurs.

Elle couvre notamment :

- Prise en main du projet
- Architecture du plugin
- Toolkit de développement
- Déploiement
- Publication des versions
- Dépannage
- Architecture Decision Records (ADR)
- Schémas techniques

Emplacement :

```text
docs/developer-documentation/
```

---

## Toolkit de développement

Le projet intègre un toolkit complet permettant d'automatiser le développement, le déploiement et le diagnostic du plugin.

| Commande | Description |
|----------|-------------|
| `npm run dev` | Déploie le plugin sur le NAS puis exécute un diagnostic complet |
| `npm run install-on-nas` | Compile et installe le plugin sur le NAS |
| `npm run doctor` | Vérifie l'environnement Homebridge et l'état du plugin |
| `npm run logs` | Consulte les journaux Homebridge avec ou sans filtre |
| `npm run prepare-release` | Prépare une nouvelle publication |
| `npm run release` | Publie le plugin sur npm |

La documentation complète est disponible dans :

```text
docs/developer-documentation/toolkit/
```

---

#### Évolutions du toolkit de développement

- Contrôles de diagnostic supplémentaires
- Amélioration des outils de dépannage
- Automatisation renforcée des tâches de développement
- Documentation développeur enrichie

---

## Feuille de route

Le projet continue d'évoluer avec un objectif clair : simplifier l'expérience Apple Maison tout en réduisant au maximum la configuration nécessaire.

### Court terme

#### Expérience utilisateur

- Opérations groupées sur le catalogue des appareils
- Nouveaux outils d'administration
- Amélioration de la gestion des appareils
- Outils de diagnostic enrichis

#### Évolutions du toolkit de développement

- Contrôles de diagnostic supplémentaires
- Amélioration des outils de dépannage
- Automatisation renforcée des tâches de développement
- Documentation développeur enrichie

---

### Moyen terme

#### Intégration Home Assistant

- Amélioration de la découverte des appareils
- Synchronisation plus robuste
- Nouvelles options de configuration

#### Capteurs environnementaux

Prise en charge de nouvelles entités Home Assistant, notamment :

- Qualité de l'air
- Dioxyde de carbone (CO₂)
- Composés organiques volatils (COV)
- Pression atmosphérique
- Luminosité

---

### Long terme

#### Évolution de l'intégration Matter et HomeKit

Depuis la version 2.0, le plugin prend en charge directement les capteurs Matter compatibles, indépendamment de Home Assistant.

Les évolutions futures pourront porter sur l'élargissement des appareils compatibles, la simplification de leur configuration et l'amélioration de leur intégration dans Apple Maison.

#### Pérennité du projet

- Amélioration continue de la documentation
- Développement des contributions de la communauté
- Maintenabilité à long terme
- Optimisation des performances

---

## Contribuer

Les contributions sont les bienvenues.

Vous pouvez contribuer en :

- signalant des anomalies ;
- proposant des améliorations ;
- enrichissant la documentation ;
- soumettant du code ;
- traduisant le projet.

Pour toute évolution importante, merci d'ouvrir une issue avant de commencer son développement.

---

## Support

Lors d'un signalement de problème, merci de préciser :

- la version de Homebridge ;
- la version de Node.js ;
- la version de Home Assistant, si cette source est utilisée ;
- le modèle du capteur et les informations d'association Matter, si cette source est utilisée ;
- la version du plugin ;
- les journaux (logs) pertinents ;
- les étapes permettant de reproduire le problème.

Des informations complètes facilitent l'identification et la résolution des problèmes.

---

## Licence

Licence MIT

Copyright (c) Fabrice Montant

---

## Remerciements

Un grand merci :

- à la communauté Homebridge ;
- à la communauté Home Assistant ;
- à la communauté Matter ;
- à l'équipe Homebridge pour la certification du plugin ;
- à toutes les personnes qui testent les nouvelles versions ;
- à toutes celles et ceux qui signalent des problèmes et proposent des améliorations.

Vos retours contribuent chaque jour à faire progresser ce projet.
