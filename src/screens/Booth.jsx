import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import StarButton from '../components/StarButton.jsx';
import { useSite } from '../site.js';
import {
  art,
  loadArt,
  FILTERS,
  FRAMES,
  HOME,
  drawStrip,
  sample,
  renderFinalStrip,
  paintFrame,
  capturePhoto,
  loadFaceTracker,
  still,
  PX,
  PY,
  FW,
  FH,
  slotY,
  SLOT,
} from '../booth/engine.js';
import {
  move,
  free,
  drop,
  SNAPPY,
  BOUNCY,
  calm,
} from '../lib/waapi.js';
import {
  killBoothMotion,
  enterChooser,
  swapFrame,
  enterCam,
  liveIn,
  swapLook,
  enterCount,
  countPop,
  enterCheck,
  enterStrip,
  enterSave,
  popNote,
  enterCamOff,
} from '../lib/boothMotion.js';

const CREAM = '#FFF7F0';
const STICKER_SPOTS = [
  [34, 90],
  [196, 230],
  [34, 370],
  [196, 512],
  [114, 176],
  [114, 458],
];
const ICON_SVG_NONE = (
  <svg viewBox="0 0 46 46" aria-hidden="true">
    <circle cx="23" cy="23" r="12" fill="none" stroke="#9E1B46" strokeWidth="3" />
    <path d="M15 31L31 15" stroke="#9E1B46" strokeWidth="3" />
  </svg>
);
const ICON_SVG_GLOW = (
  <svg viewBox="0 0 46 46" aria-hidden="true">
    <circle cx="23" cy="23" r="17" fill="#F59BB8" />
    <path d="M23 10Q25 21 36 23Q25 25 23 36Q21 25 10 23Q21 21 23 10Z" fill={CREAM} />
  </svg>
);
const CROSS = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
const GRIP = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M8 16L16 8M10 8h6v6M14 16H8v-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function errorText(name) {
  if (name === 'Insecure') return 'This page needs its secure https link to use the camera.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.';
  if (name === 'NotReadableError' || name === 'AbortError')
    return 'Another app may be using the camera. Close it, then try again.';
  return 'Allow the camera for this site in your browser, then try again.';
}

