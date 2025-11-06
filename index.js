// index.js
// where your node app starts

// init project
require('dotenv').config();
var express = require('express');
var app = express();
const dns = require('dns');
const { URL } = require('url');

// enable CORS (https://en.wikipedia.org/wiki/Cross-origin_resource_sharing)
// so that your API is remotely testable by FCC
var cors = require('cors');
app.use(cors({ optionsSuccessStatus: 200 })); // some legacy browsers choke on 204

// Middleware to parse POST request data (needed for form submission)
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// http://expressjs.com/en/starter/static-files.html
app.use(express.static('public'));

// --------------------------------------------------------------------------
// IN-MEMORY STORAGE (Simulating a database)
// This will be reset every time the server restarts
// --------------------------------------------------------------------------
const urlStore = [];
let nextId = 1;

// http://expressjs.com/en/starter/basic-routing.html
app.get('/', function (req, res) {
  res.sendFile(__dirname + '/views/index.html');
});

// your first API endpoint... (kept for compatibility)
app.get('/api/hello', function (req, res) {
  res.json({ greeting: 'hello API' });
});

// --------------------------------------------------------------------------
// PROJECT ENDPOINT 1: Shorten URL
// --------------------------------------------------------------------------
app.post('/api/shorturl', function (req, res) {
  const originalUrl = req.body.url;

  // 1. Basic URL format validation (must start with http:// or https://)
  const urlRegex = /^(http|https):\/\/.+$/;
  if (!urlRegex.test(originalUrl)) {
    return res.json({ error: 'invalid url' });
  }

  let hostname;
  try {
    // 2. Extract hostname
    hostname = new URL(originalUrl).hostname;
  } catch (e) {
    // URL parsing failed for some reason
    return res.json({ error: 'invalid url' });
  }

  // 3. Perform DNS lookup to check if the hostname actually exists
  dns.lookup(hostname, (err) => {
    if (err) {
      // DNS lookup failed: The host name is invalid or does not exist
      return res.json({ error: 'invalid url' });
    }

    // 4. DNS check passed. Check if URL is already shortened.
    const existingEntry = urlStore.find(entry => entry.original_url === originalUrl);
    
    if (existingEntry) {
      // URL already exists, return the existing entry
      return res.json(existingEntry);
    }
    
    // 5. Create new entry
    const newEntry = {
      original_url: originalUrl,
      short_url: nextId
    };

    urlStore.push(newEntry);
    nextId++;

    // Return the new short URL object
    res.json(newEntry);
  });
});

// --------------------------------------------------------------------------
// PROJECT ENDPOINT 2: Redirect to Original URL
// --------------------------------------------------------------------------
app.get('/api/shorturl/:short_url', function (req, res) {
  const shortUrlId = parseInt(req.params.short_url, 10);

  // Check if the parameter is a valid number
  if (isNaN(shortUrlId)) {
    return res.json({ error: 'Wrong format' });
  }

  // Find the entry in the store
  const urlEntry = urlStore.find(entry => entry.short_url === shortUrlId);

  if (!urlEntry) {
    // No matching short URL found
    return res.json({ error: 'No short URL found for the given input' });
  }

  // Redirect the user to the original URL
  res.redirect(urlEntry.original_url);
});


// listen for requests :)
var listener = app.listen(process.env.PORT || 3000, function () {
  console.log('Your app is listening on port ' + listener.address().port);
});