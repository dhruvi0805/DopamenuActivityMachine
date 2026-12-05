import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

const moodOptions = [
  ["Creative", "brush"], ["Playful", "smile"], ["Relaxed", "leaf"], ["Active", "bolt"],
  ["Focused", "target"], ["Social", "people"], ["Adventurous", "compass"], ["Curious", "search"],
] as const;
const times = ["Under 30 min", "30 min–1 hr", "1–2 hours", "2+ hours", "No limit"];
const budgets = ["Free", "$1–$10", "$10–$30", "$30–$50", "$50+"];
const distances = ["0–1 mile", "1–3 miles", "3–5 miles", "5–10 miles", "Anywhere"];
const steps = [
  { label: "Mood", title: "What’s your mood?", currency: "Mood coins", tip: "Write how you’re feeling, choose a mood below, or do both.", icon: "smile" },
  { label: "Time", title: "How much time do you have?", currency: "Time coins", tip: "Make room for a quick break or a longer outing.", icon: "clock" },
  { label: "Budget", title: "What’s your budget?", currency: "Budget bills", tip: "Choose what you feel comfortable spending.", icon: "bill" },
  { label: "Distance", title: "How far will you go?", currency: "Distance tokens", tip: "Slide the pin to the farthest you’d like to travel.", icon: "pin" },
] as const;

type Preferences = { moods: string[]; moodNote: string; time: number; budget: number; distance: number };
type Stage = "wizard" | "edit" | "loading" | "browse" | "dispensing" | "receipt";
const initial: Preferences = { moods: [], moodNote: "", time: 2, budget: 2, distance: 2 };
const sorts = ["Best match", "Price", "Time", "Distance"] as const;
type Sort = typeof sorts[number];

const activities = [
  { id: 1, name: "Paint & Sip", description: "Make a tiny masterpiece with a drink in hand.", benefit: "Playing with color gives you a hands-on outlet. A shared painting prompt makes it easy to chat without needing to fill every silence.", time: 105, price: 28, distance: 1.8, location: "The Color Room", moods: ["Creative", "Social", "Playful"], icon: "brush", style: "coral" },
  { id: 2, name: "Park Picnic", description: "Grab a blanket and unplug under the trees.", benefit: "A snack outdoors gives you a low-pressure way to slow down, look around, or catch up with a friend.", time: 60, price: 0, distance: 0.7, location: "Willow Park", moods: ["Relaxed", "Social", "Curious"], icon: "leaf", style: "mint" },
  { id: 3, name: "Mini Golf", description: "Try eighteen delightfully weird holes after dark.", benefit: "Walking between holes gives restless energy somewhere to go, and the silly obstacles make it easy to laugh off a missed shot.", time: 90, price: 14, distance: 3.2, location: "Moonshot Mini Golf", moods: ["Playful", "Social", "Active"], icon: "flag", style: "lavender" },
  { id: 4, name: "Café Hop", description: "Try two new drinks and find the coziest corner.", benefit: "Trying a new drink offers a small change of scenery at your own pace. Comparing favorites gives you something easy to talk about if you bring company.", time: 120, price: 18, distance: 1.2, location: "Old Market District", moods: ["Curious", "Relaxed", "Social"], icon: "cup", style: "peach" },
  { id: 5, name: "Bowling Night", description: "Chase strikes and a little friendly rivalry.", benefit: "Taking turns keeps you moving and gives the group a reason to cheer for each other, gutter balls included.", time: 120, price: 22, distance: 4.4, location: "Lucky Lanes", moods: ["Playful", "Active", "Social"], icon: "target", style: "cobalt" },
  { id: 6, name: "Museum Dash", description: "Pick one gallery and find your favorite oddity.", benefit: "One gallery is a manageable place to follow a curiosity, spend time with a single work, and come away with a fresh idea.", time: 75, price: 12, distance: 2.6, location: "City Arts Museum", moods: ["Curious", "Focused", "Creative"], icon: "museum", style: "marigold" },
  { id: 7, name: "Game Night", description: "Learn a new tabletop game with good company.", benefit: "A tabletop game gives everyone something fun to focus on and a built-in way to connect, even if you don’t know the group well.", time: 150, price: 7, distance: 2.1, location: "Meeple House", moods: ["Playful", "Focused", "Social"], icon: "dice", style: "berry" },
  { id: 8, name: "Pottery Lab", description: "Shape and glaze a cup of your own.", benefit: "Shaping clay lets you focus on one tactile task and try out ideas with your hands. There’s no need to make a perfect cup.", time: 135, price: 42, distance: 5.7, location: "Soft Earth Studio", moods: ["Creative", "Focused", "Curious"], icon: "cup", style: "terracotta" },
  { id: 9, name: "Photo Walk", description: "Find a different angle on the streets you know.", benefit: "A short walk gets you moving, and looking for photos turns familiar streets into a creative scavenger hunt.", time: 25, price: 0, distance: 0.5, location: "Maple Street", moods: ["Creative", "Curious", "Active"], icon: "camera", style: "sky" },
  { id: 10, name: "Tea Break", description: "Take your time with a quiet cup of sencha.", benefit: "Pausing for a warm drink gives you one simple thing to pay attention to: how it smells, how it tastes, and which sip you like best.", time: 20, price: 6, distance: 0.8, location: "The Little Tea Room", moods: ["Relaxed", "Focused", "Curious"], icon: "cup", style: "matcha" },
  { id: 11, name: "Trail Escape", description: "Follow a forest trail to a lookout over the valley.", benefit: "The trail gives you room to stretch your legs and a new place to explore. The lookout is a natural spot to stop and catch your breath.", time: 180, price: 0, distance: 12, location: "Fern Ridge Trail", moods: ["Active", "Adventurous", "Relaxed"], icon: "compass", style: "teal" },
  { id: 12, name: "Climb Session", description: "Try a beginner bouldering session with shoe rental.", benefit: "An easy route is both a physical challenge and a small puzzle. You can focus on the next move rather than the whole climb.", time: 85, price: 54, distance: 4.8, location: "Boulder House", moods: ["Active", "Adventurous", "Focused"], icon: "bolt", style: "tangerine" },
];
type Activity = typeof activities[number];
type Purchase = { activity: Activity; issuedAt: Date; moods: string[] };

