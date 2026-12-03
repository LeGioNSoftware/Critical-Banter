# Critical Banter multiplayer

Upload the extracted files to a GitHub repository. Keep render.yaml beside server.mjs at the repository root.

In the Render dashboard choose New → Blueprint, connect the repository, review the free web service and deploy it. Open the HTTPS address Render assigns. Create a lobby, copy its invite link and send the link and lobby password to your party.

The server runs the game and serves the art. Players use their browsers. The free service uses temporary local SQLite storage. A restart, redeploy or idle spin-down can clear lobbies and scores.

For local hosting, run npm start with Node 24 and open http://localhost:3000. GAME_DB optionally sets a SQLite file path. PORT defaults to 3000.
