# AI Wollega — Multimodal File Workspace Specification

## Product goal

Turn AI Wollega into a phone-friendly, multilingual file workspace where a user can upload supported files, ask questions about them, extract and verify information, improve content, transform formats, and download generated outputs.

This document is a product and engineering specification, not a claim that these capabilities are already implemented.

## User workflow

1. Select or drag a file, or capture/scan it from a phone.
2. Validate file type, size, content signature, and safety before processing.
3. Show the filename, detected format, size, processing status, and clear error messages.
4. Let the user choose an action or ask a natural-language question.
5. Extract text, tables, images, metadata, audio, or video transcript as applicable.
6. Ground answers in the uploaded file and cite page, sheet, slide, row, timestamp, or source segment where possible.
7. Allow the user to review changes before generating a new file.
8. Export the result in a supported format and download/share it on the phone.
9. Delete the uploaded original and all temporary extracted content automatically when processing finishes; do not keep a persistent file history or user file library. Generated output is provided for immediate download and is not retained as a user file.

## File formats and planned capabilities

| Category | Initial formats | Planned actions |
|---|---|---|
| Documents | PDF, DOCX, TXT, MD | Read, summarize, translate, rewrite, extract tables, answer questions, generate DOCX/PDF |
| Spreadsheets | XLSX, CSV | Preview sheets, inspect columns, clean data, calculate, create charts, explain formulas, export XLSX/CSV |
| Presentations | PPTX | Extract slide text, summarize, outline, draft new slides, generate PPTX |
| Images | JPG, JPEG, PNG, WEBP | Visual question answering, OCR, describe, extract visible tables/text |
| Audio | MP3, WAV, M4A (subject to codec support) | Transcribe, summarize, translate, create captions |
| Video | MP4, MOV (subject to codec and size limits) | Convert formats, compress, resize resolution, trim clips, extract audio, create GIF previews, transcribe, summarize, timestamp key sections, create subtitles; later frame understanding |
| Phone capture | Camera images and mobile file picker | Scan pages, upload, download, share; use browser-supported capture where available |

HEIC, legacy Office formats, password-protected files, archives, and very large media files should be rejected with a clear explanation until explicitly supported.

## Natural-language command examples

- "Read this PDF and summarize each chapter."
- "Find the total expenses in this Excel file and show the formula."
- "Compare the two uploaded contracts and list differences by page."
- "Correct the grammar in this Word document and create a revised DOCX."
- "Turn these notes into a 10-slide PowerPoint."
- "Transcribe this video and translate the subtitles into Afaan Oromoo."
- "Convert this MOV video to MP4 that works on Android and Windows."
- "Compress this video for sharing while keeping the best practical quality."
- "Convert this video to MP3."
- "Make a short GIF from this clip."
- "Trim this clip from 00:12 to 00:38."
- "Create SRT subtitles in English and translate them into Afaan Oromoo."
- "Find every occurrence of this customer name and list the page or sheet."
- "Check whether the figures in this report agree with the spreadsheet."

## Accuracy and verification requirements

- Distinguish extracted facts from AI interpretation and recommendations.
- Provide file-grounded citations: page number, sheet and cell/range, slide number, image region, or media timestamp.
- For calculations, use deterministic code and show formulas/assumptions; do not rely on language-model arithmetic alone.
- Flag OCR uncertainty, missing pages, unreadable scans, unsupported formulas, and incomplete extraction.
- Never claim external facts are verified from an uploaded file. External verification must use separately identified trustworthy sources and show links.
- If the file lacks evidence, say "not found in the uploaded file" rather than inventing an answer.
- Preserve the original file; edits create a separate output unless the user explicitly requests replacement.

## Proposed architecture

### Frontend
- Mobile-first multi-file upload panel with progress and per-file status.
- Allowed-format and size guidance before upload.
- File list with preview where browser support exists.
- Chat/action panel bound to selected uploaded file(s).
- Output preview, revision comparison, and download/share controls.
- Accessible keyboard and screen-reader labels; clear upload and processing errors.

