
const router = require("express").Router();

const crypto = require("crypto");

const {
  getAuthUrl,
  getTokens
} = require("../config/google");

const gmailService = require("../services/gmail.service");

const pendingStates = new Map();

// Start Google login
router.get("/auth", (req, res) => {
  const state = crypto.randomBytes(32).toString("hex");

  pendingStates.set(state, Date.now());

  res.redirect(getAuthUrl(state));
});

// Handle Google OAuth callback
router.get("/auth/callback", async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(400).json({
        message: "Google authorization was denied"
      });
    }

    const createdAt = pendingStates.get(state);

    if (
      !createdAt ||
      Date.now() - createdAt > 10 * 60 * 1000
    ) {
      return res.status(403).json({
        message: "Invalid or expired OAuth state"
      });
    }

    pendingStates.delete(state);

    if (!code) {
      return res.status(400).json({
        message: "Authorization code missing"
      });
    }

    await getTokens(code);

    res.json({
      success: true,
      message: "Gmail connected successfully"
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Google authentication failed"
    });
  }
});

// Check Gmail connection
router.get("/status", (req, res) => {
  console.log(process.env.GOOGLE_REDIRECT_URI + " Checking Gmail connection status...");
  const fs = require("fs");
  const path = require("path");

  const tokenPath = path.join(
    process.cwd(),
    "token.json"
  );

  res.json({
    connected: fs.existsSync(tokenPath)
  });
});

// Search email IDs
router.get("/search", async (req, res) => {
  try {
    const query = req.query.q || "in:anywhere";

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100
    );

    const messages = await gmailService.searchEmails(
      query,
      limit
    );

    res.json({
      total: messages.length,
      messages
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: error.message
    });
  }
});

// Retrieve one email
router.get("/emails/:id", async (req, res) => {
  try {
    const email = await gmailService.getEmail(
      req.params.id
    );

    res.json(email);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: error.message
    });
  }
});

// Search and extract full email content
router.get("/scrape", async (req, res) => {
  try {
    const query = req.query.q || "in:anywhere";

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100
    );

    const result = await gmailService.scrapeEmails(
      query,
      limit
    );

    res.json(result);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;
