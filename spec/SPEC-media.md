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
lib/storage/{adapter.ts,neon.ts,fake.ts,keys.ts,orphans.ts}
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

Resolved 2026-12-04: presigned PUT from the browser works through the bucket's default CORS rule, and public reads work over HTTPS with the stored `Cache-Control`, so the function-upload fallback is not needed. The CORS rule is now restricted to `https://frizzy.my.id` and `http://localhost:3000` (GET/HEAD/PUT, `content-type` and `cache-control`); a foreign-origin preflight gets 403. Egress behavior at the 5 GB budget is still unmeasured; the 4.5 GB upload block stays in place.

## Tasks

- [x] M1 Spike: presigned PUT from a browser to a Neon bucket with CORS. Acceptance: file uploads and reads back. Verify: manual and a Playwright test. (Done 2026-12-04: real bucket `frizzy-media` (`public_read`, us-east-2); signed PUT uploads from Node and from Chromium through CORS, public read returns the body with `immutable` caching, delete makes it 404. Repeat with `STORAGE_SPIKE=1 pnpm test:storage`. Owner approved adding the exact bucket origin to CSP `connect-src`/`img-src`/`media-src`, derived from `STORAGE_ENDPOINT` and omitted when unset.)
- [x] M2 Storage adapter and usage reporting. Verify: Vitest with a fake adapter. (Done 2026-12-04: `lib/storage/{adapter,keys,neon,fake}.ts`; presigning uses `requestChecksumCalculation: 'WHEN_REQUIRED'`, 5 minute expiry, path-style URL, uuid-validated keys, usage via paginated `ListObjectsV2`.)
- [ ] M3 Image resize and thumbnail. Verify: Vitest in jsdom plus manual 6 MB phone photo. (Implemented 2026-12-04: `lib/media/resize-image.ts` decodes with EXIF orientation, re-encodes JPEG q0.82 at 2000 px and 480 px, rejects inputs over 15 MB and results over 1.5 MB. `fitWithin` is unit-tested; jsdom has no canvas, so the real decode/encode check moves to the admin uploader e2e (A5) plus the manual phone photo.)
- [x] M4 YouTube parser and embed. Verify: Vitest with hostile inputs. (Done 2026-12-04: `lib/media/youtube.ts` + `components/memory/video-embed.tsx`; lookalike hosts, userinfo, ports, other paths and wrong ids rejected; embed uses youtube-nocookie with a click-to-load poster and no remote request before activation.)
- [ ] M5 Audio upload and recorder. Verify: manual on two browsers. (Implemented 2026-12-04: `lib/media/recorder.ts` picks webm/opus, mp4 or ogg, auto-stops at 10 minutes, enforces 8 MB; `components/memory/audio-player.tsx` has play/pause/seek/elapsed with no autoplay. Format picking and limits are unit-tested; device recording on iPhone Safari and Android Chrome is still owner-side.)
- [x] M6 Cleanup of orphaned objects. Verify: integration test. (Done 2026-12-04: `StorageAdapter.list` and `lib/storage/orphans.ts` diff bucket keys against known media keys; the admin dashboard storage card has an owner-triggered "Scan for unused files" panel that lists orphans and deletes them one by one behind a confirm (`lib/storage/actions.ts`, `components/admin/storage-cleanup.tsx`), and `isMediaKey` refuses any key this app could not have written. Deletion stays manual because an upload in flight can briefly look orphaned. Covered by the fake-adapter unit test plus a dev-branch integration test that compares `listMediaStorageKeys()` against a fake bucket.)