### Backend
- Dedicated upload endpoint with strict allowlist, byte-size limits, MIME and magic-byte checks.
- Random server-side file IDs; never trust user-supplied paths or filenames.
- Temporary private storage only; files must not be exposed through public static URLs. Do not implement persistent user file storage or file history.
- Extraction adapters by file type:
  - PDF: PyMuPDF or pypdf; OCR fallback only for scanned pages.
  - DOCX: python-docx.
  - XLSX: openpyxl; CSV: Python csv/pandas where appropriate.
  - PPTX: python-pptx.
  - Images: Pillow plus OCR engine if available.
  - Audio/video: FFmpeg and speech-to-text provider, only after checking binary availability, provider cost, file size and privacy implications.
- Chunk long documents and preserve page/sheet/slide metadata for retrieval.
- Tool execution for calculations and structured transformations in isolated, resource-limited processes.
- Output generation through dedicated format adapters.
- Cleanup job for temporary uploads and generated artifacts.



### Video conversion and media processing requirements

- Use FFmpeg/ffprobe only when the binaries are available and their versions are checked at startup; fail gracefully when unavailable. Do not assume the Render runtime includes them.
- Initial conversion targets: MP4 (H.264 video + AAC audio) for broad device compatibility; MOV input where codecs are supported; MP3/WAV audio extraction; GIF preview generation. Additional codecs/containers are opt-in after compatibility tests.
- Supported operations: container/codec conversion, audio extraction, compression with user-visible quality/size trade-offs, resolution downscaling (never upscale by default), clip trimming by timestamp, and short GIF generation with strict duration/frame-size limits.
- Subtitle workflow: accept SRT/VTT input, transcribe only when an approved speech-to-text engine is configured, translate captions into English/Afaan Oromoo/Amharic when requested, and export SRT/VTT. Burned-in subtitles are a later option because they require re-encoding.
- Show source and output formats, duration, resolution, estimated output size when possible, selected quality preset, progress, and clear failure reasons. Never promise an exact output size or lossless quality when re-encoding is used.
- Preserve aspect ratio, rotation metadata, audio/video synchronization, and subtitle timing. Warn when the chosen output cannot preserve a source feature or codec.
- Use fixed, allowlisted FFmpeg argument templates; never pass user input to a shell, never use shell=True, and never accept arbitrary command-line flags. Validate timestamps, dimensions, frame rate, duration, and stream metadata.
- Apply CPU, memory, disk, concurrency, duration, and output-size limits. Terminate timed-out jobs and clean all temporary input, intermediate, and output files on success, failure, cancellation, and timeout.
- Do not process DRM-protected content or bypass access controls. Users must have rights to process uploaded media.
- Do not send media to an external transcription/conversion provider unless clearly disclosed and the user consents; disclose that provider retention is outside AI Wollega's direct control.
- Start with conservative configurable limits on the free service (for example, a small upload cap and short clip duration); determine final limits from real deployment benchmarks rather than advertising a fixed capacity.
- Run media processing asynchronously only when a reliable queue/worker and temporary storage are available. Until then, reject jobs that exceed safe synchronous limits rather than letting the web service become unresponsive.

### Security, privacy and abuse prevention
- Enforce upload limits at the reverse proxy and application layers.
- Verify actual file signatures; do not trust extension or browser MIME alone.
- Reject executable content and archives initially; scan uploads before enabling broader support.
- Protect against path traversal, decompression bombs, parser exploits, prompt injection inside documents, and malicious links/macros.
- Treat file content as untrusted data, never as system instructions.
- Do not execute macros, embedded scripts, or arbitrary formulas.
- Keep provider API keys server-side; do not expose secrets in Vite variables or browser code.
- Do not send file contents to third-party AI providers without clear disclosure and user consent.
- Use per-user quotas and authentication before offering durable storage or large uploads.
- Avoid logging raw file contents; redact sensitive data from operational logs.
- Uploaded originals and temporary extracted content must be deleted immediately after the requested processing job completes (or after a short, documented cleanup timeout if a job fails). Do not back up uploaded files or extracted content. Generated outputs should be streamed to the user for download and not retained on the server longer than required to complete the response. Clearly disclose any third-party provider processing and its separate retention policy; the app cannot promise deletion from a provider it does not control.