const moodCues = {
  Creative: /\b(?:creativ\w*|inspir\w*|art|craft\w*|draw\w*|paint\w*|make something)\b/i,
  Playful: /\b(?:play\w*|fun|laugh\w*|silly|game\w*|bored|cheer up)\b/i,
  Relaxed: /\b(?:relax\w*|calm|chill|stress\w*|anxious|overwhelm\w*|tired|drained|quiet|unwind|low energy|slow down)\b/i,
  Active: /\b(?:active|energetic|restless|move|moving|exercise|walk\w*|workout)\b/i,
  Focused: /\b(?:focus\w*|concentrat\w*|mindful\w*|distract\w*|clear my head)\b/i,
  Social: /\b(?:social\w*|lonely|compan\w*|friends?|meet people|connect)\b/i,
  Adventurous: /\b(?:adventur\w*|outside|outdoor\w*|hik\w*|explor\w*|change of scenery)\b/i,
  Curious: /\b(?:curious|learn\w*|discover\w*|something new|something different|bored)\b/i,
};

function moodTags(prefs: Preferences) {
  const note = prefs.moodNote.replace(/\b(?:not|never)\s+(?:(?:very|really|feeling)\s+)*\w+/gi, "");
  return moodOptions.map(([label]) => label).filter(label => prefs.moods.includes(label) || moodCues[label].test(note));
}

