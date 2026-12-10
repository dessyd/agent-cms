# Devices & Locations - Guide d'utilisation

> **Statut** : ✅ Modèles déployés et fonctionnels  
> **Worker URL** : `https://agent-cms.dom-do.workers.dev`  
> **Dernière mise à jour** : 10 décembre 2024  
> **Auteur** : assistant IA

---

## 📋 Sommaire

1. [Introduction](#-introduction)
2. [Structure des modèles](#-structure-des-modèles)
3. [Relation entre les modèles](#-relation-entre-les-modèles)
4. [Création de données](#-création-de-données)
5. [Requêtes GraphQL](#-requêtes-graphql)
6. [Requêtes MCP](#-requêtes-mcp)
7. [Cas d'usage courants](#-cas-dusage-courants)
8. [Bonnes pratiques](#-bonnes-pratiques)
9. [Résolution de problèmes](#-résolution-de-problèmes)
10. [Référence technique](#-référence-technique)

---

## 📖 Introduction

Ce document décrit l'utilisation des modèles **Location** et **Device** dans ton instance **agent-cms**. Ces modèles permettent de gérer des appareils IoT/MQTT et leurs emplacements géographiques avec une relation bidirectionnelle.

### 🎯 Objectif

- **Location** : Stocker les informations géographiques (coordonnées, altitude, fuseau horaire)
- **Device** : Gérer les appareils connectés avec leurs configurations MQTT
- **Relation** : Un device est installé à une location (relation 1:N)

### 🔐 Accès

- **Endpoint GraphQL** : `https://agent-cms.dom-do.workers.dev/graphql`
- **Endpoint MCP** : `https://agent-cms.dom-do.workers.dev/mcp`
- **Clé d'accès** : `a948ead692510cd6ff287056003efcb1e6c6e0df520cad64a0e6a5e8c27593a3`

---

## 🏗️ Structure des modèles

---

### 📍 Modèle : Location

**Identifiant** : `8r41yj8d03`  
**API Key** : `location`  
**Description** : Représente un lieu physique où des devices peuvent être installés.

| Champ | API Key | Type | Requis | Description |
|-------|---------|------|--------|-------------|
| Nom | `name` | `string` | ✅ | Nom du lieu |
| Coordonnées géographiques | `coordinates` | `lat_lon` | ✅ | Latitude et longitude |
| Description | `description` | `text` | ❌ | Description détaillée |
| Altitude (mètres) | `altitude` | `float` | ❌ | Altitude en mètres |
| Fuseau horaire | `timezone` | `string` | ❌ | Fuseau horaire (ex: Europe/Paris) |

**Champ automatique** :
- `devices` (type: `links`) → Liste de tous les devices installés à cette location *(reverse reference automatique)*

---

### 💻 Modèle : Device

**Identifiant** : `h59xirj3e3`  
**API Key** : `device`  
**Description** : Représente un appareil connecté avec configuration MQTT.

| Champ | API Key | Type | Requis | Description |
|-------|---------|------|--------|-------------|
| ID Device | `device_id` | `string` | ✅ | ID unique (18 caractères hex majuscules) |
| Mot de passe MQTT | `mqtt_password` | `string` | ✅ | ⚠️ Stocké en clair |
| Broker MQTT | `mqtt_broker` | `string` | ❌ | NULL = broker par défaut |
| Port MQTT | `mqtt_port` | `integer` | ✅ | 1-65535 |
| Topic MQTT | `mqtt_topic` | `string` | ✅ | Topic MQTT de l'appareil |
| Fréquence de polling | `poll_frequency_sec` | `integer` | ✅ | Secondes entre les pollings (min: 1) |
| Multiplicateur de heartbeat | `heartbeat_multiplier` | `integer` | ✅ | Multiplicateur pour le heartbeat (min: 1) |
| **Location** | **`location`** | **`link`** | ✅ | **Lieu où le device est installé** |
| Type de device | `device_type` | `string` | ❌ | Type d'appareil (ex: sensor, gateway) |
| Nom | `name` | `string` | ❌ | Nom descriptif |
| Description | `description` | `text` | ❌ | Description détaillée |
| Tags | `tags` | `string` | ❌ | Tags séparés par des virgules |
| Offset de température | `temperature_offset` | `float` | ❌ | Offset en °C |
| Date de création | `created_at` | `date_time` | ✅ | Date de création |

---

## 🔗 Relation entre les modèles

### Type de relation : **1:N** (One-to-Many)

- **Un Device** → **Une Location** (via champ `location` de type `link`)
- **Une Location** → **Plusieurs Devices** (via reverse reference `devices` de type `links`)

### Schéma visuel

```mermaid
graph LR
    Location[Location] -->|contains| Device1[Device 1]
    Location -->|contains| Device2[Device 2]
    Location -->|contains| DeviceN[Device N]
```

### Implémentation technique

```typescript
// Dans le modèle Device
{
  apiKey: "location",
  fieldType: "link",
  validators: { required: true }
}

// Reverse reference automatique dans Location
{
  apiKey: "devices", 
  fieldType: "links",
  // Généré automatiquement par agent-cms
}
```

---

## ➕ Création de données

---

### 1. Créer une Location

**Via MCP :**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "create_record",
    "arguments": {
      "modelApiKey": "location",
      "data": {
        "name": "Bureau Paris",
        "coordinates": {
          "latitude": 48.8566,
          "longitude": 2.3522
        },
        "description": "Siège social à Paris",
        "altitude": 35.5,
        "timezone": "Europe/Paris"
      }
    }
  }
}
```

**Via REST API :**
```bash
curl -X POST https://agent-cms.dom-do.workers.dev/api/records \
  -H "Authorization: Bearer a948ead692510cd6ff287056003efcb1e6c6e0df520cad64a0e6a5e8c27593a3" \
  -H "Content-Type: application/json" \
  -d '{
    "modelApiKey": "location",
    "data": {
      "name": "Bureau Paris",
      "coordinates": {
        "latitude": 48.8566,
        "longitude": 2.3522
      },
      "description": "Siège social",
      "altitude": 35.5,
      "timezone": "Europe/Paris"
    }
  }'
```

**Réponse attendue :**
```json
{
  "id": "loc_abc123",
  "name": "Bureau Paris",
  "coordinates": { "latitude": 48.8566, "longitude": 2.3522 },
  "altitude": 35.5,
  "timezone": "Europe/Paris",
  "devices": []
}
```

---

### 2. Créer un Device

**Via MCP :**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "create_record",
    "arguments": {
      "modelApiKey": "device",
      "data": {
        "device_id": "A1B2C3D4E5F6A7B8C9",
        "mqtt_password": "secure_password_123",
        "mqtt_broker": "mqtt.example.com",
        "mqtt_port": 1883,
        "mqtt_topic": "devices/A1B2C3D4E5F6A7B8C9/data",
        "poll_frequency_sec": 60,
        "heartbeat_multiplier": 3,
        "location": "loc_abc123",  // ID de la location
        "device_type": "sensor",
        "name": "Capteur Température Bureau",
        "description": "Capteur de température dans le bureau",
        "tags": "temperature,office,paris",
        "temperature_offset": 0.5,
        "created_at": "2024-12-10T10:00:00Z"
      }
    }
  }
}
```

**Via REST API :**
```bash
curl -X POST https://agent-cms.dom-do.workers.dev/api/records \
  -H "Authorization: Bearer a948ead692510cd6ff287056003efcb1e6c6e0df520cad64a0e6a5e8c27593a3" \
  -H "Content-Type: application/json" \
  -d '{
    "modelApiKey": "device",
    "data": {
      "device_id": "A1B2C3D4E5F6A7B8C9",
      "mqtt_password": "secure_password_123",
      "mqtt_broker": "mqtt.example.com",
      "mqtt_port": 1883,
      "mqtt_topic": "devices/A1B2C3D4E5F6A7B8C9/data",
      "poll_frequency_sec": 60,
      "heartbeat_multiplier": 3,
      "location": "loc_abc123",
      "device_type": "sensor",
      "name": "Capteur Température",
      "created_at": "2024-12-10T10:00:00Z"
    }
  }'
```

---

## 🔍 Requêtes GraphQL

---

### 1. Lister toutes les Locations

```graphql
{
  allLocations {
    id
    name
    coordinates {
      latitude
      longitude
    }
    altitude
    timezone
    devices {
      id
      device_id
      name
    }
  }
}
```

---

### 2. Lister tous les Devices

```graphql
{
  allDevices {
    id
    device_id
    name
    device_type
    mqtt_topic
    location {
      id
      name
      coordinates {
        latitude
        longitude
      }
    }
  }
}
```

---

### 3. Trouver un Device spécifique

```graphql
{
  device(id: "dev_xyz789") {
    id
    device_id
    name
    device_type
    mqtt_broker
    mqtt_port
    mqtt_topic
    location {
      id
      name
      coordinates {
        latitude
        longitude
      }
      altitude
      timezone
    }
  }
}
```

---

### 4. Lister les Devices d'une Location

```graphql
{
  location(id: "loc_abc123") {
    id
    name
    coordinates {
      latitude
      longitude
    }
    devices {
      id
      device_id
      name
      device_type
      mqtt_topic
      poll_frequency_sec
    }
  }
}
```

---

### 5. Filtrer les Devices par type

```graphql
{
  allDevices(filter: { device_type: { eq: "sensor" } }) {
    id
    device_id
    name
    location {
      id
      name
    }
  }
}
```

---

### 6. Filtrer les Devices par location

```graphql
{
  allDevices(filter: { location: { id: { eq: "loc_abc123" } } }) {
    id
    device_id
    name
    mqtt_topic
  }
}
```

---

## 🤖 Requêtes MCP

---

### 1. Lister les Locations

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "query_records",
    "arguments": {
      "modelApiKey": "location"
    }
  }
}
```

---

### 2. Lister les Devices

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "query_records",
    "arguments": {
      "modelApiKey": "device"
    }
  }
}
```

---

### 3. Créer une Location

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "create_record",
    "arguments": {
      "modelApiKey": "location",
      "data": {
        "name": "Data Center Lyon",
        "coordinates": {
          "latitude": 45.7640,
          "longitude": 4.8357
        },
        "description": "Centre de données principal",
        "altitude": 175.3,
        "timezone": "Europe/Paris"
      }
    }
  }
}
```

---

### 4. Créer un Device

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "create_record",
    "arguments": {
      "modelApiKey": "device",
      "data": {
        "device_id": "B2C3D4E5F6A7B8C9D0",
        "mqtt_password": "another_secure_password",
        "mqtt_port": 1883,
        "mqtt_topic": "devices/B2C3D4E5F6A7B8C9D0/status",
        "poll_frequency_sec": 30,
        "heartbeat_multiplier": 2,
        "location": "loc_abc123",
        "name": "Gateway IoT",
        "device_type": "gateway",
        "created_at": "2024-12-10T11:00:00Z"
      }
    }
  }
}
```

---

### 5. Mettre à jour un Device

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "update_record",
    "arguments": {
      "modelApiKey": "device",
      "recordId": "dev_xyz789",
      "data": {
        "mqtt_topic": "devices/A1B2C3D4E5F6A7B8C9/new-topic",
        "poll_frequency_sec": 120
      }
    }
  }
}
```

---

### 6. Supprimer un Device

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "delete_record",
    "arguments": {
      "modelApiKey": "device",
      "recordIds": ["dev_xyz789"]
    }
  }
}
```

---

## 🎯 Cas d'usage courants

---

### 1. Déploiement de nouveaux devices

**Scénario** : Tu reçois 10 nouveaux capteurs à déployer dans différents bureaux.

**Étapes :**
1. Créer les locations si elles n'existent pas
2. Créer chaque device avec sa location associée
3. Vérifier la connexion MQTT

**Requête :**
```json
// Batch creation (jusqu'à 1000 devices)
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "bulk_create_records",
    "arguments": {
      "modelApiKey": "device",
      "records": [
        {
          "device_id": "C3D4E5F6A7B8C9D0E1",
          "mqtt_password": "pass1",
          "mqtt_port": 1883,
          "mqtt_topic": "sensors/C3D4E5F6A7B8C9D0E1",
          "poll_frequency_sec": 60,
          "heartbeat_multiplier": 3,
          "location": "loc_abc123",
          "created_at": "2024-12-10T12:00:00Z"
        },
        {
          "device_id": "D4E5F6A7B8C9D0E1F2",
          "mqtt_password": "pass2",
          "mqtt_port": 1883,
          "mqtt_topic": "sensors/D4E5F6A7B8C9D0E1F2",
          "poll_frequency_sec": 60,
          "heartbeat_multiplier": 3,
          "location": "loc_abc123",
          "created_at": "2024-12-10T12:00:00Z"
        }
      ]
    }
  }
}
```

---

### 2. Maintenance des devices

**Scénario** : Tu veux mettre à jour le broker MQTT pour tous les devices d'une location.

**Étapes :**
1. Récupérer tous les devices de la location
2. Mettre à jour chaque device

**Requête :**
```json
// 1. Lister les devices
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "query_records",
    "arguments": {
      "modelApiKey": "device"
    }
  }
}

// 2. Mettre à jour chaque device
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "update_record",
    "arguments": {
      "modelApiKey": "device",
      "recordId": "dev_xyz789",
      "data": {
        "mqtt_broker": "new-broker.example.com",
        "mqtt_port": 8883
      }
    }
  }
}
```

---

### 3. Audit des devices

**Scénario** : Générer un rapport de tous les devices par location.

**Requête GraphQL :**
```graphql
{
  allLocations {
    id
    name
    coordinates {
      latitude
      longitude
    }
    deviceCount: devices_aggregate {
      count
    }
    devices {
      id
      device_id
      device_type
      mqtt_topic
      status
    }
  }
}
```

---

### 4. Recherche par zone géographique

**Scénario** : Trouver tous les devices dans un rayon de 10km autour de Paris.

**Requête GraphQL :** (nécessite des filtres géospatiaux)
```graphql
{
  allDevices(
    filter: {
      location: {
        coordinates: {
          near: { lat: 48.8566, lon: 2.3522, radius: 10000 }
        }
      }
    }
  ) {
    id
    device_id
    name
    location {
      name
      coordinates {
        latitude
        longitude
      }
    }
  }
}
```

---

## ✅ Bonnes pratiques

---

### 1. Nommage

| Élément | Convention | Exemple |
|---------|------------|---------|
| Location name | Nom descriptif | "Bureau Paris", "Data Center Lyon" |
| Device name | Type + Location | "Capteur Température Bureau", "Gateway DC Lyon" |
| device_id | Majuscules, 18 hex | "A1B2C3D4E5F6A7B8C9" |
| mqtt_topic | Hierarchique | "devices/{device_id}/data" |

---

### 2. Sécurité

#### ⚠️ Mot de passe MQTT
- **Problème** : Stocké en clair dans la base de données
- **Solutions** :
  - ✅ **Recommandé** : Ne pas stocker dans agent-cms
  - ✅ Utiliser un service de secrets externe (HashiCorp Vault, AWS Secrets Manager)
  - ✅ Chiffrer avant stockage (AES-256)
  - ✅ Utiliser des tokens JWT à durée limitée

#### 🔐 Accès au CMS
- Utilise toujours la clé secrète pour les opérations d'écriture
- Ne partage jamais la clé dans le code source
- Utilise des tokens éditeurs pour les accès limités

---

### 3. Performance

- **Index** : Les champs `location` (link) sont automatiquement indexés
- **Batch** : Utilise `bulk_create_records` pour les créations massives
- **Pagination** : Utilise `first` et `skip` pour les grandes listes
- **Sélection** : Ne sélectionne que les champs nécessaires dans GraphQL

**Exemple optimisé :**
```graphql
{
  allDevices(first: 50) {
    id
    device_id
    name
    location {
      id
      name
    }
  }
}
```

---

### 4. Validation des données

| Champ | Validation | Exemple |
|-------|------------|---------|
| device_id | 18 hex majuscules | `^[A-F0-9]{18}$` |
| mqtt_port | 1-65535 | `{ min: 1, max: 65535 }` |
| poll_frequency_sec | > 0 | `{ min: 1 }` |
| coordinates | Lat: -90 to 90, Lon: -180 to 180 | Automatique |

---

## 🚨 Résolution de problèmes

---

### 1. Erreur de validation device_id

**Erreur :** `ValidationError: device_id must match pattern ^[A-F0-9]{18}$`

**Solutions :**
- Vérifie que l'ID est en **majuscules**
- Vérifie qu'il a **exactement 18 caractères**
- Vérifie qu'il ne contient que des **caractères hexadécimaux** (0-9, A-F)

**✅ Valide :** `A1B2C3D4E5F6A7B8C9`
**❌ Invalide :** `a1b2c3d4e5f6a7b8c9` (minuscules)
**❌ Invalide :** `A1B2C3D4E5F6A7B8` (17 caractères)
**❌ Invalide :** `A1B2C3D4E5F6A7B8C9X` (caractère non-hex)

---

### 2. Location introuvable

**Erreur :** `RecordNotFound: Location with id 'xxx' not found`

**Solutions :**
- Vérifie l'ID de la location avec `query_records`
- Utilise l'ID complet, pas le nom
- Vérifie que la location existe bien

---

### 3. Champs requis manquants

**Erreur :** `ValidationError: Required field 'location' is missing`

**Solutions :**
- Assure-toi que tous les champs requis sont fournis
- Pour Device : `device_id`, `mqtt_password`, `mqtt_port`, `mqtt_topic`, `poll_frequency_sec`, `heartbeat_multiplier`, `location`, `created_at`
- Pour Location : `name`, `coordinates`

---

### 4. Problème de connexion MQTT

**Problème :** Les devices ne se connectent pas

**Vérifications :**
- Vérifie le `mqtt_broker` et le `mqtt_port`
- Teste la connexion avec un client MQTT (mosquitto, MQTT Explorer)
- Vérifie que le broker accepte les connexions
- Vérifie que le `mqtt_topic` est correct

---

## 📚 Référence technique

---

### IDs des modèles

| Modèle | ID | API Key |
|--------|-----|---------|
| Location | `8r41yj8d03` | `location` |
| Device | `h59xirj3e3` | `device` |

---

### Endpoints

| Type | Endpoint | Authentification |
|------|----------|------------------|
| GraphQL | `https://agent-cms.dom-do.workers.dev/graphql` | ❌ Non requise (lecture) |
| REST API | `https://agent-cms.dom-do.workers.dev/api/*` | ✅ requise (écriture) |
| MCP Admin | `https://agent-cms.dom-do.workers.dev/mcp` | ✅ requise |
| MCP Editor | `https://agent-cms.dom-do.workers.dev/mcp/editor` | ✅ requise |

---

### Clé d'accès

```
a948ead692510cd6ff287056003efcb1e6c6e0df520cad64a0e6a5e8c27593a3
```

> **⚠️ IMPORTANT** : Cette clé donne un accès complet à ton CMS. Ne la partage jamais !

---

### Types de champs supportés

| Type | Description | Exemple |
|------|-------------|---------|
| `string` | Texte court | "Nom du device" |
| `text` | Texte long | "Description détaillée" |
| `integer` | Nombre entier | 1883, 60 |
| `float` | Nombre décimal | 35.5, 0.5 |
| `boolean` | Vrai/Faux | true, false |
| `date` | Date | "2024-12-10" |
| `date_time` | Date + Heure | "2024-12-10T10:00:00Z" |
| `lat_lon` | Coordonnées | `{ latitude: 48.8566, longitude: 2.3522 }` |
| `link` | Référence à un autre modèle | `"loc_abc123"` |
| `links` | Liste de références | `["dev_1", "dev_2"]` |
| `slug` | Identifiant URL | "mon-device" |
| `media` | Fichier média | Upload d'image |

---

### Validateurs disponibles

| Validateur | Type | Exemple |
|------------|------|---------|
| `required` | boolean | `true` |
| `length` | object | `{ min: 5, max: 100 }` |
| `number_range` | object | `{ min: 1, max: 65535 }` |
| `date_range` | object | `{ min: "now" }` |
| `enum` | array | `["sensor", "gateway", "controller"]` |
| `format` | object | `{ custom_pattern: "^[A-F0-9]{18}$" }` |

---

## 📞 Support

Pour toute question ou problème :
- Vérifie ce document
- Consulte le [README principal](../README.md)
- Vérifie les logs avec `wrangler tail`
- Ouvre une issue sur [GitHub](https://github.com/jokull/agent-cms/issues)

---

**Document généré automatiquement le 10 décembre 2024**  
**Dernière mise à jour** : Modèles Location et Device créés et testés
