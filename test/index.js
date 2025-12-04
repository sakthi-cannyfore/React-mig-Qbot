import express from "express";
import axios from "axios";
import * as cheerio from "cheerio";
import bodyParser from "body-parser";

const app = express();
app.use(bodyParser.json());

// Simple in-memory "embedding" using TF-IDF-like splitting
let documents = [];

// 1. Feed URL
// app.post("/feed-url", async (req, res) => {
//   try {
//     const { url } = req.body;
//     if (!url) return res.status(400).json({ error: "URL required" });

//     const { data } = await axios.get(url);
//     const $ = cheerio.load(data);
//     const text = $("body").text().replace(/\s+/g, " ").trim();

//     if (!text || text.length < 50)
//       return res.status(400).json({ error: "Content too short" });

//     documents.push(text);
//     res.json({ message: "✅ URL content indexed!" });
//   } catch (err) {
//     console.error(err.message);
//     res.status(500).json({ error: "Failed to fetch URL" });
//   }
// });
app.post("/feed-url", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL required" });

    const { data } = await axios.get(url);
    const $ = cheerio.load(data);

    // Remove unwanted tags
    $("script, style, noscript").remove();

    // Extract meaningful paragraphs
    let paragraphs = [];
    $("p").each((i, el) => {
      const p = $(el).text().trim();
      if (p.length > 20) paragraphs.push(p);
    });

    if (!paragraphs.length)
      return res.status(400).json({ error: "No meaningful content found" });

    const cleanedText = paragraphs.join("\n\n");
    documents.push(cleanedText);

    res.json({
      message: "✅ URL content indexed successfully!",
      length: cleanedText.length,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch URL" });
  }
});

// 2. Ask question (simple search)
app.post("/ask", (req, res) => {
  try {
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: "Question required" });
    if (!documents.length)
      return res.status(400).json({ error: "No data indexed yet" });

    // Free naive search: find document containing keywords
    const keywords = question.toLowerCase().split(" ");
    let bestDoc = documents[0];
    let maxMatches = 0;

    documents.forEach((doc) => {
      const matches = keywords.filter((k) =>
        doc.toLowerCase().includes(k)
      ).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        bestDoc = doc;
      }
    });

    res.json({ answer: `Based on your data: ${bestDoc.slice(0, 500)}...` });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to answer question" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 Free AI server running on port ${PORT}`)
);
