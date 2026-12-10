# INKLITH Lite 0.42.16 — Export reliability

Fixed-timestamp local MP4 (supported AVC WebCodecs), compatibility capture, frame-by-frame GIF, actual-file preview, explicit download/share, decoded output checks. No source or scene schema changes. Browser and device codec support varies. Qualification pending.

Requalification correction: initial browser test failed before GIF execution. Permit locally created blob media and local blob reads under the existing restrictive CSP. GIF and video tests now report independent results and require actual decoded animation. All failures continue to block release; conditional AVC support is reported separately. No format or scene migration.

Second requalification correction: explicit per-attempt render state and bounded terminal-state polling; GIF/video decoded-frame gates unchanged. AVC skips no longer reported as passes. No confirmation of device-level success yet.
