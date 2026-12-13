
const { google } = require("googleapis");

const {
  loadTokens
} = require("../config/google");

const {
  parseEmail
} = require("./email-parser");

// Initialize Gmail API
function getGmailClient() {
  const auth = loadTokens();

  return google.gmail({
    version: "v1",
    auth
  });
}

// Search emails
async function searchEmails(query, maxResults = 20) {
  const gmail = getGmailClient();

  const messages = [];

  let pageToken;

  do {
    const response = await gmail.users.messages.list({
      userId: "me",
      q: query || "in:anywhere",
      maxResults: Math.min(maxResults - messages.length, 100),
      pageToken
    });

    messages.push(...(response.data.messages || []));

    pageToken = response.data.nextPageToken;

  } while (
    pageToken &&
    messages.length < maxResults
  );

  return messages;
}

// Retrieve a single email
async function getEmail(messageId) {
  const gmail = getGmailClient();

  const response = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full"
  });

  return parseEmail(response.data);
}

// Search and extract emails
async function scrapeEmails(query, maxResults = 20) {
  const gmail = getGmailClient();

  const messages = await searchEmails(
    query,
    maxResults
  );

  const emails = [];

  for (const message of messages) {
    try {
      const response = await gmail.users.messages.get({
        userId: "me",
        id: message.id,
        format: "full"
      });

      emails.push(parseEmail(response.data));

    } catch (error) {
      console.error(
        `Failed to retrieve email ${message.id}:`,
        error.message
      );
    }
  }

  return {
    total: emails.length,
    emails
  };
}

module.exports = {
  getEmail,
  searchEmails,
  scrapeEmails
};
