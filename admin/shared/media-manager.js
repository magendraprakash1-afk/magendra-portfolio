/* ═══════════════════════════════════════════════════════════════
   MEDIA MANAGER — Complete Upload, Storage, & Library System
   Supports:
   - Direct upload to Supabase Storage ('portfolio-media' bucket)
   - Resilient IndexedDB + Base64 storage fallback (100% offline & persistence safe)
   - Media Library management (grid/list, search, filters, delete, replace)
   - In-use tracking (detects media used in projects, profile, backgrounds)
   - Native file chooser & Drag-and-drop media picker
   ═══════════════════════════════════════════════════════════════ */

(function(global) {
  'use strict';

  const BUCKET_NAME = 'portfolio-media';
  const MEDIA_STORAGE_KEY = 'portfolio_media_library';
  const IDB_NAME = 'PortfolioMediaDB';
  const IDB_STORE = 'media_files';

  // ── IndexedDB Helpers (for resilient media caching & persistence) ──
  function openMediaDB() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  async function idbSaveMedia(item, fileDataUrl) {
    try {
      const db = await openMediaDB();
      if (!db) return;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put({ id: item.id, dataUrl: fileDataUrl, meta: item });
    } catch (e) {
      console.warn('IndexedDB save warning:', e);
    }
  }

  async function idbGetMedia(id) {
    try {
      const db = await openMediaDB();
      if (!db) return null;
      return new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async function idbDeleteMedia(id) {
    try {
      const db = await openMediaDB();
      if (!db) return;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
    } catch (e) {
      console.warn('IndexedDB delete warning:', e);
    }
  }

  // ── Size & Dimension Formatter ────────────────────────────────
  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  // ── Dimension Reader ─────────────────────────────────────────
  function extractDimensions(file, isVideo) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      if (isVideo) {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.onloadedmetadata = () => {
          URL.revokeObjectURL(url);
          resolve({
            width: video.videoWidth || 0,
            height: video.videoHeight || 0,
            duration: Math.round(video.duration || 0)
          });
        };
        video.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({ width: 0, height: 0, duration: 0 });
        };
        video.src = url;
      } else {
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve({ width: img.naturalWidth || 0, height: img.naturalHeight || 0 });
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({ width: 0, height: 0 });
        };
        img.src = url;
      }
    });
  }

  // ── File to Data URL Reader ──────────────────────────────────
  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  // ── Image Compressor (for super fast web performance) ────────
  async function compressImage(file, maxDimension = 1920, quality = 0.85, forceCompactForSize = false) {
    // If SVG or GIF, don't compress
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
      return file;
    }
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let width = img.naturalWidth;
        let height = img.naturalHeight;

        const hasAlphaMime = file.type === 'image/png' || file.type === 'image/webp';
        const sizeLimit = forceCompactForSize ? 180000 : 800000;
        if (!forceCompactForSize && width <= maxDimension && height <= maxDimension && file.size < sizeLimit) {
          return resolve(file); // Already optimal
        }

        if (width > height && width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else if (height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Preserve alpha channel on PNG/WebP cutouts when compacting via WebP
        const outType = hasAlphaMime
          ? (forceCompactForSize ? 'image/webp' : file.type)
          : 'image/jpeg';

        canvas.toBlob((blob) => {
          if (!blob || (blob.size >= file.size && !forceCompactForSize)) return resolve(file);
          const ext = outType === 'image/webp' ? '.webp' : (outType === 'image/png' ? '.png' : '.jpg');
          const nextName = (file.name || 'image').replace(/\.[^.]+$/, '') + ext;
          const compressedFile = new File([blob], nextName, { type: outType });
          resolve(compressedFile);
        }, outType, quality);
      };
      img.onerror = () => resolve(file);
      img.src = url;
    });
  }

  // ── Client-Side Portrait Background Removal Helpers ──────────
  let _segmenterPromise = null;

  function _detectExistingTransparency(data, width, height) {
    if (!data || width < 4 || height < 4) return false;
    let transparentBorder = 0;
    let samples = 0;
    const stepX = Math.max(1, Math.floor(width / 32));
    const stepY = Math.max(1, Math.floor(height / 32));
    for (let x = 0; x < width; x += stepX) {
      samples += 2;
      if (data[(x) * 4 + 3] < 25) transparentBorder++;
      if (data[((height - 1) * width + x) * 4 + 3] < 25) transparentBorder++;
    }
    for (let y = 0; y < height; y += stepY) {
      samples += 2;
      if (data[(y * width) * 4 + 3] < 25) transparentBorder++;
      if (data[(y * width + width - 1) * 4 + 3] < 25) transparentBorder++;
    }
    return samples > 0 && (transparentBorder / samples) >= 0.28;
  }

  function _smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function _pickForegroundMaskData(segmenter, masks, width, height) {
    if (!Array.isArray(masks) || masks.length === 0) return null;
    if (segmenter && typeof segmenter.getLabels === 'function') {
      try {
        const labels = segmenter.getLabels() || [];
        const personIdx = labels.findIndex(l => /person|selfie|foreground|portrait/i.test(String(l)));
        if (personIdx !== -1 && masks[personIdx]) {
          return masks[personIdx].getAsFloat32Array();
        }
      } catch (e) {}
    }
    // Check center-vs-corner statistics across masks so we never invert foreground/background
    function scoreCenterVsCorners(arr) {
      const cx0 = Math.floor(width * 0.3);
      const cx1 = Math.floor(width * 0.7);
      const cy0 = Math.floor(height * 0.25);
      const cy1 = Math.floor(height * 0.75);
      let centerSum = 0;
      let centerCount = 0;
      for (let y = cy0; y < cy1; y += 4) {
        for (let x = cx0; x < cx1; x += 4) {
          centerSum += arr[y * width + x];
          centerCount++;
        }
      }
      const corners = [
        arr[0],
        arr[width - 1],
        arr[Math.floor(width * 0.05)],
        arr[width - 1 - Math.floor(width * 0.05)]
      ];
      const cornerAvg = corners.reduce((a, b) => a + b, 0) / corners.length;
      const centerAvg = centerCount ? (centerSum / centerCount) : 0.5;
      return centerAvg - cornerAvg;
    }

    if (masks.length >= 2) {
      const arr0 = masks[0].getAsFloat32Array();
      const arr1 = masks[1].getAsFloat32Array();
      return scoreCenterVsCorners(arr1) >= scoreCenterVsCorners(arr0) ? arr1 : arr0;
    }
    const single = masks[0].getAsFloat32Array();
    if (scoreCenterVsCorners(single) < -0.05) {
      const inverted = new Float32Array(single.length);
      for (let i = 0; i < single.length; i++) inverted[i] = 1 - single[i];
      return inverted;
    }
    return single;
  }

  function _applySoftAlphaMask(imgData, maskValues, width, height) {
    const data = imgData.data;
    const len = width * height;
    for (let i = 0; i < len; i++) {
      const prob = maskValues[i];
      const alphaFactor = _smoothstep(0.24, 0.72, prob);
      const idx = i * 4;
      const nextAlpha = Math.round(data[idx + 3] * alphaFactor);
      data[idx + 3] = nextAlpha < 10 ? 0 : nextAlpha;
    }
    return imgData;
  }

  function _removeUniformBackdropFallback(imgData, width, height) {
    const data = imgData.data;
    if (width < 8 || height < 8) return { applied: false, reason: 'image-too-small' };

    // Sample perimeter pixels to estimate whether the backdrop is reasonably uniform
    const borderSamples = [];
    const stepX = Math.max(1, Math.floor(width / 24));
    const stepY = Math.max(1, Math.floor(height / 24));
    function pushSample(x, y) {
      const p = (y * width + x) * 4;
      if (data[p + 3] > 200) borderSamples.push([data[p], data[p + 1], data[p + 2]]);
    }
    for (let x = 0; x < width; x += stepX) {
      pushSample(x, 0);
      pushSample(x, Math.min(height - 1, 2));
    }
    for (let y = 0; y < Math.floor(height * 0.7); y += stepY) {
      pushSample(0, y);
      pushSample(width - 1, y);
    }
    if (borderSamples.length < 8) return { applied: false, reason: 'no-border-samples' };

    let meanR = 0, meanG = 0, meanB = 0;
    for (const [r, g, b] of borderSamples) {
      meanR += r; meanG += g; meanB += b;
    }
    meanR /= borderSamples.length;
    meanG /= borderSamples.length;
    meanB /= borderSamples.length;

    let varSum = 0;
    for (const [r, g, b] of borderSamples) {
      const dr = r - meanR, dg = g - meanG, db = b - meanB;
      varSum += (dr * dr + dg * dg + db * db);
    }
    const stdDev = Math.sqrt(varSum / borderSamples.length);
    // Avoid corrupting busy outdoor/complex portraits when AI WASM isn't available
    if (stdDev > 46) {
      return { applied: false, reason: 'complex-backdrop-needs-ai' };
    }

    const hardThresh = Math.min(62, Math.max(28, stdDev * 2.1 + 26));
    const featherSpan = 18;
    const maxDist = hardThresh + featherSpan;
    const total = width * height;
    const visited = new Uint8Array(total);
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    function colorDist(pixelIndex) {
      const o = pixelIndex * 4;
      const dr = data[o] - meanR;
      const dg = data[o + 1] - meanG;
      const db = data[o + 2] - meanB;
      return Math.sqrt(dr * dr + dg * dg + db * db);
    }

    function enqueueBorder(x, y) {
      const idx = y * width + x;
      if (visited[idx]) return;
      visited[idx] = 1;
      if (colorDist(idx) <= maxDist) {
        queue[qTail++] = idx;
      }
    }

    for (let x = 0; x < width; x++) {
      enqueueBorder(x, 0);
      enqueueBorder(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      enqueueBorder(0, y);
      enqueueBorder(width - 1, y);
    }

    while (qHead < qTail) {
      const cur = queue[qHead++];
      const d = colorDist(cur);
      bgMask[cur] = d <= hardThresh ? 255 : Math.round(255 * (1 - _smoothstep(hardThresh, maxDist, d)));
      const x = cur % width;
      const y = (cur - x) / width;

      const neighbors = [
        x > 0 ? cur - 1 : -1,
        x + 1 < width ? cur + 1 : -1,
        y > 0 ? cur - width : -1,
        y + 1 < height ? cur + width : -1
      ];
      for (let k = 0; k < 4; k++) {
        const nb = neighbors[k];
        if (nb >= 0 && !visited[nb]) {
          visited[nb] = 1;
          if (colorDist(nb) <= maxDist) {
            queue[qTail++] = nb;
          }
        }
      }
    }

    for (let i = 0; i < total; i++) {
      if (bgMask[i] > 0) {
        const idx = i * 4;
        const nextAlpha = Math.round(data[idx + 3] * (1 - bgMask[i] / 255));
        data[idx + 3] = nextAlpha < 10 ? 0 : nextAlpha;
      }
    }

    return { applied: true };
  }

  async function _loadSelfieSegmenter() {
    if (_segmenterPromise) return _segmenterPromise;
    _segmenterPromise = (async () => {
      const visionMod = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const FilesetResolver = visionMod.FilesetResolver;
      const ImageSegmenter = visionMod.ImageSegmenter;
      if (!FilesetResolver || !ImageSegmenter) {
        throw new Error('MediaPipe ImageSegmenter unavailable');
      }
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      const modelUrl = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';
      try {
        return await ImageSegmenter.createFromOptions(vision, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'GPU' },
          runningMode: 'IMAGE',
          outputConfidenceMasks: true
        });
      } catch (gpuErr) {
        return await ImageSegmenter.createFromOptions(vision, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
          runningMode: 'IMAGE',
          outputConfidenceMasks: true
        });
      }
    })();
    return _segmenterPromise;
  }

  function _loadImageElement(input) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      let objectUrl = '';
      if (typeof input === 'string') {
        if (!input.startsWith('data:') && !input.startsWith('blob:')) {
          img.crossOrigin = 'anonymous';
        }
        img.src = input;
      } else {
        objectUrl = URL.createObjectURL(input);
        img.src = objectUrl;
      }
      img.onload = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        reject(new Error('Failed to decode portrait image'));
      };
    });
  }

  // ── Default Stock Project & Portfolio Assets ─────────────────
  const DEFAULT_STOCK_ASSETS = [
    {
      id: 'stock-ai-platform',
      name: 'AI Platform Banner',
      storagePath: 'assets/projects/ai-platform.svg',
      url: 'assets/projects/ai-platform.svg',
      type: 'image',
      format: 'svg',
      mimeType: 'image/svg+xml',
      size: 4096,
      sizeFormatted: '4.1 KB',
      dimensions: '800 × 450',
      width: 800,
      height: 450,
      storageMethod: 'bundled',
      createdAt: new Date().toISOString()
    },
    {
      id: 'stock-agent-system',
      name: 'AI Agent Architecture',
      storagePath: 'assets/projects/agent-system.svg',
      url: 'assets/projects/agent-system.svg',
      type: 'image',
      format: 'svg',
      mimeType: 'image/svg+xml',
      size: 4096,
      sizeFormatted: '4.1 KB',
      dimensions: '800 × 450',
      width: 800,
      height: 450,
      storageMethod: 'bundled',
      createdAt: new Date().toISOString()
    },
    {
      id: 'stock-saas-dashboard',
      name: 'SaaS Analytics Dashboard',
      storagePath: 'assets/projects/saas-dashboard.svg',
      url: 'assets/projects/saas-dashboard.svg',
      type: 'image',
      format: 'svg',
      mimeType: 'image/svg+xml',
      size: 4096,
      sizeFormatted: '4.1 KB',
      dimensions: '800 × 450',
      width: 800,
      height: 450,
      storageMethod: 'bundled',
      createdAt: new Date().toISOString()
    },
    {
      id: 'stock-mobile-assistant',
      name: 'Mobile Task & Voice AI',
      storagePath: 'assets/projects/mobile-assistant.svg',
      url: 'assets/projects/mobile-assistant.svg',
      type: 'image',
      format: 'svg',
      mimeType: 'image/svg+xml',
      size: 4096,
      sizeFormatted: '4.1 KB',
      dimensions: '800 × 450',
      width: 800,
      height: 450,
      storageMethod: 'bundled',
      createdAt: new Date().toISOString()
    }
  ];

  // ── Media Library Memory & Cache Store ────────────────────────
  let mediaLibraryCache = null;

  function getLocalMediaLibrary() {
    if (mediaLibraryCache) return mediaLibraryCache;
    try {
      const raw = localStorage.getItem(MEDIA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          mediaLibraryCache = parsed;
          return mediaLibraryCache;
        }
      }
    } catch {
      // Fallback
    }
    mediaLibraryCache = [...DEFAULT_STOCK_ASSETS];
    return mediaLibraryCache;
  }

  function saveLocalMediaLibrary(list) {
    mediaLibraryCache = list;
    try {
      localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      // If base64 data URLs exceed 5MB localStorage quota, store lightweight metadata only in the index
      // (full binary blobs remain safely stored in IndexedDB & referenced URLs stay in portfolio data)
      try {
        const trimmed = (Array.isArray(list) ? list : []).slice(0, 40).map(item => {
          if (item && typeof item.url === 'string' && item.url.startsWith('data:') && item.url.length > 64000) {
            return { ...item, url: 'idb://' + item.id, hasInlineFallback: false };
          }
          return item;
        });
        localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(trimmed));
      } catch (e2) {
        console.warn('Local storage media save warning:', e2);
      }
    }
  }

  // ── Media Manager Service ────────────────────────────────────
  const MediaManager = {
    BUCKET_NAME,
    formatBytes,

    // Get all media items
    getLibrary: function() {
      return getLocalMediaLibrary();
    },

    // Set full library (e.g., when syncing from Supabase)
    setLibrary: function(list) {
      saveLocalMediaLibrary(Array.isArray(list) ? list : []);
    },

    // Validate a file before upload
    validateFile: function(file, expectedType = 'any') {
      if (!file) return { valid: false, error: 'No file selected.' };

      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');

      if (expectedType === 'image' && !isImage) {
        return { valid: false, error: 'Please select an image file (JPG, PNG, WebP, GIF, SVG).' };
      }
      if (expectedType === 'video' && !isVideo) {
        return { valid: false, error: 'Please select a video file (MP4, WebM).' };
      }
      if (!isImage && !isVideo) {
        return { valid: false, error: 'Unsupported format. Please select a valid image or video.' };
      }

      // Max size: 15MB for images, 50MB for videos
      const maxSize = isVideo ? 50 * 1024 * 1024 : 15 * 1024 * 1024;
      if (file.size > maxSize) {
        return {
          valid: false,
          error: `File is too large (${formatBytes(file.size)}). Maximum size is ${formatBytes(maxSize)}.`
        };
      }

      return { valid: true, isVideo, isImage };
    },

    // Remove background from an image File, Blob, or URL using client-side AI segmentation
    // (MediaPipe Selfie Segmenter) with an offline uniform-backdrop flood-fill fallback.
    removeBackground: async function(inputFileOrUrl, onProgress) {
      const fileType = (typeof inputFileOrUrl === 'object' && inputFileOrUrl && inputFileOrUrl.type) || '';
      const rawName = (typeof inputFileOrUrl === 'object' && inputFileOrUrl && inputFileOrUrl.name) || 'portrait.png';
      if (fileType === 'image/svg+xml' || fileType === 'image/gif' || (typeof inputFileOrUrl === 'string' && /\.svg(\?|$)/i.test(inputFileOrUrl))) {
        return { file: inputFileOrUrl, method: 'skipped-vector', width: 0, height: 0 };
      }

      if (onProgress) onProgress(8, 'Decoding portrait image...');
      const img = await _loadImageElement(inputFileOrUrl);
      const natW = img.naturalWidth || img.width || 0;
      const natH = img.naturalHeight || img.height || 0;
      if (!natW || !natH) {
        throw new Error('Could not read image dimensions for background removal');
      }

      const maxDim = 1200;
      let width = natW;
      let height = natH;
      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, width, height);

      const imgData = ctx.getImageData(0, 0, width, height);
      if (_detectExistingTransparency(imgData.data, width, height)) {
        const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        const baseName = rawName.replace(/\.[^.]+$/, '').replace(/_nobg$/i, '');
        const cleanFile = pngBlob ? new File([pngBlob], `${baseName}_nobg.png`, { type: 'image/png' }) : inputFileOrUrl;
        return { file: cleanFile, method: 'already-transparent', width, height };
      }

      let method = 'none';
      let notice = '';

      // Primary path: MediaPipe Selfie Segmenter WASM
      try {
        if (onProgress) onProgress(18, 'Loading AI portrait cutout model...');
        const segmenter = await _loadSelfieSegmenter();
        if (onProgress) onProgress(30, 'Removing portrait background...');
        const segResult = segmenter.segment(canvas);
        const masks = segResult && segResult.confidenceMasks;
        const fgMaskValues = _pickForegroundMaskData(segmenter, masks, width, height);
        if (fgMaskValues && fgMaskValues.length === width * height) {
          _applySoftAlphaMask(imgData, fgMaskValues, width, height);
          ctx.putImageData(imgData, 0, 0);
          method = 'mediapipe-ai';
        }
        if (segResult && typeof segResult.close === 'function') {
          try { segResult.close(); } catch (e) {}
        }
      } catch (aiErr) {
        console.warn('AI segmentation unavailable, trying edge-matte fallback:', aiErr);
        notice = (aiErr && aiErr.message) || 'AI model unavailable';
      }

      // Offline / fallback path: clean edge-connected uniform backdrop removal
      if (method === 'none') {
        if (onProgress) onProgress(28, 'Analyzing studio backdrop...');
        const matteRes = _removeUniformBackdropFallback(imgData, width, height);
        if (matteRes && matteRes.applied) {
          ctx.putImageData(imgData, 0, 0);
          method = 'canvas-matte';
        }
      }

      if (method === 'none') {
        if (typeof inputFileOrUrl === 'object' && inputFileOrUrl instanceof Blob) {
          return { file: inputFileOrUrl, method: 'original', notice, width, height };
        }
        const origBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        return {
          file: new File([origBlob], rawName.replace(/\.[^.]+$/, '') + '.png', { type: 'image/png' }),
          method: 'original',
          notice,
          width,
          height
        };
      }

      if (onProgress) onProgress(38, 'Exporting transparent portrait cutout...');
      const cutoutBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!cutoutBlob) {
        throw new Error('Failed to encode transparent cutout PNG');
      }
      const baseName = rawName.replace(/\.[^.]+$/, '').replace(/_nobg$/i, '');
      const outFile = new File([cutoutBlob], `${baseName}_nobg.png`, { type: 'image/png' });
      return { file: outFile, method, width, height };
    },

    _removeUniformBackdropFallback,

    // Upload a file to Supabase Storage with resilient fallback
    uploadMedia: async function(file, onProgress, options = {}) {
      const val = this.validateFile(file);
      if (!val.valid) {
        throw new Error(val.error);
      }

      if (onProgress) onProgress(6, 'Preparing file...');

      const isVideo = val.isVideo;
      let uploadFile = file;
      let bgRemovedMethod = '';
      let bgRemovedNotice = '';

      if (!isVideo && options && options.removeBackground) {
        try {
          const bgResult = await this.removeBackground(uploadFile, onProgress);
          if (bgResult && bgResult.file && typeof bgResult.file === 'object') {
            uploadFile = bgResult.file;
          }
          bgRemovedMethod = (bgResult && bgResult.method) || '';
          bgRemovedNotice = (bgResult && bgResult.notice) || '';
        } catch (bgErr) {
          bgRemovedNotice = (bgErr && bgErr.message) || 'Background removal skipped';
          console.warn('Auto background removal fallback notice:', bgErr);
        }
      }

      // Extract metadata
      const dims = await extractDimensions(uploadFile, isVideo);

      // Compress large images if appropriate
      if (!isVideo && uploadFile.size > 1024 * 1024) {
        if (onProgress) onProgress(42, 'Optimizing media resolution...');
        uploadFile = await compressImage(uploadFile);
      }

      if (onProgress) onProgress(48, 'Generating secure filename...');
      const cleanName = uploadFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${cleanName}`;
      const filePath = `${isVideo ? 'videos' : 'images'}/${uniqueName}`;

      let publicUrl = '';
      let storageMethod = 'supabase';
      let storageError = '';

      // ── Try Supabase Storage First ──
      const sbClient = (typeof window !== 'undefined' && window._supabaseClient)
        ? window._supabaseClient
        : (typeof getSupabaseClient === 'function' ? getSupabaseClient() : null);

      if (sbClient && sbClient.storage) {
        try {
          if (onProgress) onProgress(60, 'Uploading to Cloud Storage...');
          const { data, error } = await sbClient.storage
            .from(BUCKET_NAME)
            .upload(filePath, uploadFile, {
              cacheControl: '3600',
              upsert: true
            });

          if (!error && data) {
            const { data: urlData } = sbClient.storage
              .from(BUCKET_NAME)
              .getPublicUrl(filePath);

            if (urlData && urlData.publicUrl) {
              publicUrl = urlData.publicUrl;
              storageMethod = 'supabase-storage';
            }
          } else if (error) {
            storageError = error.message || 'Cloud bucket upload failed';
            console.warn('Supabase storage upload returned notice, using resilient fallback:', error);
          }
        } catch (sbErr) {
          storageError = (sbErr && sbErr.message) || 'Network or bucket error';
          console.warn('Supabase storage upload exception, falling back to local persistent store:', sbErr);
        }
      } else {
        storageError = 'Supabase client not initialized';
      }

      // ── Resilient Fallback: Compressed Data URL & IndexedDB ──
      if (!publicUrl) {
        if (onProgress) onProgress(75, 'Optimizing & encoding media...');
        let fallbackFile = uploadFile;
        if (!isVideo && uploadFile.size > 220 * 1024) {
          fallbackFile = await compressImage(uploadFile, 1280, 0.78, true);
        }
        const dataUrl = await readFileAsDataURL(fallbackFile);
        publicUrl = dataUrl;
        storageMethod = 'persistent-idb';
      }

      if (onProgress) onProgress(90, 'Cataloging media metadata...');

      const mediaItem = {
        id: 'media_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        name: uploadFile.name,
        storagePath: filePath,
        url: publicUrl,
        type: isVideo ? 'video' : 'image',
        mimeType: uploadFile.type || file.type,
        size: uploadFile.size,
        sizeFormatted: formatBytes(uploadFile.size),
        dimensions: dims.width && dims.height ? `${dims.width} × ${dims.height}` : '',
        width: dims.width || 0,
        height: dims.height || 0,
        duration: dims.duration || 0,
        bgRemoved: bgRemovedMethod === 'mediapipe-ai' || bgRemovedMethod === 'canvas-matte' || bgRemovedMethod === 'already-transparent',
        bgRemovedMethod: bgRemovedMethod || undefined,
        bgRemovedNotice: bgRemovedNotice || undefined,
        storageMethod: storageMethod,
        storageError: storageError || undefined,
        createdAt: new Date().toISOString()
      };

      // Save to IndexedDB for persistent binary retention
      if (publicUrl.startsWith('data:')) {
        await idbSaveMedia(mediaItem, publicUrl);
      }

      // Add to in-memory & localStorage library
      const lib = getLocalMediaLibrary();
      lib.unshift(mediaItem);
      saveLocalMediaLibrary(lib);

      if (onProgress) onProgress(100, 'Upload complete!');

      return mediaItem;
    },

    // Delete media item
    deleteMedia: async function(id) {
      const lib = getLocalMediaLibrary();
      const item = lib.find(m => m.id === id);
      if (!item) return false;

      // Try deleting from Supabase Storage if path exists
      const sbClient = (typeof window !== 'undefined' && window._supabaseClient)
        ? window._supabaseClient
        : (typeof getSupabaseClient === 'function' ? getSupabaseClient() : null);

      if (sbClient && sbClient.storage && item.storagePath && item.storageMethod === 'supabase-storage') {
        try {
          await sbClient.storage.from(BUCKET_NAME).remove([item.storagePath]);
        } catch (e) {
          console.warn('Cloud storage delete notice:', e);
        }
      }

      // Delete from IDB
      await idbDeleteMedia(id);

      // Remove from library
      const updated = lib.filter(m => m.id !== id);
      saveLocalMediaLibrary(updated);
      return true;
    },

    // Replace an existing media item with a new file
    replaceMedia: async function(id, newFile, onProgress) {
      const lib = getLocalMediaLibrary();
      const index = lib.findIndex(m => m.id === id);
      if (index === -1) throw new Error('Original media item not found');

      const newItem = await this.uploadMedia(newFile, onProgress);
      // Replace in place
      lib[index] = { ...newItem, id: id };
      saveLocalMediaLibrary(lib);
      return lib[index];
    },

    // Track which website sections / projects use this media URL
    findUsages: function(url, draftData, settingsData) {
      if (!url) return [];
      const usages = [];

      // Check projects
      if (draftData && Array.isArray(draftData.projects)) {
        draftData.projects.forEach(p => {
          if (p.image === url) {
            usages.push({ section: 'Projects', target: p.title || 'Untitled Project', role: 'Thumbnail Image' });
          }
          if (p.videoUrl === url) {
            usages.push({ section: 'Projects', target: p.title || 'Untitled Project', role: 'Preview Video' });
          }
          if (p.videoPoster === url) {
            usages.push({ section: 'Projects', target: p.title || 'Untitled Project', role: 'Video Poster' });
          }
          if (Array.isArray(p.additionalImages) && p.additionalImages.includes(url)) {
            usages.push({ section: 'Projects', target: p.title || 'Untitled Project', role: 'Gallery Image' });
          }
        });
      }

      // Check profile
      if (draftData && draftData.profile && draftData.profile.profileImage === url) {
        usages.push({ section: 'Profile', target: 'Personal Profile', role: 'Profile Avatar' });
      }

      // Check showcase images
      if (draftData && draftData.about && Array.isArray(draftData.about.showcaseImages)) {
        draftData.about.showcaseImages.forEach((img, idx) => {
          if (img === url) {
            usages.push({ section: 'About Showcase', target: `Showcase Card ${idx + 1}`, role: 'Editorial Showcase' });
          }
        });
      }

      // Check certificates
      if (draftData && Array.isArray(draftData.certificates)) {
        draftData.certificates.forEach(c => {
          if (c.image === url) {
            usages.push({ section: 'Certificates', target: c.name || 'Certificate', role: 'Certificate Preview' });
          }
        });
      }

      // Check backgrounds
      const bgs = (settingsData && settingsData.backgrounds) || {};
      Object.keys(bgs).forEach(key => {
        const bg = bgs[key];
        if (bg && bg.image && bg.image.url === url) {
          usages.push({ section: 'Backgrounds', target: key, role: 'Section Background Image' });
        }
        if (bg && bg.video && bg.video.url === url) {
          usages.push({ section: 'Backgrounds', target: key, role: 'Section Background Video' });
        }
      });

      return usages;
    },

    // ── Safe Media URL Resolver ──────────────────────────────────
    resolveUrl: function(url) {
      if (!url) return '';
      if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/')) {
        return url;
      }
      if (url.startsWith('assets/')) {
        const isDistAdmin = typeof window !== 'undefined' && window.location.pathname.includes('/admin');
        const isDevAdmin = typeof window !== 'undefined' && window.location.pathname.includes('admin-site');
        if (isDevAdmin) return `../../public-site/${url}`;
        if (isDistAdmin) return `../${url}`;
        return url;
      }
      return url;
    },

    // ── Create Interactive Media Picker Component ───────────────
    createMediaPicker: function(opts = {}) {
      const {
        container: passedContainer,
        label = 'Select Media',
        currentValue = '',
        value: valAlias = '',
        mediaType = 'any', // 'image' | 'video' | 'any'
        type: typeAlias = '',
        placeholder = 'Upload media or pick from library',
        autoRemoveBg = false,
        allowBgRemovalToggle = !!autoRemoveBg,
        onChange = () => {}
      } = opts;

      const self = this;
      const container = passedContainer || document.createElement('div');
      container.className = 'media-picker-mount-container';

      let value = valAlias || currentValue || '';
      const effectiveType = typeAlias || mediaType || 'any';
      const pickerId = 'mp_' + Math.random().toString(36).substring(2, 8);
      let activePickerTab = 'upload'; // 'upload' | 'library' | 'url'
      let removeBgEnabled = !!autoRemoveBg;

      function render() {
        const hasMedia = !!value;
        const isVideo = value.match(/\.(mp4|webm|ogg)(\?.*)?$/i) || value.startsWith('data:video');
        const displayUrl = self.resolveUrl(value);
        const recentLibrary = self.getLibrary ? self.getLibrary().filter(item => {
          if (effectiveType === 'image') return item.type === 'image';
          if (effectiveType === 'video') return item.type === 'video';
          return true;
        }).slice(0, 6) : [];

        container.innerHTML = `
          <div class="media-picker-widget modern-media-picker" id="${pickerId}">
            <div class="media-picker-header">
              <div class="media-picker-title-group">
                <span class="media-picker-type-icon">
                  <i data-lucide="${effectiveType === 'video' ? 'video' : (effectiveType === 'image' ? 'image' : 'layers')}"></i>
                </span>
                <label class="media-picker-label">${label}</label>
                <span class="media-format-badge">${effectiveType.toUpperCase()}</span>
              </div>
              ${hasMedia ? `
                <div class="media-picker-quick-actions">
                  <button type="button" class="btn-picker-action replace-btn" title="Replace file">
                    <i data-lucide="refresh-cw"></i> Replace
                  </button>
                  <button type="button" class="btn-picker-action remove-btn delete" title="Remove media">
                    <i data-lucide="trash-2"></i> Remove
                  </button>
                </div>
              ` : ''}
            </div>

            ${hasMedia ? `
              <div class="media-picker-preview-card modern-preview-card">
                <div class="media-preview-stage">
                  ${isVideo ? `
                    <div class="preview-video-wrapper">
                      <video src="${displayUrl}" controls playsinline preload="metadata"></video>
                      <span class="preview-type-badge"><i data-lucide="play-circle"></i> Video Asset</span>
                    </div>
                  ` : `
                    <div class="preview-image-wrapper">
                      <img src="${displayUrl}" alt="Preview" loading="lazy" onerror="this.onerror=null;this.src='${self.getFallbackImage(label)}';">
                      <span class="preview-type-badge"><i data-lucide="image"></i> Image Asset</span>
                    </div>
                  `}
                  <button type="button" class="preview-lightbox-trigger" title="Inspect Fullscreen">
                    <i data-lucide="maximize-2"></i>
                  </button>
                </div>

                <div class="preview-inspector-bar">
                  <div class="preview-meta-details">
                    <div class="preview-url-row" title="${value}">
                      <i data-lucide="link-2" style="width:12px;height:12px;flex-shrink:0;"></i>
                      <span class="preview-url-text">${value}</span>
                    </div>
                  </div>
                  <div class="preview-actions-cluster">
                    ${allowBgRemovalToggle && !isVideo ? `
                      <button type="button" class="btn-inspector-action remove-bg-now-btn" title="Auto remove photo background (AI cutout)">
                        <i data-lucide="wand-2"></i> Remove BG
                      </button>
                    ` : ''}
                    <button type="button" class="btn-inspector-action copy-url-btn" title="Copy URL">
                      <i data-lucide="copy"></i> Copy Link
                    </button>
                    <button type="button" class="btn-inspector-action replace-btn" title="Replace">
                      <i data-lucide="refresh-cw"></i> Replace
                    </button>
                    <button type="button" class="btn-inspector-action delete remove-btn" title="Remove">
                      <i data-lucide="trash-2"></i> Clear
                    </button>
                  </div>
                </div>
              </div>
            ` : `
              <div class="media-picker-input-container">
                <!-- Segmented Upload Tabs -->
                <div class="media-picker-segmented-tabs">
                  <button type="button" class="picker-seg-btn ${activePickerTab==='upload'?'active':''}" data-tab="upload">
                    <i data-lucide="upload-cloud"></i> Upload Device File
                  </button>
                  <button type="button" class="picker-seg-btn ${activePickerTab==='url'?'active':''}" data-tab="url">
                    <i data-lucide="globe"></i> Direct URL / Cloud Link
                  </button>
                  <button type="button" class="picker-seg-btn ${activePickerTab==='library'?'active':''}" data-tab="library">
                    <i data-lucide="folder-heart"></i> Media Library
                  </button>
                </div>

                <!-- Tab 1: Local Upload / Drag & Drop -->
                ${activePickerTab === 'upload' ? `
                  <div class="media-dropzone modern-dropzone" id="${pickerId}_dropzone">
                    <input type="file" id="${pickerId}_file" class="media-file-input" style="display:none;"
                      accept="${effectiveType === 'image' ? 'image/*' : (effectiveType === 'video' ? 'video/*' : 'image/*,video/*')}">
                    
                    <div class="dropzone-ambient-glow"></div>
                    <div class="dropzone-content">
                      <div class="dropzone-icon-ring">
                        <i data-lucide="${effectiveType === 'video' ? 'video' : (effectiveType === 'image' ? 'image-plus' : 'upload-cloud')}"></i>
                      </div>
                      <h4 class="dropzone-title">Drag & drop your ${effectiveType === 'any' ? 'image or video' : effectiveType} file here</h4>
                      <p class="dropzone-subtitle">or choose from your computer with auto-optimization</p>
                      
                      <div class="dropzone-btn-group">
                        <button type="button" class="btn btn-primary btn-sm choose-file-btn">
                          <i data-lucide="folder-open" class="btn-icon"></i> Browse Local Files
                        </button>
                      </div>

                      ${allowBgRemovalToggle ? `
                        <label class="bg-remove-toggle-pill" title="Automatically strip background cleanly so portrait floats seamlessly on Hero">
                          <input type="checkbox" id="${pickerId}_remove_bg_chk" ${removeBgEnabled ? 'checked' : ''}>
                          <i data-lucide="sparkles" style="width:13px;height:13px;color:var(--accent-primary);"></i>
                          <span>Auto-remove background on upload (AI Cutout)</span>
                        </label>
                      ` : ''}

                      <div class="dropzone-badges-row">
                        ${effectiveType === 'video' ? `
                          <span class="format-pill">MP4</span>
                          <span class="format-pill">WEBM</span>
                          <span class="format-pill">OGG</span>
                          <span class="limit-badge"><i data-lucide="shield-check" style="width:11px;height:11px;"></i> Max 50MB</span>
                        ` : (effectiveType === 'image' ? `
                          <span class="format-pill">PNG</span>
                          <span class="format-pill">JPG</span>
                          <span class="format-pill">WEBP</span>
                          <span class="format-pill">SVG</span>
                          <span class="format-pill">GIF</span>
                          <span class="limit-badge"><i data-lucide="shield-check" style="width:11px;height:11px;"></i> Max 15MB</span>
                        ` : `
                          <span class="format-pill">Images</span>
                          <span class="format-pill">Videos</span>
                          <span class="limit-badge"><i data-lucide="shield-check" style="width:11px;height:11px;"></i> Auto-optimized</span>
                        `)}
                      </div>
                    </div>
                  </div>
                ` : ''}

                <!-- Tab 2: Direct URL / Cloud Link -->
                ${activePickerTab === 'url' ? `
                  <div class="media-url-container">
                    <label class="url-input-label">Paste external media URL from ImgBB, Cloudinary, AWS S3, or direct CDN</label>
                    <div class="url-input-action-bar">
                      <div class="url-input-box">
                        <i data-lucide="link" class="url-box-icon"></i>
                        <input type="url" id="${pickerId}_url_input" placeholder="https://example.com/image.png or .mp4" autocomplete="off">
                        <button type="button" class="btn-paste-clipboard" id="${pickerId}_paste_btn" title="Paste from clipboard">
                          <i data-lucide="clipboard"></i> Paste
                        </button>
                      </div>
                      <button type="button" class="btn btn-primary btn-sm apply-url-btn">
                        <i data-lucide="check" class="btn-icon"></i> Confirm & Use
                      </button>
                    </div>

                    <!-- Dynamic URL Live Preview Box -->
                    <div class="url-live-preview-box" id="${pickerId}_url_preview_box" style="display:none;">
                      <span class="url-preview-tag"><i data-lucide="eye" style="width:12px;height:12px;"></i> Real-Time URL Preview</span>
                      <div class="url-preview-media" id="${pickerId}_url_preview_media"></div>
                    </div>

                    <div class="url-hints-pills">
                      <span>Supported:</span>
                      <span class="hint-tag">ImgBB</span>
                      <span class="hint-tag">Cloudinary</span>
                      <span class="hint-tag">GitHub Raw</span>
                      <span class="hint-tag">Direct .mp4 / .webm</span>
                      <span class="hint-tag">Data URI</span>
                    </div>
                  </div>
                ` : ''}

                <!-- Tab 3: Media Library Quick Pick -->
                ${activePickerTab === 'library' ? `
                  <div class="media-library-quick-panel">
                    <div class="lib-quick-header">
                      <span class="lib-quick-title"><i data-lucide="sparkles" style="width:13px;height:13px;"></i> Recent & Stock Assets (${recentLibrary.length})</span>
                      <button type="button" class="btn btn-secondary btn-sm choose-lib-btn">
                        <i data-lucide="layout-grid" class="btn-icon"></i> Open Full Media Library
                      </button>
                    </div>

                    ${recentLibrary.length > 0 ? `
                      <div class="lib-quick-grid">
                        ${recentLibrary.map(item => `
                          <div class="lib-quick-item" data-url="${item.url}" title="${esc(item.name)}">
                            ${item.type === 'video' ? `
                              <div style="position:relative;width:100%;height:100%;">
                                <video src="${self.resolveUrl(item.url)}" preload="metadata" muted style="width:100%;height:100%;object-fit:cover;"></video>
                                <span class="lib-item-vid-icon"><i data-lucide="play" style="width:12px;height:12px;"></i></span>
                              </div>
                            ` : `
                              <img src="${self.resolveUrl(item.url)}" alt="${esc(item.name)}" loading="lazy" onerror="this.onerror=null;this.src='${self.getFallbackImage(item.name)}';">
                            `}
                            <div class="lib-quick-item-label">${esc(item.name)}</div>
                          </div>
                        `).join('')}
                      </div>
                    ` : `
                      <div class="lib-quick-empty">
                        <i data-lucide="folder-search" style="width:32px;height:32px;margin-bottom:8px;opacity:0.6;"></i>
                        <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">No saved assets in library yet</p>
                        <button type="button" class="btn btn-primary btn-sm choose-lib-btn">
                          <i data-lucide="plus" class="btn-icon"></i> Open Library & Upload
                        </button>
                      </div>
                    `}
                  </div>
                ` : ''}
              </div>
            `}

            <!-- Modern Upload Progress Track -->
            <div class="media-upload-progress modern-progress-track" id="${pickerId}_progress" style="display:none;">
              <div class="progress-bar-track">
                <div class="progress-bar-fill" id="${pickerId}_progfill" style="width:0%;"></div>
              </div>
              <div class="progress-bar-status">
                <span id="${pickerId}_progtext">Uploading asset...</span>
                <span id="${pickerId}_progpct">0%</span>
              </div>
            </div>

            <!-- Error message container -->
            <div class="media-picker-error modern-error-banner" id="${pickerId}_error" style="display:none;"></div>
          </div>
        `;

        if (typeof lucide !== 'undefined' && lucide.createIcons) {
          lucide.createIcons();
        }

        bindEvents();
      }

      function bindEvents() {
        // Tab switching
        container.querySelectorAll('.picker-seg-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            activePickerTab = btn.dataset.tab;
            render();
          });
        });

        const fileInput = container.querySelector(`#${pickerId}_file`);
        const chooseFileBtn = container.querySelector('.choose-file-btn');
        const chooseLibBtns = container.querySelectorAll('.choose-lib-btn');
        const applyUrlBtn = container.querySelector('.apply-url-btn');
        const urlInput = container.querySelector(`#${pickerId}_url_input`);
        const pasteBtn = container.querySelector(`#${pickerId}_paste_btn`);
        const urlPreviewBox = container.querySelector(`#${pickerId}_url_preview_box`);
        const urlPreviewMedia = container.querySelector(`#${pickerId}_url_preview_media`);
        const replaceBtns = container.querySelectorAll('.replace-btn');
        const removeBtns = container.querySelectorAll('.remove-btn');
        const copyUrlBtn = container.querySelector('.copy-url-btn');
        const removeBgNowBtn = container.querySelector('.remove-bg-now-btn');
        const removeBgChk = container.querySelector(`#${pickerId}_remove_bg_chk`);
        const dropzone = container.querySelector(`#${pickerId}_dropzone`);
        const lightboxBtn = container.querySelector('.preview-lightbox-trigger');

        if (removeBgChk) {
          removeBgChk.addEventListener('change', (e) => {
            removeBgEnabled = !!e.target.checked;
          });
        }

        if (removeBgNowBtn) {
          removeBgNowBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            if (!value) return;
            const errorEl = container.querySelector(`#${pickerId}_error`);
            const progEl = container.querySelector(`#${pickerId}_progress`);
            const progFill = container.querySelector(`#${pickerId}_progfill`);
            const progText = container.querySelector(`#${pickerId}_progtext`);
            const progPct = container.querySelector(`#${pickerId}_progpct`);
            if (errorEl) errorEl.style.display = 'none';
            if (progEl) progEl.style.display = 'block';

            try {
              const res = await MediaManager.removeBackground(self.resolveUrl(value), (pct, msg) => {
                if (progFill) progFill.style.width = pct + '%';
                if (progPct) progPct.textContent = pct + '%';
                if (progText) progText.textContent = msg;
              });
              if (res && res.file && res.file instanceof Blob) {
                const uploaded = await MediaManager.uploadMedia(res.file, (pct, msg) => {
                  if (progFill) progFill.style.width = pct + '%';
                  if (progPct) progPct.textContent = pct + '%';
                  if (progText) progText.textContent = msg;
                });
                uploaded.bgRemoved = res.method === 'mediapipe-ai' || res.method === 'canvas-matte' || res.method === 'already-transparent';
                uploaded.bgRemovedMethod = res.method;
                value = uploaded.url;
                onChange(value, uploaded);
                render();
              } else {
                if (progEl) progEl.style.display = 'none';
              }
            } catch (err) {
              if (progEl) progEl.style.display = 'none';
              if (errorEl) {
                errorEl.textContent = 'Background removal failed: ' + (err.message || 'CORS or image error');
                errorEl.style.display = 'block';
              }
            }
          });
        }

        // Quick Pick from library item
        container.querySelectorAll('.lib-quick-item').forEach(itemEl => {
          itemEl.addEventListener('click', () => {
            const chosenUrl = itemEl.dataset.url;
            if (chosenUrl) {
              value = chosenUrl;
              onChange(value, { url: value, name: 'Library Asset', type: effectiveType });
              render();
            }
          });
        });

        if (chooseFileBtn && fileInput) {
          chooseFileBtn.addEventListener('click', (e) => {
            e.preventDefault();
            fileInput.click();
          });
        }

        // Paste from clipboard button
        if (pasteBtn && urlInput) {
          pasteBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
              if (navigator.clipboard && navigator.clipboard.readText) {
                const text = await navigator.clipboard.readText();
                if (text && text.trim()) {
                  urlInput.value = text.trim();
                  urlInput.dispatchEvent(new Event('input'));
                }
              }
            } catch (err) {
              urlInput.focus();
            }
          });
        }

        // Live URL preview
        if (urlInput && urlPreviewBox && urlPreviewMedia) {
          urlInput.addEventListener('input', () => {
            const text = urlInput.value.trim();
            if (text.startsWith('http://') || text.startsWith('https://') || text.startsWith('data:')) {
              urlPreviewBox.style.display = 'block';
              const isVid = text.match(/\.(mp4|webm|ogg)(\?.*)?$/i) || text.startsWith('data:video');
              if (isVid) {
                urlPreviewMedia.innerHTML = `<video src="${text}" controls playsinline style="max-height:160px;max-width:100%;border-radius:6px;background:#000;"></video>`;
              } else {
                urlPreviewMedia.innerHTML = `<img src="${text}" alt="Live Preview" style="max-height:160px;max-width:100%;border-radius:6px;object-fit:contain;" onerror="this.parentElement.innerHTML='<span style=\\'color:#ff8888;font-size:0.75rem;\\'>Invalid image URL</span>';">`;
              }
            } else {
              urlPreviewBox.style.display = 'none';
            }
          });
        }

        if (applyUrlBtn && urlInput) {
          applyUrlBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const urlVal = urlInput.value.trim();
            if (urlVal) {
              value = urlVal;
              onChange(value, { url: value, name: 'External Link', type: effectiveType });
              render();
            }
          });
          urlInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              applyUrlBtn.click();
            }
          });
        }

        replaceBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            value = '';
            render();
          });
        });

        removeBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            value = '';
            onChange('', null);
            render();
          });
        });

        if (copyUrlBtn) {
          copyUrlBtn.addEventListener('click', () => {
            if (value && navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(value);
              copyUrlBtn.innerHTML = '<i data-lucide="check"></i> Copied!';
              if (typeof lucide !== 'undefined') lucide.createIcons();
              setTimeout(() => {
                copyUrlBtn.innerHTML = '<i data-lucide="copy"></i> Copy Link';
                if (typeof lucide !== 'undefined') lucide.createIcons();
              }, 2000);
            }
          });
        }

        chooseLibBtns.forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            MediaManager.openLibraryPickerModal({
              filterType: effectiveType,
              onSelect: (selectedItem, maybeItemObj) => {
                const item = maybeItemObj || selectedItem;
                const chosenUrl = (selectedItem && typeof selectedItem === 'object' && selectedItem.url) 
                  ? selectedItem.url 
                  : (typeof selectedItem === 'string' ? selectedItem : (item && item.url ? item.url : ''));
                value = chosenUrl;
                onChange(value, item);
                render();
              }
            });
          });
        });

        if (fileInput) {
          fileInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
              handleUpload(e.target.files[0]);
            }
          });
        }

        // Drag & Drop
        if (dropzone) {
          ['dragenter', 'dragover'].forEach(name => {
            dropzone.addEventListener(name, (e) => {
              e.preventDefault();
              e.stopPropagation();
              dropzone.classList.add('drag-active');
            });
          });

          ['dragleave', 'drop'].forEach(name => {
            dropzone.addEventListener(name, (e) => {
              e.preventDefault();
              e.stopPropagation();
              dropzone.classList.remove('drag-active');
            });
          });

          dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('drag-active');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleUpload(e.dataTransfer.files[0]);
            }
          });
        }

        // Fullscreen Lightbox
        if (lightboxBtn) {
          lightboxBtn.addEventListener('click', () => {
            MediaManager.openLightbox(self.resolveUrl(value));
          });
        }
      }

      async function handleUpload(file) {
        const errorEl = container.querySelector(`#${pickerId}_error`);
        const progEl = container.querySelector(`#${pickerId}_progress`);
        const progFill = container.querySelector(`#${pickerId}_progfill`);
        const progText = container.querySelector(`#${pickerId}_progtext`);
        const progPct = container.querySelector(`#${pickerId}_progpct`);

        if (errorEl) errorEl.style.display = 'none';

        // Validation
        const val = MediaManager.validateFile(file, effectiveType);
        if (!val.valid) {
          if (errorEl) {
            errorEl.textContent = val.error;
            errorEl.style.display = 'block';
          }
          return;
        }

        if (progEl) progEl.style.display = 'block';

        try {
          const item = await MediaManager.uploadMedia(file, (pct, msg) => {
            if (progFill) progFill.style.width = pct + '%';
            if (progPct) progPct.textContent = pct + '%';
            if (progText) progText.textContent = msg;
          }, { removeBackground: removeBgEnabled });

          value = item.url;
          onChange(value, item);
          render();
        } catch (err) {
          if (progEl) progEl.style.display = 'none';
          if (errorEl) {
            errorEl.textContent = 'Upload failed: ' + (err.message || 'Unknown error');
            errorEl.style.display = 'block';
          }
        }
      }

      container.getValue = () => value;
      container.setValue = (newVal) => {
        value = newVal || '';
        render();
      };

      render();
      return container;
    },

    // ── Open Library Picker Modal ───────────────────────────────
    openLibraryPickerModal: function(opts = {}, maybeCb) {
      let filterType = 'any';
      let onSelect = () => {};

      if (typeof opts === 'string') {
        filterType = opts;
        onSelect = typeof maybeCb === 'function' ? maybeCb : () => {};
      } else if (opts && typeof opts === 'object') {
        filterType = opts.filterType || 'any';
        onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : () => {};
      }

      const modalId = 'mediaLibraryPickerModal';
      let existingModal = document.getElementById(modalId);
      if (existingModal) existingModal.remove();

      const modal = document.createElement('div');
      modal.id = modalId;
      modal.className = 'modal-overlay active';

      let items = this.getLibrary();
      if (filterType === 'image') items = items.filter(i => i.type === 'image');
      if (filterType === 'video') items = items.filter(i => i.type === 'video');

      let searchQuery = '';

      function getFilteredItems() {
        return items.filter(i => (i.name || '').toLowerCase().includes(searchQuery.toLowerCase()));
      }

      const self = this;
      function renderModalContent() {
        const displayItems = getFilteredItems();
        modal.innerHTML = `
          <div class="modal glass-card media-library-picker-dialog" style="max-width:850px;width:95%;">
            <div class="modal-header" style="display:flex;justify-content:space-between;align-items:center;padding-bottom:14px;border-bottom:1px solid var(--border-color);">
              <h3 style="margin:0;font-size:1.2rem;display:flex;align-items:center;gap:8px;">
                <i data-lucide="images"></i> Select from Media Library
              </h3>
              <button class="modal-close" id="mlpCloseBtn" aria-label="Close"><i data-lucide="x"></i></button>
            </div>

            <div class="picker-search-bar" style="margin:16px 0;display:flex;gap:12px;align-items:center;">
              <div style="position:relative;flex:1;">
                <i data-lucide="search" style="position:absolute;left:12px;top:10px;width:16px;height:16px;color:var(--text-muted);"></i>
                <input type="text" id="mlpSearch" placeholder="Search files by name..." value="${searchQuery}" 
                  style="width:100%;padding:8px 12px 8px 36px;border-radius:8px;background:var(--input-bg);border:1px solid var(--border-color);color:var(--text-primary);">
              </div>
              <button class="btn btn-primary btn-sm" id="mlpUploadNewBtn">
                <i data-lucide="plus" class="btn-icon"></i> Upload New
              </button>
            </div>

            <div class="picker-grid-container" style="max-height:420px;overflow-y:auto;padding-right:4px;">
              ${displayItems.length > 0 ? `
                <div class="media-library-grid">
                  ${displayItems.map(item => `
                    <div class="media-library-item-card" data-id="${item.id}" title="${item.name}">
                      <div class="ml-thumbnail-box">
                        ${item.type === 'video' ? `
                          <video src="${self.resolveUrl(item.url)}" muted preload="metadata"></video>
                          <span class="video-duration-tag"><i data-lucide="play" style="width:10px;height:10px;"></i> Video</span>
                        ` : `
                          <img src="${self.resolveUrl(item.url)}" alt="${item.name}" loading="lazy" onerror="this.onerror=null;this.src='${self.getFallbackImage(item.name)}';">
                        `}
                      </div>
                      <div class="ml-card-meta">
                        <span class="ml-card-name">${item.name}</span>
                        <span class="ml-card-size">${item.sizeFormatted || ''} ${item.dimensions ? '· ' + item.dimensions : ''}</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="empty-state" style="padding:40px 20px;text-align:center;">
                  <i data-lucide="folder-search" style="width:48px;height:48px;margin-bottom:12px;color:var(--text-muted);"></i>
                  <p style="color:var(--text-secondary);margin-bottom:8px;">No media files found matching your search</p>
                  <p style="font-size:0.85rem;color:var(--text-muted);">Click "Upload New" to add files to your library</p>
                </div>
              `}
            </div>
          </div>
        `;

        if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();

        // Bind search
        const searchInput = modal.querySelector('#mlpSearch');
        if (searchInput) {
          searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderModalContent();
            const reInput = modal.querySelector('#mlpSearch');
            if (reInput) {
              reInput.focus();
              reInput.setSelectionRange(searchQuery.length, searchQuery.length);
            }
          });
        }

        // Close
        const closeBtn = modal.querySelector('#mlpCloseBtn');
        if (closeBtn) closeBtn.onclick = () => modal.remove();

        // Card select
        modal.querySelectorAll('.media-library-item-card').forEach(card => {
          card.onclick = () => {
            const id = card.dataset.id;
            const chosen = items.find(i => String(i.id) === String(id));
            if (chosen) {
              modal.remove();
              // Pass url and chosen object
              onSelect(chosen.url, chosen);
            }
          };
        });

        // Upload New inside modal
        const uploadNewBtn = modal.querySelector('#mlpUploadNewBtn');
        if (uploadNewBtn) {
          uploadNewBtn.onclick = () => {
            const tempInput = document.createElement('input');
            tempInput.type = 'file';
            tempInput.accept = filterType === 'image' ? 'image/*' : (filterType === 'video' ? 'video/*' : 'image/*,video/*');
            tempInput.onchange = async (ev) => {
              if (ev.target.files && ev.target.files[0]) {
                try {
                  const uploaded = await self.uploadMedia(ev.target.files[0]);
                  modal.remove();
                  onSelect(uploaded.url, uploaded);
                } catch (e) {
                  alert('Upload failed: ' + e.message);
                }
              }
            };
            tempInput.click();
          };
        }
      }

      renderModalContent();
      document.body.appendChild(modal);
    },

    // ── Open Lightbox / Media Preview ───────────────────────────
    openLightbox: function(mediaUrl) {
      if (!mediaUrl) return;
      const isVideo = mediaUrl.match(/\.(mp4|webm)(\?.*)?$/i) || mediaUrl.startsWith('data:video');
      const box = document.createElement('div');
      box.className = 'modal-overlay active media-lightbox';
      box.style.zIndex = '99999';

      box.innerHTML = `
        <div class="lightbox-container" style="position:relative;max-width:90vw;max-height:90vh;display:flex;align-items:center;justify-content:center;">
          <button class="modal-close" style="position:absolute;top:-40px;right:0;color:#fff;background:none;border:none;font-size:24px;cursor:pointer;">
            <i data-lucide="x"></i>
          </button>
          ${isVideo ? `
            <video src="${mediaUrl}" controls autoplay playsinline style="max-width:100%;max-height:85vh;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,0.8);"></video>
          ` : `
            <img src="${mediaUrl}" alt="Full Preview" style="max-width:100%;max-height:85vh;object-fit:contain;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,0.8);">
          `}
        </div>
      `;

      box.onclick = (e) => {
        if (e.target === box || e.target.closest('.modal-close')) {
          box.remove();
        }
      };

      document.body.appendChild(box);
      if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
    },

    // ── Compatibility & Helper Methods for Admin & Public Site ──
    getAllMedia: function() {
      return getLocalMediaLibrary();
    },

    isMediaInUse: function(url, draftData, settingsData) {
      const usages = this.findUsages(url, draftData, settingsData);
      return {
        inUse: usages.length > 0,
        locations: usages.map(u => `${u.section}: ${u.target} (${u.role})`),
        usages: usages
      };
    },

    formatBytes: function(bytes) {
      return formatBytes(bytes);
    },

    uploadFiles: async function(fileList, onProgress) {
      const results = [];
      const files = Array.from(fileList || []);
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const item = await this.uploadMedia(f, (pct, status) => {
          if (onProgress) {
            const overall = Math.round(((i + pct / 100) / files.length) * 100);
            onProgress(overall, `[${i + 1}/${files.length}] ${f.name}: ${status}`);
          }
        });
        results.push(item);
      }
      return results;
    },

    getFallbackImage: function(title) {
      const safeTitle = (title || 'Project').replace(/[<>&"]/g, '');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="100%" height="100%">
        <defs>
          <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0a0a0a"/>
            <stop offset="55%" stop-color="#141416"/>
            <stop offset="100%" stop-color="#22100a"/>
          </linearGradient>
          <radialGradient id="r" cx="50%" cy="38%" r="52%">
            <stop offset="0%" stop-color="#ff5500" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#ff5500" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#g)"/>
        <rect width="100%" height="100%" fill="url(#r)"/>
        <circle cx="400" cy="180" r="46" fill="#ff5500" fill-opacity="0.14" stroke="#ff5500" stroke-width="2"/>
        <path d="M382 180 L418 180 M400 162 L400 198" stroke="#ff7a33" stroke-width="2.5" stroke-linecap="round"/>
        <text x="400" y="270" text-anchor="middle" font-family="'Plus Jakarta Sans', Outfit, sans-serif" font-weight="800" font-size="24" fill="#ffffff">${safeTitle}</text>
        <text x="400" y="300" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" fill="#a1a1aa" letter-spacing="1.5">EDITORIAL SHOWCASE</text>
      </svg>`;
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
  };

  // Enhance deleteMedia to accept either ID or URL
  const originalDeleteMedia = MediaManager.deleteMedia;
  MediaManager.deleteMedia = async function(urlOrId) {
    if (!urlOrId) return false;
    const lib = getLocalMediaLibrary();
    const item = lib.find(m => m.id === urlOrId || m.url === urlOrId || m.storagePath === urlOrId);
    if (item) {
      return originalDeleteMedia.call(this, item.id);
    }
    return originalDeleteMedia.call(this, urlOrId);
  };

  global.MediaManager = MediaManager;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MediaManager;
  }

})(typeof window !== 'undefined' ? window : this);