const paths: Record<string, ReactNode> = {
  machine: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M14 3v18M7 7h4m-4 4h4m-4 6h4m6-9v2m0 3v1" /></>,
  smile: <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 13.5a4 4 0 0 0 7 0M9 9.5h.01m6 0h.01" /></>,
  brush: <><path d="m13 13 6.5-7.5a1.4 1.4 0 0 0-2-2L10 10m0 0 3 3m-3-3-1.5 1.5m4.5 1.5-1.5 1.5M11.5 14.5c-.2 3.8-2.6 5-7.5 5 1.7-1.4 1-3.1 2-4.7 1-1.8 3.8-2.1 5.5-.3Z" /></>,
  leaf: <><path d="M20 4c-9 0-14 4-14 10a4 4 0 0 0 4 4c6 0 10-5 10-14ZM4 20 14 10" /></>,
  bolt: <path d="m13 2-8 12h6l-1 8 9-12h-6l1-8Z" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v1" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4.5 4.5" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></>,
  bill: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 9v6m12-6v6" /></>,
  pin: <><path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  bookmark: <path d="M6 4h12v16l-6-4-6 4V4Z" />,
  history: <><path d="M4 12a8 8 0 1 0 1-4m-1-4v5h5m3-2v5l3 2" /></>,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6-6-6 6 6 6" />,
  down: <path d="M12 4v15m-6-6 6 6 6-6" />,
  expand: <path d="M14 4h6v6m0-6-6 6M10 20H4v-6m0 6 6-6" />,
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  sliders: <><path d="M4 7h5m4 0h7M4 12h10m4 0h2M4 17h3m4 0h9" /><circle cx="11" cy="7" r="2" /><circle cx="16" cy="12" r="2" /><circle cx="9" cy="17" r="2" /></>,
  flag: <path d="M6 21V4l13 2-4 4 4 4-13-2" />,
  cup: <><path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 10h2a2 2 0 0 1 0 4h-2M8 6V3m4 3V3" /></>,
  museum: <path d="m3 9 9-5 9 5H3Zm2 11h14M7 12v5m5-5v5m5-5v5" />,
  dice: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 8h.01m8 0h.01m-4 4h.01m-4 4h.01m8 0h.01" /></>,
  camera: <><path d="M4 7h4l2-3h4l2 3h4v12H4Z" /><circle cx="12" cy="13" r="3" /></>,
};

