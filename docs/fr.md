# BenQ / Optoma (série/IP)

Pilotez vos vidéoprojecteurs BenQ et Optoma en réseau local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **BenQ / Optoma (série/IP)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Activez le contrôle réseau du vidéoprojecteur (ou branchez un pont série-Ethernet sur son port RS-232), puis ouvrez l'onglet **Configuration** :

- **Marque** : Optoma ou BenQ.
- **Adresse** : adresse IP ou nom d'hôte du vidéoprojecteur (ou de son pont).
- **Port TCP** : 23 pour Optoma, souvent 8000 pour un pont série BenQ.
- **ID du projecteur Optoma** : l'ID réglé dans le menu du projecteur (0 par défaut).
- **Intervalle de rafraîchissement** : fréquence de lecture (60 s minimum).

Cliquez sur **Tester la connexion** pour vérifier. Tout reste sur votre réseau local : pas de cloud, pas de compte.

## Utilisation

Ajoutez l'appareil **vidéoprojecteur** depuis l'onglet de découverte. Il a quatre fonctionnalités : **Alimentation** et **Coupure de l'image** (commandables), **Entrée** et **Heures de lampe** (lecture seule). En veille, la plupart des modèles ne répondent qu'à la question d'alimentation : les autres valeurs gardent leur dernier état.

## Scènes et tableaux de bord

- **Déclencheurs** : _Vidéoprojecteur allumé ou éteint_, _Entrée changée_ et _Vidéoprojecteur injoignable_. Ils partent de ce que l'interrogation observe (par exemple un changement fait à la télécommande), jamais d'une commande envoyée par Gladys : une scène ne peut donc pas boucler.
- **Actions** : _Allumer ou éteindre le vidéoprojecteur_, _Choisir l'entrée du vidéoprojecteur_ (HDMI 1, HDMI 2, VGA) et _Rafraîchir l'état du vidéoprojecteur_.
- **Widget** : _Vidéoprojecteur_ montre l'état, l'entrée et les heures de lampe, avec des boutons pour allumer/éteindre et passer sur HDMI 1 ou 2.

Les codes d'entrée peuvent varier selon les modèles : si une entrée ne bascule pas, consultez le manuel du protocole de votre modèle.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-benq-optoma-serie-ip/issues).