const Booth = forwardRef(function Booth(_, ref) {
  const site = useSite();

  /* ---------- Screen refs ---------- */
  const camRef = useRef(null);
  const videoRef = useRef(null);
  const viewRef = useRef(null);
  const flashRef = useRef(null);
  const frameArtRef = useRef(null);
  const archRef = useRef(null);
  const frameNameRef = useRef(null);
  const framePickRef = useRef(null);
  const lookNameRef = useRef(null);
  const pillRef = useRef(null);
  const countRef = useRef(null);
  const checkBoxRef = useRef(null);
  const stripArtRef = useRef(null);
  const stripHintRef = useRef(null);
  const stickersRef = useRef(null);
  const finalStripRef = useRef(null);
  const offTextRef = useRef(null);
  const startCamRef = useRef(null);
  const tryCamRef = useRef(null);
  const boothScreenRef = useRef(null);
  const stripScreenRef = useRef(null);
  const stripBoxRef = useRef(null);
  const saveScreenRef = useRef(null);
  const saveNoteRef = useRef(null);
  const camoffScreenRef = useRef(null);
  const chosenRef = useRef(null);
  const stkEls = useRef({});
  const fingersRef = useRef(new Map());
  const gripRef = useRef(false);
  const gestureStartRef = useRef(null);

  /* ---------- Booth state ---------- */
  const [artLoaded, setArtLoaded] = useState(false);
  const [frameId, setFrameId] = useState(FRAMES[0].id);
  const [look, setLook] = useState('crown');
  const [shotNo, setShotNo] = useState(1);
  const [offText, setOffText] = useState('');
  const [saveNote, setSaveNote] = useState('');
  const [chosenId, setChosenId] = useState(null);
  const [, forceStickers] = useReducer(x => x + 1, 0);

  const frame = FRAMES.find(f => f.id === frameId) || FRAMES[0];
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const lookRef = useRef(look);
  lookRef.current = look;
  const artLoadedRef = useRef(artLoaded);
  artLoadedRef.current = artLoaded;
  const chosenStateRef = useRef(chosenId);
  chosenStateRef.current = chosenId;

  /* ---------- Mutable booth data ---------- */
  const frameIdRef = useRef(frameId);
  frameIdRef.current = frameId;
  const shotsRef = useRef([]);
  const stickersDataRef = useRef([]);
  const stickerIdRef = useRef(0);
  const atRef = useRef(0);
  const onlyRef = useRef(false);
  const stateRef = useRef('live');
  const streamRef = useRef(null);
  const turnIdRef = useRef(0);
  const askingRef = useRef(false);
  const pendingRef = useRef(null);
  const faceRef = useRef({ ...HOME });
  const goalRef = useRef({ ...HOME });
  const lostRef = useRef(0);
  const finderRef = useRef(null);
  const findingRef = useRef(null);
  const lastTimeRef = useRef(-1);
  const tickRef = useRef(0);
  const fileRef = useRef(null);
  const linkRef = useRef(null);
  const stackRef = useRef([]); // not used; kept for stable identity? (removed below)

  const inCam = () => site.activeName() === 'cam';

  const setChosen = id => {
    chosenRef.current = id;
    setChosenId(id);
  };

  /* ---------- Art, frames ---------- */
  useLayoutEffect(() => {
    if (!artLoaded) return;
    const canvas = frameArtRef.current;
    if (!canvas || !art.girl) return;
    const f = FRAMES.find(x => x.id === frameId) || FRAMES[0];
    drawStrip(canvas, f, f.try.map(sample), 3);
    archRef.current?.style.setProperty('--card', f.card);
  }, [frameId, artLoaded]);

  const pickFrame = (it, btn) => {
    if (it.id === frameIdRef.current) return;
    setFrameId(it.id);
    swapFrame(boothScreenRef.current, {
      canvas: frameArtRef.current,
      name: frameNameRef.current,
      btn,
      arch: archRef.current,
    });
  };

  /* ---------- Camera ---------- */
  const setCameraState = s => {
    stateRef.current = s;
    if (camRef.current) camRef.current.dataset.state = s;
  };

  const stopCamera = () => {
    turnIdRef.current++;
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const findFaces = () => {
    if (!findingRef.current) {
      findingRef.current = loadFaceTracker().then(tracker => {
        finderRef.current = tracker;
        if (!tracker) findingRef.current = null;
        return tracker;
      });
    }
  };

  const trackFace = () => {
    const video = videoRef.current;
    if (!video) return;
    const finder = finderRef.current;
    if (finder && ++tickRef.current % 2 === 0 && video.currentTime !== lastTimeRef.current) {
      lastTimeRef.current = video.currentTime;
      try {
        const found = finder.detect(video, performance.now());
        if (found) {
          goalRef.current = found;
          lostRef.current = 0;
        } else if (++lostRef.current > 25) {
          goalRef.current = { ...HOME };
        }
      } catch {
        finderRef.current = null;
        findingRef.current = null;
        goalRef.current = { ...HOME };
      }
    }
    const face = faceRef.current;
    const goal = goalRef.current;
    for (const i in face) if (typeof face[i] === 'number') face[i] += (goal[i] - face[i]) * 0.38;
    face.marks = goal.marks;
    face.outline = goal.outline;
    face.holes = goal.holes;
  };

  const loop = ms => {
    if (!streamRef.current || !inCam()) return;
    requestAnimationFrame(loop);
    const video = videoRef.current;
    const view = viewRef.current;
    if (!video || !view) return;
    if (stateRef.current === 'check' || video.readyState < 2) return;
    const size = Math.round(
      Math.min(view.clientWidth * Math.min(devicePixelRatio || 1, 2), 900),
    );
    if (!size) return;
    if (view.width !== size) view.width = view.height = size;
    trackFace();
    paintFrame(
      view.getContext('2d'),
      size,
      still ? 0 : ms / 1000,
      video,
      lookRef.current,
      faceRef.current,
    );
  };

  const live = () => {
    setCameraState('live');
    setShotNo(atRef.current + 1);
    const current = FILTERS.find(f => f[0] === lookRef.current);
    if (current && lookNameRef.current) lookNameRef.current.textContent = current[1];
  };

  const startCamera = async button => {
    if (askingRef.current) return;
    askingRef.current = true;
    const label = button ? button.textContent : '';
    const me = ++turnIdRef.current;
    const from = site.activeName();
    if (button) button.textContent = 'Opening the camera...';

    let s = null;
    let why = null;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw Object.assign(new Error('no camera here'), { name: 'Insecure' });
      }
      s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
      });
    } catch (e) {
      why = e?.name || 'Error';
    }
    if (button) button.textContent = label;
    askingRef.current = false;

    if (me !== turnIdRef.current || site.activeName() !== from) {
      if (s) s.getTracks().forEach(t => t.stop());
      return;
    }
    if (!s) {
      const msg = errorText(why);
      flushSync(() => setOffText(msg));
      if (from === 'camoff') {
        const node = offTextRef.current;
        node?.getAnimations().forEach(a => {
          try {
            a.cancel();
          } catch {
            /* noop */
          }
        });
        free(
          move(
            node,
            [{ transform: 'translateX(-9px)' }, { transform: 'none' }],
            [0.3, 0.25],
          ),
        );
      } else {
        killBoothMotion();
        site.show('camoff');
        enterCamOff(camoffScreenRef.current);
      }
      return;
    }

    streamRef.current = s;
    s.getVideoTracks()[0].addEventListener('ended', () => {
      if (streamRef.current === s && inCam()) {
        stopCamera();
        flushSync(() => setOffText('The camera stopped. Try again to keep going.'));
        killBoothMotion();
        site.show('camoff');
        enterCamOff(camoffScreenRef.current);
      }
    });
    const video = videoRef.current;
    video.srcObject = s;
    try {
      await video.play();
    } catch {
      /* plays once it can */
    }
    if (me !== turnIdRef.current) return;
    findFaces();
    faceRef.current = { ...HOME };
    goalRef.current = { ...HOME };
    lostRef.current = 0;
    lastTimeRef.current = -1;
    tickRef.current = 0;
    live();
    killBoothMotion();
    site.show('cam');
    enterCam(camRef.current);
    requestAnimationFrame(loop);
  };

  useEffect(() => {
    const onVis = () => {
      if (!document.hidden && streamRef.current && videoRef.current) {
        videoRef.current.play().catch(() => {});
      }
    };
    const onHide = () => stopCamera();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onHide);
    if (camRef.current) camRef.current.dataset.state = stateRef.current;
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', onHide);
      killBoothMotion();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Taking photos ---------- */
  const takePhoto = async () => {
    const video = videoRef.current;
    if (stateRef.current !== 'live' || !video || video.readyState < 2) return;
    const me = turnIdRef.current;
    setCameraState('count');
    enterCount(camRef.current);
    for (const n of [3, 2, 1]) {
      countPop(camRef.current, countRef.current, n);
      await new Promise(r => setTimeout(r, 1000));
      if (me !== turnIdRef.current || !inCam()) return;
    }
    const p = capturePhoto(video, lookRef.current, faceRef.current);
    pendingRef.current = p;
    const view = viewRef.current;
    if (view) {
      const vc = view.getContext('2d');
      vc.drawImage(p, 0, 0, view.width, view.height);
    }
    const flash = flashRef.current;
    if (flash) {
      flash.getAnimations().forEach(a => {
        try {
          a.cancel();
        } catch {
          /* noop */
        }
      });
      flash.animate(
        [
          { opacity: 0 },
          { opacity: 0.9, offset: 0.18 },
          { opacity: 0 },
        ],
        { duration: calm ? 1 : 420, easing: 'ease-out' },
      );
    }
    setCameraState('check');
    enterCheck(camRef.current);
  };

  const keepPhoto = () => {
    if (stateRef.current !== 'check') return;
    shotsRef.current[atRef.current] = pendingRef.current;
    if (onlyRef.current || atRef.current === 3) {
      onlyRef.current = false;
      stopCamera();
      decorate();
      return;
    }
    atRef.current++;
    live();
    liveIn(camRef.current);
    drop(pillRef.current);
    free(
      move(
        pillRef.current,
        [{ transform: 'scale(1.18)' }, { transform: 'none' }],
        BOUNCY,
      ),
    );
  };

  const retakePhoto = () => {
    if (stateRef.current !== 'check') return;
    live();
    liveIn(camRef.current);
  };

  /* ---------- Stickers & strip ---------- */
  const trayFor = f =>
    f.id === 'skull'
      ? [
          ['lily', 'Lily'],
          ['red2', 'Red Skullpanda, front'],
          ['hood2', 'Red Skullpanda in hood, front'],
          ['red', 'Red Skullpanda'],
          ['hood', 'Red Skullpanda in hood'],
          ['heart', 'Heart'],
        ]
      : [
          ['lily', 'Lily'],
          ['bunny', 'Happy bunny'],
          ['slice', 'Cake'],
          ['bunnylove', 'Heart eyes bunny'],
          ['petal', 'Petal'],
          ['heart', 'Heart'],
        ];

  const applySticker = s => {
    s.x = Math.max(8, Math.min(FW - 8, s.x));
    s.y = Math.max(8, Math.min(FH - 8, s.y));
    s.w = Math.max(24, Math.min(150, s.w));
    const el = stkEls.current[s.id];
    if (!el) return;
    el.style.left = `${(s.x / FW) * 100}%`;
    el.style.top = `${(s.y / FH) * 100}%`;
    el.style.width = `${(s.w / FW) * 100}%`;
    el.style.rotate = `${s.r}deg`;
  };

  const layerUnit = () => {
    const layer = stickersRef.current;
    const rect = layer?.getBoundingClientRect();
    return rect && rect.width ? rect.width / FW : 1;
  };
  const stickerMiddle = s => {
    const layer = stickersRef.current;
    const b = layer.getBoundingClientRect();
    const u = layerUnit();
    return { x: b.left + s.x * u, y: b.top + s.y * u };
  };

  const selectSticker = id => {
    if (id == null) {
      setChosen(null);
      return;
    }
    const list = stickersDataRef.current;
    const i = list.findIndex(s => s.id === id);
    if (i >= 0 && i !== list.length - 1) list.push(...list.splice(i, 1));
    setChosen(id);
    forceStickers();
  };

  const addSticker = (n, name) => {
    const list = stickersDataRef.current;
    const [x, y] = STICKER_SPOTS[list.length % STICKER_SPOTS.length];
    const s = { id: ++stickerIdRef.current, n, name, x, y, w: 56, r: 0 };
    list.push(s);
    selectSticker(s.id);
    requestAnimationFrame(() => {
      const el = stkEls.current[s.id];
      if (el) {
        free(
          move(
            el,
            [
              { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 },
              { transform: 'translate(-50%, -50%)', opacity: 1 },
            ],
            BOUNCY,
          ),
        );
      }
    });
  };

  const removeSticker = s => {
    const list = stickersDataRef.current;
    const i = list.indexOf(s);
    if (i >= 0) list.splice(i, 1);
    if (chosenRef.current === s.id) setChosen(null);
    const el = stkEls.current[s.id];
    if (!el) {
      forceStickers();
      return;
    }
    el.style.pointerEvents = 'none';
    const done = () => forceStickers();
    const a = move(
      el,
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 },
      ],
      SNAPPY,
    );
    a.finished.then(done, done);
  };

  const onStkDown = (e, s) => {
    if (e.target.closest('.stk-x')) return;
    e.preventDefault();
    e.stopPropagation();
    if (chosenRef.current !== s.id) selectSticker(s.id);
    gripRef.current = !!e.target.closest('.stk-g');
    fingersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    beginGesture(s);
  };

  const beginGesture = s => {
    const p = [...fingersRef.current.values()];
    if (!p.length) {
      gestureStartRef.current = null;
      return;
    }
    const m = stickerMiddle(s);
    if (gripRef.current && p[0]) {
      gestureStartRef.current = {
        d: Math.hypot(p[0].x - m.x, p[0].y - m.y),
        a: Math.atan2(p[0].y - m.y, p[0].x - m.x),
        w: s.w,
        r: s.r,
      };
    } else if (p[1]) {
      gestureStartRef.current = {
        d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
        a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x),
        w: s.w,
        r: s.r,
      };
    } else {
      gestureStartRef.current = {
        x: p[0].x,
        y: p[0].y,
        sx: s.x,
        sy: s.y,
      };
    }
  };

  const onStkMove = (e, s) => {
    if (!fingersRef.current.has(e.pointerId)) return;
    fingersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = [...fingersRef.current.values()];
    const start = gestureStartRef.current;
    if (!start) return;
    if (gripRef.current) {
      const m = stickerMiddle(s);
      s.w = (start.w * Math.hypot(p[0].x - m.x, p[0].y - m.y)) / Math.max(start.d, 8);
      s.r =
        start.r +
        ((Math.atan2(p[0].y - m.y, p[0].x - m.x) - start.a) * 180) / Math.PI;
    } else if (p[1]) {
      s.w = (start.w * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) / Math.max(start.d, 8);
      s.r =
        start.r +
        ((Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) - start.a) * 180) / Math.PI;
    } else {
      const u = layerUnit();
      s.x = start.sx + (p[0].x - start.x) / u;
      s.y = start.sy + (p[0].y - start.y) / u;
    }
    applySticker(s);
  };

  const onStkEnd = (e, s) => {
    fingersRef.current.delete(e.pointerId);
    if (!fingersRef.current.size) gripRef.current = false;
    beginGesture(s);
  };

  const onStkKey = (e, s) => {
    const k = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
    if (k) {
      e.preventDefault();
      s.x += k[0];
      s.y += k[1];
      applySticker(s);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeSticker(s);
    }
  };

  const decorate = () => {
    const f = frameRef.current;
    const canvas = stripArtRef.current;
    if (canvas) drawStrip(canvas, f, shotsRef.current, 3);
    setChosen(null);
    forceStickers();
    killBoothMotion();
    site.show('strip');
    enterStrip(stripScreenRef.current);
  };

  const retakeSlot = k => {
    if (chosenRef.current) {
      selectSticker(null);
      return;
    }
    atRef.current = k;
    onlyRef.current = true;
    startCamera(stripHintRef.current);
  };

  /* ---------- Save ---------- */
  // The resting box of the sticker strip, even while its entrance is playing.
  const stripBoxRect = () => {
    if (site.activeName() !== 'strip') return null;
    const sp = stripBoxRef.current?.parentElement?.getBoundingClientRect();
    if (!sp || !sp.width || !sp.height) return null;
    const h = sp.height;
    const w = h * (228 / 680);
    return { left: sp.left + (sp.width - w) / 2, top: sp.top, width: w, height: h };
  };

  const result = async () => {
    const from = stripBoxRect();
    fileRef.current = null;
    const c = renderFinalStrip(shotsRef.current, frameRef.current, stickersDataRef.current);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.93));
    if (linkRef.current) URL.revokeObjectURL(linkRef.current);
    const url = URL.createObjectURL(blob);
    linkRef.current = url;
    const img = finalStripRef.current;
    if (img) {
      img.src = url;
      try {
        await img.decode();
      } catch {
        /* shows when ready */
      }
    }
    fileRef.current = new File([blob], 'our-photo-strip.jpg', { type: 'image/jpeg' });
    setSaveNote('');
    killBoothMotion();
    site.show('save');
    enterSave(saveScreenRef.current, { from });
  };

  useEffect(() => {
    if (!saveNote) return;
    popNote(saveNoteRef.current);
  }, [saveNote]);

  const saveIt = async () => {
    const file = fileRef.current;
    if (!file) return;
    const touch =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
      } catch (e) {
        if (e.name !== 'AbortError') setSaveNote('Press and hold the picture to save it');
      }
      return;
    }
    const a = document.createElement('a');
    a.href = linkRef.current;
    a.download = file.name;
    document.body.append(a);
    a.click();
    a.remove();
    setSaveNote('Saved to your downloads');
  };

  /* ---------- Open the booth ---------- */
  const open = async button => {
    const label = button ? button.textContent : '';
    const from = button?.getBoundingClientRect?.() || null;
    if (button) button.disabled = true;
    try {
      await loadArt();
    } catch {
      if (button) {
        button.textContent = 'Try again';
        button.disabled = false;
      }
      return;
    }
    if (button) {
      button.textContent = label;
      button.disabled = false;
    }
    if (!artLoadedRef.current) {
      flushSync(() => setArtLoaded(true));
    }
    if (!(history.state && history.state.deep)) history.pushState({ deep: 1 }, '');
    if (shotsRef.current.filter(Boolean).length === 4) {
      result();
      return;
    }
    killBoothMotion();
    site.show('booth');
    enterChooser(boothScreenRef.current, { from });
  };

  const startFresh = () => {
    shotsRef.current = [];
    stickersDataRef.current = [];
    atRef.current = 0;
    onlyRef.current = false;
    setChosen(null);
    forceStickers();
    startCamera(startCamRef.current);
  };

  const again4 = button => {
    const from = button?.getBoundingClientRect?.() || null;
    shotsRef.current = [];
    stickersDataRef.current = [];
    atRef.current = 0;
    onlyRef.current = false;
    setChosen(null);
    forceStickers();
    killBoothMotion();
    site.show('booth');
    enterChooser(boothScreenRef.current, { from });
  };

  useImperativeHandle(ref, () => ({
    open,
    onLeave: () => {
      if (
        onlyRef.current &&
        (site.activeName() === 'cam' || site.activeName() === 'camoff')
      ) {
        onlyRef.current = false;
        stopCamera();
        decorate();
        return true;
      }
      return false;
    },
    onHome: () => {
      onlyRef.current = false;
      killBoothMotion();
      stopCamera();
    },
  }));

  /* ---------- Render ---------- */
  const tray = trayFor(frame);

  return (
    <>
      <section className="screen booth" id="booth" aria-label="Choose a frame" hidden ref={boothScreenRef}>
        <div className="bg" />
        <h2>Choose a frame</h2>
        <div className="arch" ref={archRef} style={{ '--card': frame.card }}>
          <canvas
            id="frameArt"
            ref={frameArtRef}
            role="img"
            aria-label="Photo strip with sample photos"
          />
          <i className="booth-glare" aria-hidden="true" />
        </div>
        <p className="pick-name" id="frameName" ref={frameNameRef} aria-live="polite">
          {frame.name}
        </p>
        <div className="picks" id="framePick" ref={framePickRef}>
          {FRAMES.map(it => (
            <button
              key={it.id}
              className="pick"
              data-id={it.id}
              aria-label={it.name}
              aria-pressed={frameId === it.id}
              onClick={e => pickFrame(it, e.currentTarget)}
            >
              {artLoaded && art[it.icon] ? <img src={art[it.icon].src} alt="" draggable={false} /> : null}
            </button>
          ))}
        </div>
        <button className="btn" id="startCam" ref={startCamRef} onClick={startFresh}>
          Start the camera
        </button>
        <div className="booth-ambient" aria-hidden="true" />
      </section>

      <section className="screen booth" id="cam" aria-label="Camera" hidden ref={camRef}>
        <div className="bg" />
        <p className="pill" id="pill" ref={pillRef}>
          Photo <b id="shotNo">{shotNo}</b> of 4
        </p>
        <div className="view">
          <video id="video" ref={videoRef} playsInline muted aria-hidden="true" />
          <canvas id="view" ref={viewRef} role="img" aria-label="Your camera" />
          <i className="view-ring" aria-hidden="true" />
          <i className="view-sweep" aria-hidden="true" />
          <div id="flash" ref={flashRef} />
        </div>
        <div className="panel only-live">
          <p className="pick-name" id="lookName" ref={lookNameRef} aria-live="polite">
            {FILTERS.find(f => f[0] === look)?.[1]}
          </p>
          <div className="picks small" id="lookPick">
            {FILTERS.map(([id, name, icon]) => (
              <button
                key={id}
                className="pick"
                data-id={id}
                aria-label={name}
                aria-pressed={look === id}
                onClick={e => {
                  lookRef.current = id;
                  setLook(id);
                  swapLook(camRef.current, {
                    btn: e.currentTarget,
                    name: lookNameRef.current,
                    canvas: viewRef.current,
                  });
                }}
              >
                {icon ? (
                  artLoaded && art[icon] ? (
                    <img src={art[icon].src} alt="" draggable={false} />
                  ) : null
                ) : id === 'none' ? (
                  ICON_SVG_NONE
                ) : (
                  ICON_SVG_GLOW
                )}
              </button>
            ))}
          </div>
          <button className="shutter" id="shutter" aria-label="Take photo" onClick={takePhoto} />
        </div>
        <div className="panel only-count">
          <p className="count-no" id="countNo" ref={countRef} aria-live="assertive" />
          <p className="pick-name">Look at the camera</p>
        </div>
        <div className="panel only-check" id="checkBox" ref={checkBoxRef}>
          <p className="pick-name">Do you like this one?</p>
          <button className="btn" id="keep" onClick={keepPhoto}>
            Keep this photo
          </button>
          <button className="btn line" id="retake" onClick={retakePhoto}>
            Retake it
          </button>
        </div>
      </section>

      <section
        className="screen booth"
        id="strip"
        aria-label="Add stickers"
        hidden
        ref={stripScreenRef}
        onPointerDown={e => {
          if (chosenRef.current && !e.target.closest('.stk, button')) selectSticker(null);
        }}
      >
        <div className="bg" />
        <h2>Add stickers</h2>
        <div className="strip-space">
          <div className="strip-box" ref={stripBoxRef}>
            <canvas
              id="stripArt"
              ref={stripArtRef}
              role="img"
              aria-label="Your photo strip"
            />
            <div id="slots">
              {[0, 1, 2, 3].map(k => (
                <button
                  key={k}
                  className="slot"
                  aria-label={`Retake photo ${k + 1}`}
                  onClick={() => retakeSlot(k)}
                  style={{
                    left: `${((PX + 14) / FW) * 100}%`,
                    top: `${((PY + slotY(k)) / FH) * 100}%`,
                    width: `${(SLOT / FW) * 100}%`,
                    height: `${(SLOT / FH) * 100}%`,
                  }}
                />
              ))}
            </div>
            <div id="stickers" ref={stickersRef}>
              {stickersDataRef.current.map(s => (
                <div
                  key={s.id}
                  className={`stk${chosenId === s.id ? ' on' : ''}`}
                  ref={el => {
                    if (el) stkEls.current[s.id] = el;
                    else delete stkEls.current[s.id];
                  }}
                  tabIndex={0}
                  style={{
                    left: `${(s.x / FW) * 100}%`,
                    top: `${(s.y / FH) * 100}%`,
                    width: `${(s.w / FW) * 100}%`,
                    rotate: `${s.r}deg`,
                  }}
                  onPointerDown={e => onStkDown(e, s)}
                  onPointerMove={e => onStkMove(e, s)}
                  onPointerUp={e => onStkEnd(e, s)}
                  onPointerCancel={e => onStkEnd(e, s)}
                  onKeyDown={e => onStkKey(e, s)}
                >
                  {artLoaded && art[s.n] ? (
                    <img src={art[s.n].src} alt={`${s.name} sticker`} draggable={false} />
                  ) : null}
                  <button
                    className="stk-x"
                    aria-label="Remove this sticker"
                    onClick={e => {
                      e.stopPropagation();
                      removeSticker(s);
                    }}
                  >
                    {CROSS}
                  </button>
                  <span className="stk-g" aria-hidden="true">
                    {GRIP}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="tray" id="tray">
          {artLoaded &&
            tray.map(([n, name]) => (
              <button
                key={n}
                className="tray-pick"
                aria-label={`Add sticker: ${name}`}
                onClick={() => addSticker(n, name)}
              >
                {art[n] ? <img src={art[n].src} alt="" draggable={false} /> : null}
              </button>
            ))}
        </div>
        <p className="hint" id="stripHint" ref={stripHintRef}>
          {chosenId ? 'Drag to move it, pull the corner to resize' : 'Tap a photo to retake it'}
        </p>
        <button className="btn" id="stripDone" onClick={result}>
          Done
        </button>
        <div className="booth-ambient" aria-hidden="true" />
      </section>

      <section className="screen booth" id="save" aria-label="Your photo strip" hidden ref={saveScreenRef}>
        <div className="bg" />
        <h2>Your photo strip</h2>
        <div className="strip-space">
          <img id="finalStrip" ref={finalStripRef} alt="Your finished photo strip" />
          <i className="strip-shine" aria-hidden="true" />
        </div>
        <p className="save-note" id="saveNote" ref={saveNoteRef} aria-live="polite">
          {saveNote}
        </p>
        <StarButton className="btn" id="saveIt" onClick={saveIt}>
          Save to my phone
        </StarButton>
        <button className="btn line" id="again4" onClick={e => again4(e.currentTarget)}>
          Retake all photos
        </button>
        <button className="link" id="editStrip" onClick={decorate}>
          Change the stickers
        </button>
        <div className="booth-ambient" aria-hidden="true" />
      </section>

      <section className="screen booth" id="camoff" aria-label="The camera is off" hidden ref={camoffScreenRef}>
        <div className="bg" />
        <img className="off-bunny" src="assets/bunny-shy.webp" alt="" draggable={false} />
        <h2>The camera is off</h2>
        <p className="off-text" id="offText" ref={offTextRef}>
          {offText}
        </p>
        <button className="btn" id="tryCam" ref={tryCamRef} onClick={() => startCamera(tryCamRef.current)}>
          Try again
        </button>
        <button className="btn line done" onClick={site.done}>
          Back to all envelopes
        </button>
      </section>
    </>
  );
});

export default Booth;
