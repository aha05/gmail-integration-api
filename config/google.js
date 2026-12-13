
const { google } = require("googleapis");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const TOKEN_PATH = path.join(process.cwd(), "token.json");

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly"
];

// Generate Google login URL
function getAuthUrl(state) {
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state
  });
}

// Exchange authorization code for tokens
async function getTokens(code) {
  const { tokens } = await oauth2Client.getToken(code);

  if (!tokens.refresh_token && !fs.existsSync(TOKEN_PATH)) {
    throw new Error(
      "No refresh token received. Reauthorize with consent."
    );
  }

  let existingTokens = {};

  if (fs.existsSync(TOKEN_PATH)) {
    existingTokens = JSON.parse(
      fs.readFileSync(TOKEN_PATH, "utf8")
    );
  }

  const updatedTokens = {
    ...existingTokens,
    ...tokens
  };

  fs.writeFileSync(
    TOKEN_PATH,
    JSON.stringify(updatedTokens, null, 2),
    { mode: 0o600 }
  );

  oauth2Client.setCredentials(updatedTokens);

  return updatedTokens;
}

// Load saved credentials
function loadTokens() {
  if (!fs.existsSync(TOKEN_PATH)) {
    throw new Error("Gmail is not connected. Login first.");
  }

  const tokens = JSON.parse(
    fs.readFileSync(TOKEN_PATH, "utf8")
  );

  oauth2Client.setCredentials(tokens);

  return oauth2Client;
}

module.exports = {
  oauth2Client,
  getAuthUrl,
  getTokens,
  loadTokens
};
