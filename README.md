# RF983 Radio

**Your World. Your Sound.**

Responsive public-facing website for RF983 Radio, built with plain HTML, CSS and JavaScript.

## Preview locally

Open `index.html` in a browser or serve this directory with any static web server.

## Configure the radio player

When the confirmed public stream URL is available, set `STREAM_URL` in `app.js`. The player intentionally remains disabled until a real stream address is configured. Do not publish private source credentials in this file.

## Current site sections

- Station identity and introduction
- Responsive navigation
- Radio player interface
- Station mission and multilingual music positioning
- Malayalam news positioning
- Community and station updates

This is the public-facing website foundation. It does not claim that the stream is currently live, and it is not yet connected to the Broadcast-Engine operator API.


## Visual design

The site uses a responsive dark-and-lime visual system with:
- Sticky, mobile-friendly navigation and clear keyboard focus states.
- A custom RF983 SVG favicon.
- Responsive hero artwork, station player panel and editorial content cards.
- Reduced-motion support and accessible player status announcements.

The radio player remains intentionally disabled until a confirmed public stream URL is configured in `app.js`. The visual player is not evidence of a live broadcast.