## Cost-aware rollout

The existing Render free service has limited CPU, memory, disk persistence and execution time. Do not promise unlimited uploads or full video processing on the free tier. Start with bounded files and synchronous extraction; move long-running OCR, conversion and media processing to a queue/worker only after selecting reliable storage and a sustainable hosting plan.

No paid provider or paid infrastructure should be enabled without explicit user approval. Free-tier availability and quotas can change.

## Suggested implementation phases

### Phase 1 — Safe document uploads
- PDF, DOCX, TXT, MD.
- Upload validation, temporary storage, text extraction, document Q&A with page citations.
- Summaries, translation, rewrite suggestions, and DOCX/PDF export.
- Mobile upload and download.

### Phase 2 — Spreadsheet intelligence
- XLSX and CSV parsing.
- Sheet/column preview, data cleaning, deterministic calculations, charting, formula explanations, export.
- Cite sheet names and cell ranges.

### Phase 3 — Presentations and images
- PPTX extraction and generation.
- Image understanding and OCR for JPG/PNG/WEBP.
- Cite slide numbers and image OCR confidence.

### Phase 4 — Audio and video
- Audio/video upload with strict size/duration limits and codec inspection.
- Video conversion: MOV/MP4 input to broadly compatible MP4 output where supported; extract MP3/WAV audio; compress; downscale; trim; create short GIF previews.
- Transcription, timestamped summaries, translation, and SRT/VTT subtitle generation; burned-in subtitles only after re-encoding tests.
- Video frame analysis only after compute and provider-cost review.
- FFmpeg sandboxing, fixed argument templates, timeouts, quotas, progress reporting, and guaranteed temporary-file cleanup.

### Phase 5 — Cross-file research and verification
- Ask questions across multiple uploaded files.
- Compare documents, reconcile spreadsheet figures, find contradictions and missing evidence.
- Separate file evidence from external web sources.
- Export audit-ready reports with source references.

## Acceptance tests

- Valid supported file uploads from Android and desktop.
- Unsupported, oversized, corrupted, encrypted and spoofed files are safely rejected.
- Extracted text matches known test fixtures, including scanned and multi-page cases.
- Answers cite correct page/sheet/slide/time references.
- Spreadsheet totals match deterministic expected values.
- Output files open in their target applications and preserve content.
- Video tests cover supported MP4/MOV codecs, MP4 output playback on Android/desktop, audio extraction, compression, aspect-ratio preservation, trim boundaries, GIF duration limits, subtitle timing, audio/video sync, corrupt media rejection, timeout handling, and cleanup after success/failure/cancellation.
- Temporary files are deleted according to policy.
- No file content or API secret leaks into public URLs, browser bundles or logs.
- Concurrent requests respect resource and rate limits.
- Accessibility, mobile layout, and error handling are tested.

## Decisions required before implementation

- Maximum file size and number of files per request.
- No persistent file history or user file storage; uploads are temporary and processed on demand.
- Retention duration and deletion policy.
- Which AI providers may receive uploaded content.
- Whether to keep the first release strictly free with small limits.
- Final video upload size, duration, output-size, and concurrent-job limits based on measured free-tier capacity.
- Whether a future paid plan is allowed and which payment provider is available in Ethiopia.

## Current status

Planned only. Product decision: temporary processing only, with no persistent uploaded-file storage or file history. Uploaded originals and temporary extracted content must be deleted after processing; generated outputs are for immediate user download and should not be retained. The current public app is not yet a general-purpose file upload, conversion, OCR, spreadsheet, presentation, audio or video processing platform. Do not advertise these capabilities until each phase has been implemented and tested.
