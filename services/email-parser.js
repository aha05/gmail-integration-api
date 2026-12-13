
const cheerio = require("cheerio");

// Decode Gmail Base64URL content
function decodeBase64(data) {
  if (!data) return "";

  return Buffer.from(data, "base64url").toString("utf8");
}

// Recursively extract email body parts
function extractBodyParts(payload) {
  const result = {
    text: [],
    html: []
  };

  function traverse(part) {
    if (!part) return;

    const mimeType = part.mimeType;

    // Ignore attachments
    if (
      part.filename &&
      part.filename.length > 0
    ) {
      return;
    }

    if (part.body?.data) {
      const content = decodeBase64(part.body.data);

      if (mimeType === "text/plain") {
        result.text.push(content);
      }

      if (mimeType === "text/html") {
        result.html.push(content);
      }
    }

    if (part.parts) {
      part.parts.forEach(traverse);
    }
  }

  traverse(payload);

  return result;
}

// Extract email headers
function getHeader(headers, name) {
  const header = headers?.find(
    item => item.name.toLowerCase() === name.toLowerCase()
  );

  return header?.value || "";
}

// Parse Gmail message
function parseEmail(message) {
  const headers = message.payload.headers || [];

  const parts = extractBodyParts(message.payload);

  const html = parts.html.join("\n");

  const $ = cheerio.load(html);

  const links = [];

  $("a[href]").each((_, element) => {
    const url = $(element).attr("href");

    if (url) {
      links.push({
        text: $(element).text().trim(),
        url
      });
    }
  });

  // Prefer plain text when available
  const body = parts.text.length
    ? parts.text.join("\n")
    : $.text();

  return {
    id: message.id,
    threadId: message.threadId,

    from: getHeader(headers, "From"),
    to: getHeader(headers, "To"),
    cc: getHeader(headers, "Cc"),

    subject: getHeader(headers, "Subject"),
    date: getHeader(headers, "Date"),

    body: body.trim(),
    links,

    snippet: message.snippet
  };
}

module.exports = {
  parseEmail
};
