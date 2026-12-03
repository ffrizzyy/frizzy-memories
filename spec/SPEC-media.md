# Spec: media, V1

Inherits commands, code style and global boundaries from SPEC-foundation.

## Objective

Let the owner add photos, voice notes and YouTube videos without exceeding the free limits. Success: a phone photo of 6 MB becomes a stored image under 600 KB plus a thumbnail, uploads never pass through a Vercel function body, and storage use is visible in admin.

## Photos

- Resize and re-encode in the browser with canvas before upload. Longest edge 2000 px, JPEG or WebP quality 0.82, EXIF orientation applied, EXIF location and camera data removed by re-encoding.
- Also create a 480 px thumbnail.
- Originals are discarded. The owner keeps their own copies. Admin shows a one-time reminder.
- Accepted input: JPEG, PNG, WebP, HEIC only if the browser can decode it. Otherwise show a clear error.
- Hard limits: 15 MB input, 1.5 MB stored per image.

## Voice notes

- Upload: mp3, m4a, ogg, webm, wav. Cap 8 MB and 10 minutes.
- Record in browser with MediaRecorder. Safari records mp4/aac and Chrome records webm/opus, so store whichever the browser produces and set the content type from the recorded blob. Playback uses the audio element, which handles both on current browsers. Microphone permission is requested only on the admin page.
- Show a waveform-free simple player with play, pause, seek, and elapsed time.

## Video

- The owner pastes a YouTube link. The app extracts the 11 character id with a strict parser that accepts youtube.com/watch, youtu.be and youtube.com/shorts forms and rejects everything else.
- Embed with https://www.youtube-nocookie.com/embed/<id>, loading="lazy", a click-to-load poster so no YouTube script loads until the visitor presses play.
- Unlisted videos can be watched by anyone with the link. This must be said in admin next to the field.

## Storage

Storage adapter interface: putSignedUrl(key, contentType, maxBytes), publicUrl(key), delete(key), usage(). The Neon Object Storage implementation uses presigned PUT URLs so the browser uploads directly. This avoids the 4.5 MB request body limit of Vercel Hobby functions (verify current figure). Keys: images/<memoryId>/<uuid>.jpg, thumbs/<memoryId>/<uuid>.jpg, audio/<memoryId>/<uuid>.<ext>. Cache-Control public, max-age=31536000, immutable, safe because keys are never reused.

Guards: admin shows used bytes of 5 GB, refuses new uploads above 4.5 GB, and deletes storage objects when a media row or memory is deleted. A weekly check lists storage keys with no media row and offers to remove them.

## Project structure

```
lib/storage/{adapter.ts,neon.ts}
lib/media/{resize-image.ts,youtube.ts,recorder.ts,limits.ts}
app/api/admin/upload-url/route.ts    owner only, returns presigned URL
components/memory/{AudioPlayer,VideoEmbed}.tsx
```

## Testing strategy

Vitest: YouTube id parser (valid and hostile inputs), limits, key builder. Playwright: upload a fixture photo in admin and see it appear; record-button test with a fake media stream. Manual: record on iPhone Safari and Android Chrome.

## Boundaries

- Always: validate content type and size on the server before signing a URL. Make signed URLs expire in 5 minutes. Strip metadata.
- Ask first: raising a size limit, adding a file type, changing storage provider.
- Never: sign URLs for a non-owner, accept an arbitrary URL as media, embed any host except youtube-nocookie.com, auto-play audio or video.

## Open questions

Presigned PUT and CORS support on Neon Object Storage (beta), and egress behavior at the limit. Both must be tested in task M1 before the rest is built. If they fail the fallback is a Vercel function upload for files under 4 MB.

## Tasks

- [ ] M1 Spike: presigned PUT from a browser to a Neon bucket with CORS. Acceptance: file uploads and reads back. Verify: manual and a Playwright test.
- [ ] M2 Storage adapter and usage reporting. Verify: Vitest with a fake adapter.
- [ ] M3 Image resize and thumbnail. Verify: Vitest in jsdom plus manual 6 MB phone photo.
- [ ] M4 YouTube parser and embed. Verify: Vitest with hostile inputs.
- [ ] M5 Audio upload and recorder. Verify: manual on two browsers.
- [ ] M6 Cleanup of orphaned objects. Verify: integration test.
