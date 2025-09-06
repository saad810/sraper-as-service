import fs from "fs";
import puppeteer from "puppeteer";

async function getURLfromFile() {
  let url = "";
  if (fs.existsSync("url.txt")) {
    url = fs.readFileSync("url.txt", "utf-8");
    console.log("URL read from file:", url);
  }
  return url.trim();
}

function cleanText(text) {
  // clean \n, multiple spaces, and +
  return text.replace(/\n+/g, " ").replace(/\s+/g, " ").replace(/\+/g, " ").trim();
}

async function processPuppeter(url) {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "networkidle2" });

  const content = await page.evaluate(() => {
    const el = document.querySelectorAll("*");
    const elements = {};

    el.forEach(el => {
      const tagName = el.tagName.toLowerCase();

      // text / alt / src content
      let raw = el.innerText || el.alt || el.src || "";
      // inline cleaner (since cleanText is not available here)
      let text = raw.replace(/\n+/g, " ").replace(/\s+/g, " ").replace(/\+/g, " ").trim();

      if (!elements[tagName]) {
        elements[tagName] = { count: 0, data: [] };
      }

      elements[tagName].count += 1;
      if (text) elements[tagName].data.push(text);
    });

    // convert to array
    const data = Object.keys(elements).map(key => {
      const joined = elements[key].data.join(" | ");
      return {
        tag: key,
        count: elements[key].count,
        data: joined,
        dataLength: joined.length
      };
    });

    return data;
  });

  await browser.close();
  return content;
}

// Run
const urlsFromFile = await getURLfromFile();
const urls = new URL(urlsFromFile);
console.log("URLs:", urls.href);

await processPuppeter(urls.href)
  .then(data => {
    data.sort((a, b) => b.dataLength - a.dataLength);
    console.log("Sorted Element counts by data length:", data);
  })
  .catch(err => {
    console.error("Error processing Puppeteer:", err);
  });
