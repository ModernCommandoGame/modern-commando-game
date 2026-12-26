MODERN COMMANDO ONLINE - BATTLE ROYALE PROTOTYPE

WHAT IS INCLUDED
- HTML5 + Three.js 3D island scene and Modern Commando character
- Online multiplayer rooms using Node.js + Socket.IO
- Server-checked player shooting and hit detection
- 3 weapons: Rifle, SMG and Sniper (different damage, magazine size, fire rate and range)
- Ammo, reload, health, knock-out and automatic respawn
- 7 enemy bots per room with basic movement and attacks
- Safe Zone that gradually shrinks; players outside it lose health
- Medkits, kill counter and live player count
- Mobile joystick, camera touch area, Fire, Jump, Run, Reload and Heal
- Mobile settings: change sensitivity, button size and drag button positions; save layout locally

WINDOWS 11 SETUP
1. Install Node.js LTS from https://nodejs.org/
2. Extract this ZIP.
3. Open Command Prompt in the extracted modern_commando_online folder.
4. Run: npm install
5. Run: npm start
6. Open http://localhost:3000 in a browser.
7. Open a second browser window/device on the same network and join the same room name to test multiplayer.

MOBILE
- To test on a phone on the same Wi-Fi, open http://YOUR-COMPUTER-LAN-IP:3000 on the phone.
- Allow Node.js through the Windows firewall if asked.
- For friends over the internet, deploy the Node.js project to a public host/VPS that supports WebSocket/Socket.IO. Localhost is not public internet hosting.

CONTROLS
PC: WASD move, mouse look, left click shoot, R reload, 1/2/3 select weapon, H heal, Space jump, Shift sprint.
Mobile: left joystick move, right screen drag look, FIRE/JUMP/RUN/RELOAD/HEAL buttons.
Tap the gear button to adjust sensitivity and button size. Enable edit mode, drag controls, then Save.

IMPORTANT LIMITATIONS
This is a playable learning prototype, not a finished commercial Battle Royale game. Bots use simple AI. There is no matchmaking service, account system, anti-cheat, voice chat, advanced animations, weapon inventory/pickups, parachute, vehicles, ranked mode, or production-grade server scaling. The shrinking zone, player combat, health, ammo, reload, bots and respawn are implemented as starter gameplay systems. Internet multiplayer requires deploying the server to a public host.