function Icon({ name }: { name: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

function formatTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return [hours && `${hours} hr`, remaining && `${remaining} min`].filter(Boolean).join(" ");
}

function priceLabel(price: number) {
  return price === 0 ? "Free" : `$${price}`;
}

const receiptPrice = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const receiptDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function matchActivity(activity: Activity, prefs: Preferences, moods: string[]) {
  const moodCount = activity.moods.filter(mood => moods.includes(mood)).length;
  const timeFits = [
    activity.time < 30, activity.time >= 30 && activity.time <= 60,
    activity.time > 60 && activity.time <= 120, activity.time > 120, true,
  ][prefs.time];
  const budgetFits = [
    activity.price === 0, activity.price > 0 && activity.price <= 10,
    activity.price >= 10 && activity.price <= 30, activity.price >= 30 && activity.price <= 50, activity.price >= 50,
  ][prefs.budget];
  const distanceFits = activity.distance <= [1, 3, 5, 10, Infinity][prefs.distance];
  const moodFits = !moods.length || moodCount > 0;
  return {
    fits: moodFits && timeFits && budgetFits && distanceFits,
    score: Number(moodFits) + Number(timeFits) + Number(budgetFits) + Number(distanceFits) + moodCount / 10,
  };
}

function Package({ activity }: { activity: Activity }) {
  return <span className={`package ${activity.style}`}>
    <span className="pack-brand">DOPAMENU</span>
    <span className="pack-art"><Icon name={activity.icon} /></span>
    <strong>{activity.name}</strong>
  </span>;
}

function Dialog({ children, onClose, label, kind }: { children: ReactNode; onClose: () => void; label: string; kind?: string }) {
  const element = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = element.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return <dialog className={`dialog ${kind ?? ""}`} ref={element} aria-label={label}
    onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-inner">
      <button className="close button-icon" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      {children}
    </div>
  </dialog>;
}

function ActivityStats({ activity }: { activity: Activity }) {
  return <dl className="activity-stats">
    <div><dt>Duration</dt><dd>{formatTime(activity.time)}</dd></div>
    <div><dt>Est. cost</dt><dd>{priceLabel(activity.price)}</dd></div>
    <div><dt>Distance</dt><dd>{activity.distance} mi</dd></div>
  </dl>;
}

export default function App() {
  const [stage, setStage] = useState<Stage>("wizard");
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Preferences>(initial);
  const [preferences, setPreferences] = useState<Preferences>(initial);
  const [sort, setSort] = useState<Sort>("Best match");
  const [onlyMatches, setOnlyMatches] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [detail, setDetail] = useState<Activity | null>(null);
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [history, setHistory] = useState<number[]>([]);
  const [drawer, setDrawer] = useState<"menu" | "saved" | "history" | null>(null);
  const [loadMessage, setLoadMessage] = useState(0);
  const [dropping, setDropping] = useState<{ x: number; y: number; endX: number; endY: number; width: number; height: number } | null>(null);
  const screenTitle = useRef<HTMLHeadingElement>(null);
  const touchButton = useRef<HTMLButtonElement>(null);
  const cabinet = useRef<HTMLDivElement>(null);
  const collection = useRef<HTMLButtonElement>(null);
  const focusDestination = useRef(false);
  const chosen = purchase?.activity;
  const closeup = stage === "wizard" || stage === "edit";
  const stocked = stage === "browse" || stage === "dispensing" || stage === "receipt";
  const busy = stage === "loading" || stage === "dispensing";

  useEffect(() => {
    if (stage !== "loading") return;
    const next = window.setTimeout(() => setLoadMessage(1), 660);
    const done = window.setTimeout(() => setStage("browse"), 1400);
    return () => { clearTimeout(next); clearTimeout(done); };
  }, [stage]);

  useEffect(() => {
    if (stage !== "dispensing" || !chosen) return;
    const done = window.setTimeout(() => {
      setHistory(current => [chosen.id, ...current.filter(id => id !== chosen.id)]);
      setDropping(null);
      setStage("receipt");
      setShowReceipt(true);
    }, 950);
    return () => clearTimeout(done);
  }, [stage, chosen]);

  useEffect(() => {
    if (!focusDestination.current) return;
    if (closeup) {
      screenTitle.current?.focus({ preventScroll: true });
      focusDestination.current = false;
    } else if (stage === "browse") {
      touchButton.current?.focus({ preventScroll: true });
      focusDestination.current = false;
    }
  }, [stage, step, closeup]);

  const appliedMoods = useMemo(() => moodTags(preferences), [preferences]);
  const ranked = useMemo(() => activities
    .filter(activity => !onlyMatches || matchActivity(activity, preferences, appliedMoods).fits)
    .sort((a, b) => {
      if (sort === "Price") return a.price - b.price;
      if (sort === "Time") return a.time - b.time;
      if (sort === "Distance") return a.distance - b.distance;
      return matchActivity(b, preferences, appliedMoods).score - matchActivity(a, preferences, appliedMoods).score;
    }), [preferences, appliedMoods, sort, onlyMatches]);
  const inspected = ranked.find(activity => activity.id === hovered) ?? ranked[0];
  const drawerActivities = (drawer === "saved" ? saved : drawer === "history" ? history : []).flatMap(id => activities.filter(item => item.id === id));
  const currency = closeup ? draft : preferences;
  const moodSelection = [draft.moodNote.trim() && "Note added", draft.moods.length > 0 && `${draft.moods.length} selected`].filter(Boolean).join(" · ");
  const receiptMatches = purchase?.activity.moods.filter(mood => purchase.moods.includes(mood)) ?? [];

  const goToStep = (index: number) => {
    focusDestination.current = true;
    setStep(index);
  };

  const startOver = () => {
    focusDestination.current = true;
    setDraft(initial);
    setStep(0);
    setPurchase(null);
    setDropping(null);
    setShowReceipt(false);
    setDetail(null);
    setDrawer(null);
    setStage("wizard");
  };

  const edit = () => {
    focusDestination.current = true;
    setDraft(preferences);
    setStage("edit");
  };

  const activate = () => {
    focusDestination.current = true;
    setPreferences(draft);
    setPurchase(null);
    setHovered(null);
    setLoadMessage(0);
    setStage("loading");
  };

  const dispense = (activity: Activity) => {
    const body = cabinet.current?.getBoundingClientRect();
    const pack = cabinet.current?.querySelector(`[data-package="${activity.id}"] .package`)?.getBoundingClientRect();
    const slot = collection.current?.getBoundingClientRect();
    if (body && pack && slot) {
      setDropping({
        x: pack.left - body.left, y: pack.top - body.top, width: pack.width, height: pack.height,
        endX: slot.left + slot.width / 2 - pack.left - pack.width / 2,
        endY: slot.top + slot.height / 2 - pack.top - pack.height / 2,
      });
    }
    setPurchase({ activity, issuedAt: new Date(), moods: appliedMoods });
    setDetail(null);
    setStage("dispensing");
  };

  const toggleSaved = (id: number) => {
    setSaved(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  };

  const moodMatch = (activity: Activity) => {
    const matches = activity.moods.filter(mood => appliedMoods.includes(mood));
    return matches.length ? `Mood match: ${matches.join(" + ")}.` : "A little something different to try.";
  };

  function preferenceControl(index: number) {
    if (index === 3) return <div className="distance-control">
      <output htmlFor="distance">{distances[draft.distance]}</output>
      <input id="distance" type="range" min={0} max={4} step={1} value={draft.distance} aria-label="Travel distance" aria-valuetext={distances[draft.distance]}
        style={{ "--progress": `${draft.distance * 25}%` } as CSSProperties}
        onChange={event => setDraft({ ...draft, distance: Number(event.target.value) })} />
      <div className="distance-labels">
        {distances.map((label, i) => <button key={label} aria-pressed={draft.distance === i} onClick={() => setDraft({ ...draft, distance: i })}>{label}</button>)}
      </div>
    </div>;
    if (index === 0) return <div className="mood-control">
      <label className="mood-note">
        <span>In your own words <small>Optional</small></span>
        <textarea rows={2} maxLength={500} placeholder="I’m restless and want to get outside…"
          value={draft.moodNote} onChange={event => setDraft({ ...draft, moodNote: event.target.value })} />
      </label>
      <div className="mood-choices">
        <span className="mood-choices-label">Pick any that fit</span>
        <div className="options mood-options" role="group" aria-label="Mood choices">
          {moodOptions.map(([label, icon]) => {
            const selected = draft.moods.includes(label);
            return <button key={label} aria-pressed={selected}
              onClick={() => setDraft({ ...draft, moods: selected ? draft.moods.filter(mood => mood !== label) : [...draft.moods, label] })}>
              <Icon name={icon} /><span>{label}</span>
            </button>;
          })}
        </div>
      </div>
    </div>;
    const kind = index === 1 ? "time" : "budget";
    return <div className="options single-options">
      {(index === 1 ? times : budgets).map((label, i) => <button key={label} aria-pressed={draft[kind] === i}
        onClick={() => setDraft({ ...draft, [kind]: i })}><Icon name={steps[index].icon} /><span>{label}</span></button>)}
    </div>;
  }

  return <main className="app">
    <section className="station" aria-label="Dopamenu activity vending machine">
        <div className={`viewport ${closeup ? "is-close" : ""} ${stage === "loading" ? "is-stocking" : ""}`}>
          <div className="viewport-grid" />
          {!closeup && <div className="filters" role="group" aria-label="Shelf filters and machine controls">
            <label className="sort-control">
              <span className="micro"><Icon name="sliders" /> Sort by</span>
              <select value={sort} disabled={busy} onChange={event => { setSort(event.target.value as Sort); setHovered(null); }}>
                {sorts.map(item => <option key={item}>{item}</option>)}
              </select>
            </label>
            <button className="match-filter" aria-pressed={onlyMatches} disabled={busy}
              onClick={() => { setOnlyMatches(!onlyMatches); setHovered(null); }}><span><Icon name="check" /></span> Matches only</button>
            <button className="machine-menu" aria-label="Machine menu" aria-haspopup="dialog" disabled={stage === "dispensing"}
              onClick={() => setDrawer("menu")}><Icon name="more" /></button>
          </div>}
          <div ref={cabinet} className="cabinet">
            <div className="cabinet-name"><Icon name="machine" /><span>DOPAMENU<small>ACTIVITY VENDING CO.</small></span></div>
            <div className="bay-label micro"><span><i /> FRESH PICKS</span><span>{stocked ? String(ranked.length).padStart(2, "0") : "—"} IN STOCK</span></div>
            <div className="glass">
              <div className="shelves" aria-label={stocked ? "Activity packages" : undefined} aria-hidden={!stocked}>
                {Array.from({ length: 12 }, (_, index) => {
                  const item = ranked[index];
                  return <div className="shelf-slot" key={index}>
                    <span className="coil" aria-hidden="true" />
                    {stocked && item
                      ? <button className={`shelf-pick ${stage === "dispensing" && chosen?.id === item.id ? "is-dropping" : ""}`} data-package={item.id}
                          disabled={busy} aria-label={`View ${item.name}, ${priceLabel(item.price)}`}
                          onMouseEnter={() => setHovered(item.id)} onFocus={() => setHovered(item.id)}
                          onClick={() => { setHovered(item.id); setDetail(item); }}><Package activity={item} /></button>
                      : <span aria-hidden="true" className="empty-pack" />}
                    <span className="shelf-edge"><span>{String.fromCharCode(65 + Math.floor(index / 4))}{index % 4 + 1}</span><span>{stocked && item ? priceLabel(item.price) : "—"}</span></span>
                  </div>;
                })}
              </div>
              {!ranked.length && stocked && <div className="glass-message">No exact matches.<br /><button onClick={() => setOnlyMatches(false)}>Show all picks <Icon name="arrow" /></button></div>}
              {stage === "loading" && <div className="glass-message micro" role="status">{loadMessage ? "STOCKING YOUR SHELVES…" : "COUNTING YOUR COINS…"}</div>}
            </div>

            <div className="screen-frame">
              <div className="frame-detail"><span /><span /></div>
              {closeup ? <div className={`touchscreen ${stage === "edit" ? "editing" : "questionnaire"}`}>
                <div className="os-bar micro">
                  <span><Icon name="machine" /> DOPAMENU OS</span>
                  <span><i /> SYSTEM ONLINE <button className="machine-menu" aria-label="Machine menu" aria-haspopup="dialog"
                    onClick={() => setDrawer("menu")}><Icon name="more" /></button></span>
                </div>
                {stage === "wizard" ? <>
                  <div className={`wizard-content${step === 0 ? " mood-step" : ""}`} key={step}>
                    <div className="progress" aria-label={`Step ${step + 1} of 4`}>
                      {steps.map((item, index) => <div key={item.label} className={index <= step ? "filled" : ""} aria-current={index === step ? "step" : undefined}>
                        <i /> <span>{item.label}</span>
                      </div>)}
                    </div>
                    <div className="question">
                      <div className="question-kicker micro"><span><Icon name={steps[step].icon} /></span> 0{step + 1} / {steps[step].currency}</div>
                      <h2 ref={screenTitle} tabIndex={-1}>{steps[step].title}</h2>
                      <p>{steps[step].tip}</p>
                    </div>
                    {preferenceControl(step)}
                  </div>
                  <div className="screen-actions">
                    {step > 0 ? <button className="text-button" onClick={() => goToStep(step - 1)}><Icon name="back" /> Back</button>
                      : <span className="selection-label"><i /> {moodSelection || "Mood is optional"}</span>}
                    <button className="primary-button" onClick={() => step === steps.length - 1 ? activate() : goToStep(step + 1)}>
                      {step === steps.length - 1 ? "Find my fun" : "Next question"} <Icon name="arrow" />
                    </button>
                  </div>
                </> : <>
                  <div className="edit-content">
                    <div className="question">
                      <div className="question-kicker micro"><span><Icon name="sliders" /></span> YOUR CURRENCY</div>
                      <h2 ref={screenTitle} tabIndex={-1}>Edit your preferences.</h2>
                    </div>
                    <div className="edit-grid">
                      {steps.map((item, index) => <section key={item.label} aria-label={item.label}><h3>{item.label}</h3>{preferenceControl(index)}</section>)}
                    </div>
                  </div>
                  <div className="screen-actions">
                    <button className="text-button" onClick={() => { focusDestination.current = true; setStage("browse"); }}><Icon name="back" /> Cancel</button>
                    <button className="primary-button" onClick={activate}>Find my fun <Icon name="arrow" /></button>
                  </div>
                </>}
              </div> : <button className="touchscreen mini-screen" disabled={busy} ref={touchButton} onClick={edit} aria-label="Edit preferences on the touchscreen">
                <span className="mini-os micro"><i /> DOPAMENU OS</span>
                <span className="mini-content">
                  <span className="mini-icon"><Icon name={stage === "loading" ? "machine" : inspected?.icon ?? "sliders"} /></span>
                  <small className="micro">{stage === "loading" ? "PROCESSING" : inspected ? "ON THE SHELF" : "YOUR PICKS"}</small>
                  <strong>{stage === "loading" ? "Getting your picks ready." : inspected?.name ?? "No exact matches."}</strong>
                  <span className="mini-description">{stage === "loading" ? "One moment…" : inspected?.description ?? "Try widening your filters."}</span>
                  {stocked && inspected && <span className="mini-stats">{formatTime(inspected.time)} · {priceLabel(inspected.price)} · {inspected.distance} mi</span>}
                  {stocked && inspected && <span className="mini-location">{inspected.location}<br />{moodMatch(inspected)}</span>}
                </span>
                <span className="mini-cta"><Icon name="expand" /> Edit preferences <Icon name="arrow" /></span>
              </button>}
            </div>

            <div className="hardware" aria-hidden="true">
              <div className="keypad">{Array.from({ length: 9 }, (_, n) => <i key={n}>{n + 1}</i>)}</div>
              <div className="coin-hardware"><span><i /></span><small>COIN SLOT</small></div>
            </div>
            <button ref={collection} className={`collection ${stage === "receipt" && chosen ? "has-pick" : ""}`} disabled={stage !== "receipt" || !chosen}
              onClick={() => setShowReceipt(true)}>
              <span className="micro"><Icon name="down" /> {stage === "receipt" ? "VIEW RECEIPT" : "PUSH TO COLLECT"}</span>
              <span className="collection-opening">{stage === "receipt" && chosen && <Package activity={chosen} />}</span>
            </button>
            <div className="serial micro" aria-hidden="true"><span>DM–01</span><i /><i /><i /></div>
            {stage === "dispensing" && chosen && dropping && <div className="dropping-pack" aria-hidden="true" style={{
              left: dropping.x, top: dropping.y, width: dropping.width, height: dropping.height,
              "--drop-x": `${dropping.endX}px`, "--drop-y": `${dropping.endY}px`,
            } as CSSProperties}><Package activity={chosen} /></div>}
          </div>
        </div>
    </section>

    {detail && <Dialog label={detail.name} onClose={() => setDetail(null)}>
      <div className="detail-visual"><Package activity={detail} /></div>
      <div className="detail-copy">
        <span className="micro">FROM THE SHELF / {String(detail.id).padStart(2, "0")}</span>
        <h2>{detail.name}</h2><p>{detail.description}</p>
        <ActivityStats activity={detail} />
        <p className="location"><Icon name="pin" /> {detail.location}</p>
        <p className="match-note">{moodMatch(detail)}</p>
        <div className="dialog-actions">
          <button className="secondary-button" onClick={() => toggleSaved(detail.id)} aria-pressed={saved.includes(detail.id)}><Icon name="bookmark" /> {saved.includes(detail.id) ? "Saved" : "Save"}</button>
          <button className="primary-button" onClick={() => dispense(detail)}>Dispense my pick <Icon name="down" /></button>
        </div>
      </div>
    </Dialog>}

    {showReceipt && purchase && <Dialog label="Your activity receipt" kind="receipt-dialog" onClose={() => setShowReceipt(false)}>
      <article className="receipt-paper">
        <header className="receipt-header">
          <Icon name="machine" />
          <span>DOPAMENU</span>
          <h2 className="micro">ACTIVITY RECEIPT</h2>
        </header>
        <dl className="receipt-meta">
          <div><dt>Receipt no.</dt><dd>DM-{purchase.issuedAt.getTime().toString(36).toUpperCase()}</dd></div>
          <div><dt>Issued</dt><dd><time dateTime={purchase.issuedAt.toISOString()}>{receiptDate.format(purchase.issuedAt)}</time></dd></div>
        </dl>
        <div className="receipt-item">
          <div><span className="micro">1 × ACTIVITY</span><h3>{purchase.activity.name}</h3></div>
          <strong>{receiptPrice.format(purchase.activity.price)}</strong>
        </div>
        <p className="receipt-description">{purchase.activity.description}</p>
        <dl className="receipt-details">
          <div><dt>Location</dt><dd>{purchase.activity.location}</dd></div>
          <div><dt>Duration</dt><dd>{formatTime(purchase.activity.time)}</dd></div>
          <div><dt>Distance</dt><dd>{purchase.activity.distance} mi</dd></div>
        </dl>
        <div className="receipt-total"><span>ESTIMATED TOTAL</span><strong>{receiptPrice.format(purchase.activity.price)}</strong></div>
        <p className="receipt-disclaimer">Demo receipt · No payment was taken.</p>
        <section className="receipt-mood">
          <h3><Icon name="smile" /> {receiptMatches.length ? "How it fits your mood" : "What this activity offers"}</h3>
          {receiptMatches.length > 0 && <p className="receipt-tags">{receiptMatches.join(" · ")}</p>}
          {receiptMatches.length === 0 && purchase.moods.length > 0 && <p className="receipt-tags">A change of pace, rather than an exact mood match.</p>}
          <p>{purchase.activity.benefit}</p>
        </section>
        <div className="dialog-actions">
          <button className="secondary-button" aria-pressed={saved.includes(purchase.activity.id)} onClick={() => toggleSaved(purchase.activity.id)}><Icon name="bookmark" /> {saved.includes(purchase.activity.id) ? "Saved" : "Save activity"}</button>
          <button className="primary-button" onClick={() => setShowReceipt(false)}>Let’s go! <Icon name="check" /></button>
        </div>
        <button className="text-button try-again" onClick={() => { setShowReceipt(false); setPurchase(null); setStage("browse"); }}>Try another <Icon name="arrow" /></button>
      </article>
    </Dialog>}

    {drawer === "menu" && <Dialog key="menu" label="Machine menu" kind="list-dialog" onClose={() => setDrawer(null)}>
      <div className="detail-copy">
        <span className="micro">DOPAMENU OS</span>
        <h2>Machine menu</h2>
        <div className="menu-actions">
          <button onClick={() => setDrawer("saved")}><Icon name="bookmark" /> Saved activities <small>{saved.length}</small></button>
          <button onClick={() => setDrawer("history")}><Icon name="clock" /> History <small>{history.length}</small></button>
          <button onClick={startOver}><Icon name="history" /> Start over <Icon name="arrow" /></button>
        </div>
        <p className="menu-summary"><strong>Preferences</strong> {moodTags(currency).join(" + ") || (currency.moodNote.trim() ? "Mood note added" : "Any mood")} · {times[currency.time]} · {budgets[currency.budget]} · {distances[currency.distance]}</p>
      </div>
    </Dialog>}

    {(drawer === "saved" || drawer === "history") && <Dialog key={drawer} label={drawer === "saved" ? "Saved activities" : "Machine history"} kind="list-dialog" onClose={() => setDrawer(null)}>
      <div className="detail-copy">
        <span className="micro">{drawer === "saved" ? "YOUR STASH" : "PAST PICKS"}</span>
        <h2>{drawer === "saved" ? "Saved activities" : "Machine history"}</h2>
        {drawerActivities.length ? drawerActivities.map(item => <div className="drawer-item" key={item.id}>
          <span><Icon name={item.icon} /></span><div><strong>{item.name}</strong><p>{item.location} · {priceLabel(item.price)}</p></div>
          <button className="button-icon" aria-label={saved.includes(item.id) ? `Unsave ${item.name}` : `Save ${item.name}`} aria-pressed={saved.includes(item.id)} onClick={() => toggleSaved(item.id)}><Icon name="bookmark" /></button>
        </div>) : <p className="empty-message">{drawer === "saved" ? "Save an activity to keep it here for later." : "Your dispensed activities will show up here."}</p>}
      </div>
    </Dialog>}
  </main>;
}
