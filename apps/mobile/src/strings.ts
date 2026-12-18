// All user-facing text (DESIGN UI8, UI16). English only for now.
export const auth = {
  step: (n: number) => `Step ${n} of 3`,
  phoneTitle: "Enter your phone number",
  phoneBody: "We'll text you a 6-digit code to sign in or create your account.",
  phoneLabel: "Phone number",
  phonePlaceholder: "801 234 5678",
  phoneInvalid: "Enter a Nigerian mobile number, like 0801\u00A0234\u00A05678.", // no-break spaces keep the example on one line
  sendCode: "Send code",

  codeTitle: "Enter the code",
  codeBody: (phone: string) => `We sent a 6-digit code to ${phone}.`,
  codeLabel: "6-digit code",
  codeWrong:
    "That code is wrong or has expired. Check the SMS, or send a new code.",
  verify: "Sign in",
  resendIn: (s: number) => `Send a new code in ${s}s`,
  resend: "Send a new code",
  resent: "New code sent.",
  changeNumber: "Use a different number",

  nameTitle: "What should we call you?",
  nameBody: "People on your projects will see this name next to your updates.",
  nameLabel: "Your name",
  namePlaceholder: "Full name",
  nameSave: "Continue",

  welcomeTitle: (name: string) => `Welcome, ${name}`,
  noProjects:
    "You're all set. Your projects will show here once you create one or someone adds you.",
  openProject: "Open project",
  continue: "Continue",

  tooMany: "Too many tries. Wait a minute, then try again.",
  offline: "Can't reach Buildar. Check your connection and try again.",
  failed: "Something went wrong. Try again.",
};

// Owner setup: About you, project, site, then inviting (DESIGN UI18).
export const setup = {
  back: "Back",
  cardCaption: "What your team will see",
  cardCaptionInvited: "What your team sees",
  ownerLine: (city: string | null) =>
    city ? `Owner, lives in ${city}` : "Owner",
  rowProject: "Project",
  rowSite: "Site",
  rowContractor: "Contractor",
  rowRole: "Your role",
  next: "Next",
  inviteNow: "After setup",
  you: "You",
  editRow: (row: string) => `Change ${row.toLowerCase()}`,

  aboutTitle: "About you",
  aboutBody:
    "Your email gets receipts and payment links. Where you live sets your prices and alert times.",
  email: "Email",
  emailPlaceholder: "you@example.com",
  emailInvalid: "Enter an email like name@example.com.",
  liveIn: "Where you live",
  countries: [
    { code: "GB", label: "United Kingdom", flag: "🇬🇧" },
    { code: "CA", label: "Canada", flag: "🇨🇦" },
    { code: "US", label: "United States", flag: "🇺🇸" },
    { code: "EU", label: "Europe", flag: "🇪🇺" },
    { code: "NG", label: "Nigeria", flag: "🇳🇬" },
  ],
  city: "City",
  cityEurope: "City and country",
  cityPlaceholderEurope: "e.g. Berlin, Germany",
  occupation: "Occupation (optional)",
  occupationPlaceholder: "e.g. Pharmacist",
  dob: "Date of birth (optional)",
  dobDay: "Day",
  dobMonth: "Month",
  dobYear: "Year",
  months: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  dobInvalid:
    "Check your date of birth: pick a day, month and year, or leave all three empty.",
  private:
    "Your team sees your name and city. Your email, occupation and date of birth stay private.",

  projectTitle: "Name your project",
  projectBody: "Use the name your builder already calls it.",
  projectLabel: "Project name",
  projectPlaceholder: "e.g. 4-bed duplex, Lekki",

  siteTitle: "Where is the site?",
  siteBody: "Start typing the address and pick it from the list.",
  siteLabel: "Site address",
  sitePlaceholder: "Search an address",
  siteGoogle: "Suggestions from Google",
  siteFailed:
    "Address search isn't working right now. Check your connection and try again.",
  siteNone: "No matches. Try a street name or an area like Lekki Phase 1.",
  siteNote:
    "This is where Google puts the address. Your contractor sets the exact pin from the plot on their first visit. After that, photos taken more than 200 m from it are flagged to you.",
  siteMapLabel: (address: string) => `Map showing ${address}`,

  inviteTitle: "Next, set up your project",
  inviteBody:
    "Set the budget and add the papers for your land. Once they're in, you invite your contractor.",
  done: "Set up project",

  welcomeBody: (owner: string, role: string) =>
    `${owner} added you as the ${role}.`,
  roleDoes: {
    contractor:
      "You post site photos, log spending and send stages for approval.",
    surveyor: "You complete stage checklists and add notes.",
    viewer: "You can see how the build is going.",
  } as Record<string, string>,

  continue: "Continue",
  newProject: "New project",
};

// Owner home and project dashboard (DESIGN UI11, UI12, UI14).
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
const waits = (n: number) => (n === 1 ? "waits" : "wait");
export const dash = {
  loading: "Loading",
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  needsTitle: (n: number) =>
    n === 1 ? "1 thing needs you" : `${n} things need you`,
  needsParts: (
    reviews: number,
    alerts: number,
    disputes: number,
    asks: number,
    budget: number,
    drawings: number,
  ) =>
    [
      reviews && `${plural(reviews, "stage")} to review`,
      alerts && plural(alerts, "budget alert"),
      disputes && plural(disputes, "disputed payment"),
      asks && plural(asks, "request for a paper", "requests for papers"),
      budget && plural(budget, "budget item"),
      drawings && "drawings to check",
    ]
      .filter(Boolean)
      .join(", "),
  yourProjects: "Your projects",
  projectCount: (n: number) => plural(n, "project"),
  newProject: "New project",
  signOut: "Sign out",
  needsChip: (n: number) => (n === 1 ? "1 needs you" : `${n} need you`),
  upToDate: "Up to date",
  stageOf: (n: number, total: number) => `Stage ${n} of ${total}`,
  stageState: {
    not_started: "not started",
    in_progress: "in progress",
    submitted: "sent for review",
    approved: "approved",
  } as Record<string, string>,
  // Only the owner decides, so only the owner is told it waits for them.
  stageLine: (n: number, total: number, status: string, owner: boolean) =>
    `${dash.stageOf(n, total)}, ${owner && status === "submitted" ? "waiting for you" : dash.stageState[status]}`,
  allDone: "All stages approved",
  stagesApproved: (n: number, total: number) =>
    `${n} of ${total} stages approved`,
  spentOf: (spent: string, budget: string) => `${spent} of ${budget} spent`,
  noPhotos: "No site photos yet",
  photosAt: (when: string) => `Photos ${when}`,
  cardLabel: (name: string, stage: string, state: string, needs: number) =>
    `${name}. ${stage}, ${state}.${needs ? ` ${plural(needs, "thing")} need${needs === 1 ? "s" : ""} you.` : ""}`,
  team: (names: string) => `Team: ${names}`,

  // bottom bar
  home: "Home",
  updates: "Updates",
  review: "Review",
  reviewLabel: (n: number) =>
    n ? `Review, ${n} waiting` : "Review, nothing waiting",
  teamTab: "Team",
  you: "You",
  overview: "Overview",
  stages: "Stages",
  issues: "Issues",
  money: "Money",
  documents: "Documents",
  tabCount: (tab: string, n: number) => (n ? `${tab}, ${n}` : tab),
  tabSoon: (tab: string) =>
    `${tab} is the next screen we build. Overview has the latest for now.`,

  // project overview
  back: "Back to projects",
  heroPhoto: (when: string) => `Latest site photo, ${when}`,
  onSiteAt: (when: string) => `On site, ${when}`,
  needsYouChip: "Needs you",
  next: (name: string) => `Next: ${name}`,
  sentForReview: (by: string, stage: string) =>
    `${by || "The contractor"} sent ${stage} for review`,
  reviewMeta: (photos: number, when: string, allOnSite: boolean) =>
    `${plural(photos, "photo")}, ${when}${allOnSite ? ", all on site" : ""}`,
  reviewPhotos: "Review photos",
  spent: "Spent",
  of: (budget: string) => `of ${budget}`,
  budgetAlert: "Budget alert",
  // the budget card on Overview
  left: (amount: string) => `${amount} left`,
  overBudget: (amount: string) => `${amount} over budget`,
  stageLeft: (amount: string) => `${amount} left for this stage`,
  stageOver: (amount: string) => `${amount} over this stage's budget`,
  paymentWaiting: (amount: string) =>
    `A ${amount} payment is waiting for the contractor to confirm`,
  moneyA11y: (spent: string, budget: string, left: string, stage: string) =>
    `${spent} of ${budget} spent, ${left}.${stage ? ` ${stage}` : ""}`,
  stageA11y: (name: string, spent: string, budget: string, left: string) =>
    `${name}: ${spent} of ${budget} spent, ${left}.`,
  fromSite: "Photos",
  openIssues: (n: number) => (n === 1 ? "Open issue" : "Open issues"),
  raised: (by: string, when: string) => `Raised by ${by || "someone"}, ${when}`,
  moreIssues: (n: number) => `+${n} more`,
  noIssues: "No open issues",
  noIssuesBody: "When someone raises a problem on site, it shows up here.",
  teamTitle: "Team",
  role: {
    owner: "Owner",
    contractor: "Contractor",
    surveyor: "Surveyor",
    viewer: "Viewer",
  } as Record<string, string>,
  approvedToast: (stage: string) =>
    `${stage} approved. The contractor has been told.`,
  loadFailed:
    "Couldn't load your projects. Check your connection and try again.",
  tryAgain: "Try again",

  // stamps (UI14)
  onSite: "On site",
  far: (d: string) => `Taken ${d} from site`,
  farShort: (d: string) => `${d} away`,
  serverTime: (when: string) => `${when}, server time`,

  // review sheet
  sentBy: (by: string, when: string) =>
    `Sent by ${by || "the contractor"}, ${when}`,
  photoOf: (n: number, total: number) => `Photo ${n} of ${total}`,
  checklist: "Checklist",
  check: { pass: "Done", fail: "Failed", na: "Not needed" } as Record<
    string,
    string
  >,
  notChecked: "Not checked",
  askChanges: "Ask for changes",
  approve: (stage: string) => `Approve ${stage}`,
  approveShort: "Approve", // the button; the stage name is in its label for screen readers
  approved: "Approved",
  reasonLabel: "What needs changing?",
  reasonPlaceholder: "Say what to fix, so the contractor can put it right",
  sendChanges: "Send to contractor",
  reasonNeeded: "Say what needs changing first.",
  nothingToReview: "Nothing is waiting for review.",
};

// Updates tab: one line per thing that happened on a site (DM12 activity events).
export const updates = {
  title: "Updates",
  unread: "New",
  empty:
    "Nothing has happened on your sites yet. Photos, reviews and payments show up here.",
  loadFailed: "Couldn't load updates. Check your connection and try again.",
  someone: "Someone",
  aStage: "a stage",
  started: (who: string, stage: string) => `${who} started ${stage}`,
  submitted: (who: string, stage: string) => `${who} sent ${stage} for review`,
  approved: (who: string, stage: string) => `${who} approved ${stage}`,
  rejected: (who: string, stage: string) =>
    `${who} asked for changes to ${stage}`,
  photos: (who: string, n: number, stage: string) =>
    `${who} posted ${n === 1 ? "a photo" : `${n} photos`} of ${stage}`,
  sitePhotos: (who: string, n: number) =>
    `${who} posted ${n === 1 ? "a photo" : `${n} photos`} of the site`,
  photoRemoved: (who: string, stage: string | null) =>
    `${who} removed a photo ${stage ? `of ${stage}` : "of the site"}`,
  issueOpened: (who: string, title: string) =>
    `${who} raised an issue: ${title}`,
  issueUpdated: (who: string, action: string) =>
    `${who} ${action === "resolve" ? "marked an issue fixed" : action === "close" ? "closed an issue" : "reopened an issue"}`,
  expense: (who: string, amount: string, stage: string) =>
    `${who} recorded ${amount} spent on ${stage}`,
  payment: (who: string, amount: string) =>
    `${who} recorded a ${amount} payment`,
  paymentAnswered: (who: string, amount: string, confirmed: boolean) =>
    `${who} ${confirmed ? "confirmed" : "disputed"} the ${amount} payment`,
  budgetAlert: (stage: string | null, threshold: number) =>
    stage
      ? `${stage} has used ${threshold}% of its budget`
      : `The project has used ${threshold}% of its budget`,
  joined: (role: string) => `A new ${role.toLowerCase()} joined`,
  left: (role: string) => `A ${role.toLowerCase()} left the project`,
  role: {
    owner: "Owner",
    contractor: "Contractor",
    surveyor: "Surveyor",
    viewer: "Viewer",
  } as Record<string, string>,
};

// Hold-to-confirm buttons (components/hold-button.tsx).
export const hold = {
  keepHolding: "Keep holding…",
  done: "Done",
  hint: "Press and hold until the button fills",
};

// The bell and its list of what needs the owner (DESIGN UI12).
export const notices = {
  title: "Notifications",
  bell: (n: number) => (n ? `Notifications, ${n} need you` : "Notifications"),
  empty:
    "You're up to date. Reviews, budget alerts, disputed payments and requests for papers show up here.",
  review: (stage: string) => `${stage} is waiting for your review`,
  alerts: (n: number) =>
    `${plural(n, "budget alert")} on stages still being built`,
  disputes: (n: number) => `The contractor disputed ${plural(n, "payment")}`,
};

// Team tab: everyone on your projects.
export const team = {
  title: "Team",
  empty:
    "No one else is on your projects yet. People you invite to a project show up here.",
  loadFailed: "Couldn't load your team. Check your connection and try again.",
  roleOn: (role: string, project: string) => `${role} on ${project}`,
  roleOnMany: (role: string, n: number) => `${role} on ${n} projects`,
};

// You tab: profile and settings.
export const you = {
  avatar: (name: string) => `${name}, profile photo`,
  account: "Account settings",
  accountDetail: "Name, email and where you live",
  privacy: "Privacy",
  privacyDetail: "Who sees your details and photos",
  accessibility: "Accessibility",
  accessibilityDetail: "Text size and motion",
  about: "About",
  aboutDetail: (version: string) => `Version ${version}`,
  signOut: "Hold to sign out",
  signingOut: "Keep holding to sign out…",
  back: "Back",

  // account settings
  name: "Your name",
  phone: "Phone number",
  lockedNote:
    "Your name, phone number, country and date of birth confirm who you are to your team, so they can't be changed here. If one is wrong, contact support.",
  locked: "can't be changed",
  save: "Save changes",
  saved: "Saved",

  // privacy
  privacyIntro: "What Buildar shows, and to whom.",
  privacyRows: [
    {
      title: "Your team sees",
      body: "Your name, your role on each project, and the city and country you live in.",
    },
    {
      title: "Only you see",
      body: "Your email, occupation and date of birth. No one on your team can read them.",
    },
    {
      title: "Site photos",
      body: "Photos are taken in the app and stamped with server time and how far they were from the site. Only people on that project can see them.",
    },
    {
      title: "Your location",
      body: "Buildar reads your location only while you take a site photo, to check it was taken on site. It is never tracked in the background.",
    },
    {
      title: "Money",
      body: "Budgets, spending and payments are visible only to the owner and the people the owner allows.",
    },
  ],

  // accessibility
  a11yIntro:
    "Buildar follows your phone's settings, so you set these once for every app.",
  textSize: "Text size",
  textSizeValue: (pct: number) => `${pct}% of standard`,
  motion: "Reduce motion",
  motionOn: "On: Buildar keeps movement to a minimum",
  motionOff: "Off: buttons and cards move to show what changed",
  openSettings: "Open phone settings",

  // about
  aboutBody:
    "Buildar shows an owner far from site where their build stands, with photos they can trust, so they know when to release the next payment.",
  version: "Version",
};

// Project setup: the budget, the papers for the land, and the contractor's check of the drawings (PRODUCT D40, DESIGN UI20).
export const projectSetup = {
  // home card
  chipSetUp: "Set up project",
  chipWaiting: (who: string) => `Waiting on ${who}`,
  chipBeingSetUp: "Being set up",
  cardTitle: (done: number) => `Setup, ${done} of 5 done`,
  cardTitleAlmost: "Almost set up",
  next: (step: string) => `Next: ${step}`,
  inviteNext: "Invite your contractor next",
  joining: "Waiting for your contractor to join",
  ownerBusy: (owner: string) => `${owner} is adding the budget and papers`,
  footingLabel: (done: number) => `${done} of 5 setup steps done`,
  yourContractor: "your contractor",
  cardLabel: (name: string, chip: string, title: string, line: string) =>
    `${name}. ${chip}. ${title}. ${line}.`,

  // the steps, and who sees each besides the owner
  step: {
    budget: "Budget",
    ownership: "Ownership & land title",
    survey: "Survey & site records",
    drawings: "Technical drawings",
    permits: "Permits, taxes & clearances",
  },
  seen: {
    owner: "Only you",
    contractor: "Contractor can see",
    approves: "Contractor approves",
  },
  seenLong: {
    owner: "Only you can see these",
    contractor: "Your contractor can see these",
    approves: "Your contractor can see these and approves them",
  },

  // the checklist on the project
  title: "Set up your project",
  lede: "Before your contractor joins, set the budget and add the papers for your land.",
  ledeInvite:
    "Your part is done. Invite your contractor so they can mark the site.",
  ledeJoining:
    "Your contractor is invited. They join when they sign in to Buildar with that number, then mark the exact site.",
  ledeMarking: (who: string) =>
    `${who} is on the project. Setup is finished once they mark the exact site. You agree on the budget and they check the drawings as you go.`,
  checking: (who: string) => `${who} is checking your drawings`,
  checkingBody: "You'll hear here when they approve them or ask for changes.",
  status: {
    needed: "Needed",
    notSet: "Not set",
    added: "Added",
    done: "Done",
    some: (n: number) => `${n} added`,
  },
  continueTo: (step: string) => `Continue: ${step}`,
  invite: "Invite your contractor",
  lockedBody: "Opens once the budget is proposed and the needed papers are in.",
  setUpToast: "Your project is set up",

  // budget
  totalLabel: "Total budget",
  splitNote:
    "We split it across your stages the way most builds go. Change any line to match your quotes.",
  splitTitle: "Split by stage",
  lineLabel: (stage: string) => `${stage} budget in naira`,
  addsUp: (total: string) => `Adds up to ${total}`,
  notPlaced: (left: string) => `${left} not placed yet`,
  over: (by: string) => `${by} over the total`,
  hintEmpty: "Type a total first",
  hintOff: "Make the stages add up to the total",

  // papers
  rule: {
    ownership:
      "Add the papers that prove the land is yours. At least one; add every one you have.",
    survey:
      "The survey plan is needed. Add a soil test if your build needs one.",
    drawings:
      "Your contractor builds from these, so they check and approve them after they join.",
    permits:
      "The building plan approval is needed. Add the receipts and clearances your state asks for.",
  },
  need: {
    required: "Needed",
    any: "If you have it",
    optional: "If it applies",
  },
  slot: {
    purchase_record: {
      name: "Purchase or allocation record",
      hint: "Land purchase receipt, contract of sale, or family or government allocation papers",
    },
    deed_of_assignment: {
      name: "Deed of Assignment",
      hint: "The deed that passed the land to you",
    },
    c_of_o: {
      name: "C of O or Governor's Consent",
      hint: "Or the Gazette or Excision, depending on your land's history",
    },
    survey_plan: {
      name: "Registered survey plan",
      hint: "Signed by a registered surveyor",
    },
    soil_test: {
      name: "Soil test report",
      hint: "Needed above two floors, or on soft, wet or coastal ground",
    },
    architectural_drawings: {
      name: "Architectural drawings",
      hint: "Floor plans, elevations and sections",
    },
    structural_drawings: {
      name: "Structural drawings and calculations",
      hint: "Signed and sealed by a COREN-registered engineer",
    },
    mep_drawings: {
      name: "Mechanical and electrical drawings",
      hint: "Where the size of the build needs them",
    },
    building_approval: {
      name: "Building plan approval",
      hint: "From your state's planning agency, for example LASPPPA or LASBCA in Lagos",
    },
    fee_receipts: {
      name: "Fee and tax receipts",
      hint: "Application fees, land use charge, tax clearance",
    },
    environmental_clearance: {
      name: "Environmental and safety clearances",
      hint: "An EIA or fire service sign-off, for larger or commercial builds",
    },
  } as Record<string, { name: string; hint: string }>,
  addFile: "Add file",
  replaceFile: "Replace file",
  takePhoto: "Take a photo",
  takePhotoHint: "Of a paper document",
  chooseFile: "Choose a file",
  chooseFileHint: "PDF or photo",
  cancel: "Cancel",
  uploading: "Uploading…",
  fileMeta: (version: number, when: string) =>
    version > 1 ? `Version ${version}, added ${when}` : `Added ${when}`,
  openFile: (name: string) => `Open ${name}`,
  tooBig: "That file is over 50 MB. Choose a smaller one.",
  uploadFailed: "Couldn't add the file. Check your connection and try again.",
  cameraDenied:
    "Buildar can't use the camera. Allow it in your phone's settings, or choose a file instead.",
  openFailed: "Couldn't open the file. Check your connection and try again.",
  notVerified:
    "Buildar keeps your documents and records who opens them. It doesn't check that a title or approval is genuine.",
  done: "Done",
  backToSetup: "Back to setup",

  // invite
  inviteIntro:
    "They join your project when they sign in to Buildar with this number. Their first job is to check your drawings and approve them.",
  phoneLabel: "Their phone number",
  phonePlaceholder: "0801 234 5678",
  phoneInvalid: "Enter a Nigerian mobile number, like 0801 234 5678.",
  send: "Send invite",
  inviteFailed:
    "Couldn't send the invite. Check your connection and try again.",

  // the contractor
  askTitle: (owner: string) => `${owner} wants you to check the drawings`,
  askBody:
    "Approve them once you can build from them. If something is missing or wrong, call the owner first.",
  askOpen: "Check the drawings",
  drawingsTitle: "Drawings to check",
  drawingsIntro:
    "Tap a drawing to open it, approve or reject it, or ask the owner for changes. Or approve them all at once.",
  holdDrawings: "Hold to approve all drawings",
  reviewFile: (name: string) => `Review ${name}`,
  drawingsFailed:
    "Couldn't approve the drawings. Check your connection and try again.",
  noDrawings: "No drawings yet.",
  drawingMeta: (file: string, when: string) =>
    `${file}, added ${when}. Tap to review`,
  loadFailed:
    "Couldn't load this project. Check your connection and try again.",
};

// The Documents tab, a document's page, its viewer and the add sheet (PRODUCT D41).
const first = (name: string) => name.trim().split(/\s+/)[0] || name;
export const docs = {
  first,
  title: "Documents",
  count: (n: number) => plural(n, "paper"),
  sharedCount: (seen: number, all: number) =>
    `${seen} of ${plural(all, "paper")} shared with you`,
  add: "Add",
  addLabel: "Add a document",
  name: (type: string) => projectSetup.slot[type]?.name ?? type,
  section: {
    ownership: "Ownership and land title",
    survey: "Survey and site records",
    drawings: "Technical drawings",
    permits: "Permits, taxes and clearances",
    other: "Other documents",
  } as Record<string, string>,
  seen: {
    ownership: "Only you, unless you share one",
    survey: "Only you, unless you share one",
    drawings: "Your contractor approves these",
    permits: "Your contractor can see these",
    other: "Named by whoever added them",
  } as Record<string, string>,
  sectionCount: (seen: number, all: number) => `${seen} of ${all}`,
  meta: (version: number, when: string, by: string) =>
    `Version ${version}, ${when}, ${by}`,
  onlyYou: "Only you",
  sharedWith: (names: string) => `Shared with ${names}`,
  approvedBy: (who: string) => `Approved by ${first(who)}`,
  rejectedBy: (who: string) => `Rejected by ${first(who)}`,
  changesBy: (who: string) => `${first(who)} asked for changes`,
  waitingOn: (who: string) => `${first(who)} to approve`,
  waitingOnContractor: "Waiting for a contractor",
  yourTurn: "Needs your approval",
  lockedLine: (owner: string) => `Only people ${first(owner)} shares with`,
  askedLine: (owner: string) => `${first(owner)} will get your request`,
  declinedLine: (owner: string) => `${first(owner)} kept this private`,
  ask: "Ask to see",
  asked: "Asked",
  saidNo: "Ask again",
  askLabel: (paper: string) => `Ask to see ${paper}`,
  askedLabel: (paper: string) => `You asked to see ${paper}`,
  asks: (who: string, paper: string) => `${who} asked to see ${paper}`,
  askMeta: (role: string, when: string) => `${role}, ${when}`,
  allow: (who: string) => `Let ${first(who)} see it`,
  decline: "Not now",
  allowed: (who: string, paper: string) => `${first(who)} can see ${paper} now`,
  declined: (who: string) => `${first(who)} will hear it stays private`,
  needsYou: (n: number) =>
    n === 1
      ? "A drawing needs your approval"
      : `${n} drawings need your approval`,
  needsYouBody: (paper: string, version: number, owner: string) =>
    `${paper}, version ${version} from ${first(owner)}`,
  check: "Check it",
  checkFirst: "Check the first one",
  answerYes: (owner: string, paper: string) =>
    `${first(owner)} let you see ${paper}`,
  answerNo: (owner: string, paper: string) =>
    `${first(owner)} kept ${paper} private`,
  answerYesBody: "It's in your list now.",
  answerNoBody: "You can ask again if you need it.",
  emptyOwner: "No papers yet. Add the first one, and choose who sees it.",
  empty: "No papers yet. They show here once they're added.",
  loadFailed:
    "Couldn't load the documents. Check your connection and try again.",
  failed: "That didn't go through. Check your connection and try again.",
  openFailed: "Couldn't open the file. Check your connection and try again.",
  open: (paper: string) => `Open ${paper}`,
  // a document's page
  back: "Back to documents",
  kind: {
    pdf: "PDF document",
    image: "Photo",
    other: (label: string) => `${label} file`,
  },
  tapToOpen: "Tap to open",
  view: "View",
  download: "Download",
  replace: "Replace",
  version: (v: number) => `Version ${v}`,
  added: (when: string, by: string) => `Added ${when} by ${by}`,
  you: "you",
  whoSees: "Who can see it",
  privateNote: "Private until you share it",
  approvesThis: "Approves this, so always sees it",
  canSee: (who: string, paper: string) => `${first(who)} can see ${paper}`,
  opened: "Who opened it",
  openedTimes: (n: number, last: string) =>
    `Opened ${n === 1 ? "once" : `${n} times`}, last ${last}`,
  nobodyOpened: "No one else has opened it yet.",
  versions: "Versions",
  current: "Current version",
  older: (v: number) => `Version ${v}`,
  approval: "Approval",
  approvalLine: {
    approved: (who: string, v: number, when: string) =>
      `${first(who)} approved version ${v} ${when}. Work can follow it.`,
    rejected: (who: string, v: number) =>
      `${first(who)} rejected version ${v}. Add a new version once it's fixed.`,
    changes: (who: string, v: number) =>
      `${first(who)} asked for changes to version ${v}:`,
    waiting: (who: string, v: number) =>
      `Waiting for ${first(who)} to check version ${v}.`,
  },
  pastNote: (v: number, note: string) => `Version ${v}: “${note}”`,
  decideTitle: "Can you build from this?",
  decideBody: (owner: string, v: number) =>
    `${first(owner)} added version ${v}. Open every page, then decide. You can't take a decision back.`,
  holdApprove: "Hold to approve",
  holdReject: "Hold to reject",
  approvedDone: "Approved",
  rejectedDone: "Rejected",
  askChanges: "Ask for changes",
  changesLabel: "What needs to change?",
  changesPlaceholder: "For example: move column C4 away from the soakaway",
  send: (owner: string) => `Send to ${first(owner)}`,
  cancel: "Cancel",
  noteNeeded: "Say what needs to change first.",
  holdNote: "Hold for a second. Let go to stop.",
  approvedToast: (paper: string) => `You approved ${paper}`,
  rejectedToast: (paper: string) => `You rejected ${paper}`,
  changesToast: (owner: string) => `Sent to ${first(owner)}`,
  replacedToast: (v: number) => `Version ${v} is in. Older versions stay here.`,
  replacedReview: (v: number, who: string) =>
    `Version ${v} is in. ${first(who)} will check it again.`,
  sharedToast: (who: string, paper: string, on: boolean) =>
    on
      ? `${first(who)} can see ${paper} now`
      : `${first(who)} can't see ${paper} any more`,
  // the viewer
  close: "Close",
  zoomHint: "Double-tap or pinch to zoom",
  otherTitle: "Open it in another app",
  otherBody: (label: string) =>
    label === "DWG" || label === "DXF"
      ? "This is a CAD drawing. It opens in a CAD viewer such as AutoCAD or DWG FastView."
      : `Buildar can't show ${label} files here. Your phone can open it in another app.`,
  openElsewhere: "Open in another app",
  // adding a document
  addTitle: "Add a document",
  addLedeOwner: "Name it the way you'd say it. You choose who sees it after.",
  addLede: (owner: string) => `${first(owner)} sees everything you add.`,
  nameLabel: "Name",
  namePlaceholder: "For example: Roofing quote",
  suggestions: "Or pick a paper",
  addedDone: "Added",
  nameNeeded: "Give the document a name first.",
  nameTaken: (paper: string) =>
    `${paper} is already here. Open it and use Replace to add a new version.`,
  whoWill: {
    private: "Only you can see it, until you share it.",
    drawings: "Your contractor will be asked to approve it.",
    owner: "Your contractor can see it. You can change that on the document.",
    contractor: (owner: string) => `${first(owner)} and you can see it.`,
  },
  chooseAny: "PDF, photo, CAD drawing or sheet",
  // Updates and the bell
  feedAdded: (who: string, paper: string, version: number) =>
    version > 1
      ? `${who} added version ${version} of ${paper}`
      : `${who} added ${paper}`,
  feedAsked: (who: string, paper: string) => `${who} asked to see ${paper}`,
  feedShared: (who: string, paper: string, allowed: boolean) =>
    allowed ? `${who} shared ${paper}` : `${who} kept ${paper} private`,
  feedReviewed: (who: string, paper: string, decision: string) =>
    decision === "approved"
      ? `${who} approved ${paper}`
      : decision === "rejected"
        ? `${who} rejected ${paper}`
        : `${who} asked for changes to ${paper}`,
  noticeAsks: (n: number) =>
    `${plural(n, "person", "people")} asked to see a paper`,
};

// The budget agreement (PRODUCT D42). `other` is the other person's first name.
export const budget = {
  title: "Budget",
  proposeIntro:
    "What you plan to spend on the build. Your contractor agrees each stage or suggests another amount once they join.",
  holdPropose: "Hold to propose this budget",
  proposed: "Proposed",
  proposeFailed:
    "Couldn't save the budget. Check your connection and try again.",
  loadFailed: "Couldn't load the budget. Check your connection and try again.",
  intro: {
    alone:
      "Your proposal for each stage. Once your contractor joins, they agree each one or suggest another amount and say why.",
    owner: (other: string) =>
      `Your proposal for each stage. ${other} agrees to it or suggests another amount and says why. You answer each one.`,
    contractor: (other: string) =>
      `${other}'s proposal for each stage. Agree to it, or suggest your own amount and say why. ${other} sees every change.`,
    viewer:
      "The amount for each stage, as the owner and the contractor agrees to it.",
    agreed: (other: string) =>
      `You and ${other} agreed this budget. When a price moves, either of you can suggest a change to a stage and say why.`,
  },
  // the deal card
  onTable: "On the table",
  agreedBudget: "Agreed budget",
  agreedOf: (n: number, total: number) => `${n} of ${total} agreed`,
  agreedOn: (when: string) => `Agreed ${when}`,
  proposedTotal: "Proposed",
  latestTotal: "Latest amounts",
  same: "Same",
  more: (by: string) => `${by} more`,
  less: (by: string) => `${by} less`,
  legend: {
    agreed: (n: number) => `Agreed ${n}`,
    yours: (n: number) => `Your turn ${n}`,
    theirs: (other: string, n: number) => `Waiting on ${other} ${n}`,
  },
  slabsLabel: (agreed: number, total: number) =>
    `${agreed} of ${total} stages agreed`,
  // a stage
  chip: {
    agreed: "Agreed",
    question: "Question for you",
    asked: (other: string) => `Waiting on ${other}'s answer`,
    theirs: (other: string) => `Waiting on ${other}`,
    yours: "Your turn",
    change: "Change to agree",
    open: "Being agreed",
  },
  them: "them",
  sub: {
    agreed: "Agreed by both",
    changedAgreed: "Changed and agreed by both",
    proposed: (who: string) => `${who} proposed this`,
    suggested: (who: string, change: string) => `${who} suggested ${change}`,
    open: (who: string, inForce: string) =>
      `${who} suggested a change. ${inForce} stays until you both agree.`,
  },
  you: "You",
  asked: (amount: string) => `${amount} asked`,
  lineLabel: (stage: string, amount: string, state: string) =>
    `${stage}, ${amount}, ${state}`,
  note: {
    proposed: (who: string, amount: string) => `${who} proposed ${amount}`,
    suggested: (who: string, amount: string) => `${who} suggested ${amount}`,
    agreed: (who: string, amount: string) => `${who} agreed to ${amount}`,
    asked: (who: string) => `${who} asked`,
    answered: (who: string) => `${who} answered`,
  },
  // actions
  agreeTo: (amount: string) => `Agree to ${amount}`,
  suggestAnother: "Suggest another amount",
  suggestChange: "Suggest a change",
  changeYours: "Change your amount",
  ask: (other: string) => `Ask ${other}`,
  answer: (other: string) => `Answer ${other}`,
  agreedNote:
    "You both agreed this stage. If the price moves, suggest a change and say why.",
  inForceNote:
    "This amount is part of the agreed budget. If the price moves, suggest a change and say why.",
  yoursNote: (amount: string, other: string) =>
    `You suggested ${amount}. ${other} can agree to it or suggest another amount.`,
  aloneNote: "Your contractor agrees this once they join.",
  readOnly: "Only the owner and the contractor agree on the budget.",
  // the editor
  amountFor: (stage: string) => `Your amount for ${stage}`,
  moveMore: (by: string, from: string) => `${by} more than ${from}`,
  moveLess: (by: string, from: string) => `${by} less than ${from}`,
  moveSame: "The same amount",
  percent: (p: number) => `${p > 0 ? "+" : "−"}${Math.abs(p)}%`,
  percentLabel: (p: number) =>
    `${p > 0 ? "Add" : "Take off"} ${Math.abs(p)} percent`,
  why: "Why",
  reasons: {
    contractor: [
      "Prices went up",
      "More work than planned",
      "Different material",
      "I can do it for less",
    ],
    owner: [
      "The drawings show less",
      "I have a quote for less",
      "Let's use another material",
    ],
  } as Record<string, string[]>,
  whyPlaceholder: (other: string) =>
    `Say what changed, so ${other} can check it`,
  whyLabel: "Your reason",
  question: (other: string) => `Your question for ${other}`,
  answerLabel: "Your answer",
  questionPlaceholder: "For example: does this include the scaffolding?",
  answerPlaceholder: "For example: 6-inch blocks inside, 9-inch outside",
  sendTo: (other: string) => `Send to ${other}`,
  cancel: "Cancel",
  problem: {
    noAmount: "Enter an amount.",
    theirAmount: (other: string) =>
      `That's ${other}'s amount. Use “Agree” instead.`,
    agreedAmount: "That's the agreed amount already.",
    noReason: (other: string) => `Say why, so ${other} can check it.`,
    noText: "Write something first.",
  },
  sendFailed: "Couldn't send. Check your connection and try again.",
  // the footer
  holdAgree: (total: string) => `Hold to agree ${total}`,
  agreedDone: "Agreed",
  holdNote: (other: string) =>
    `Every stage is agreed. Hold to agree on the whole budget; ${other} does the same.`,
  waitingHold: (other: string) =>
    `You agreed to the budget. Waiting on ${other} to agree to it too.`,
  theirHold: (other: string) => `${other} agreed to the budget. Your turn.`,
  toGo: (yours: number, theirs: number, other: string) =>
    [
      yours && `${plural(yours, "stage")} ${waits(yours)} for you`,
      theirs && `${plural(theirs, "stage")} ${waits(theirs)} for ${other}`,
    ]
      .filter(Boolean)
      .join(". ") + ".",
  agreedBoth:
    "Budget agreed by both. Either of you can suggest a change to a stage.",
  openChanges: (n: number) =>
    `${plural(n, "change")} open. The agreed amounts stand until you both agree on the change.`,
  invite:
    "Invite your contractor next. They agree each stage or suggest another amount.",
  // updates, notifications and setup
  feedNote: (who: string, kind: string, amount: string, stage: string) =>
    (
      ({
        suggested: `${who} suggested ${amount} for ${stage}`,
        agreed: `${who} agreed to ${amount} for ${stage}`,
        asked: `${who} asked about ${stage}`,
        answered: `${who} answered about ${stage}`,
      }) as Record<string, string>
    )[kind] ?? "",
  feedAgreed: (who: string, total: string, both: boolean) =>
    both
      ? `The budget is agreed by both: ${total}`
      : `${who} agreed to the budget: ${total}`,
  notice: (n: number) => `${plural(n, "budget item")} ${waits(n)} for you`,
  // the Money tab's card
  card: {
    title: "Budget",
    withOther: (other: string) => `You and ${first(other)}`,
    yourProposal: "Your proposal",
    between: (owner: string, contractor: string) =>
      `${first(owner)} and ${first(contractor)}`,
    ownerAlone: (owner: string) => `${first(owner)}'s proposal`,
    label: {
      unset: "Not set yet",
      proposed: "Proposed",
      agreeing: "On the table",
      signing: "On the table",
      agreed: "Agreed budget",
    },
    chip: {
      unset: "Not set",
      proposed: "Proposed",
      agreeing: "Being agreed",
      signing: "Being agreed",
      agreed: "Agreed",
    },
    actionRequired: "Action required",
    stages: (n: number) => (n === 1 ? "stage" : "stages"),
    agreedOf: (n: number, total: number) => `${n} of ${total}`,
    stagesAgreed: "stages agreed",
    spentSoFar: "spent so far",
    next: {
      propose: "Set what you plan to spend on each stage",
      awaitContractor: "Your contractor agrees each stage once they join",
      awaitContractorViewer: "Waiting on the contractor to join",
      yourStages: (n: number) =>
        `${plural(n, "stage")} ${waits(n)} on your answer`,
      theirStages: (other: string, n: number) =>
        `Waiting on ${first(other)} for ${plural(n, "stage")}`,
      hold: "Every stage is agreed. Hold to agree on the whole budget",
      theyHeld: (other: string) =>
        `${first(other)} agreed on the budget. Hold to agree on it too`,
      awaitHold: (other: string) =>
        `You agreed on the budget. Waiting on ${first(other)} to agree on it too`,
      yourChange: (stage: string) =>
        `A change to ${stage} waits on your answer`,
      yourChanges: (n: number) => `${n} changes wait on your answer`,
      theirChanges: (other: string, n: number) =>
        `Waiting on ${first(other)} to answer ${plural(n, "change")}`,
      changesViewer: (n: number) => `${plural(n, "change")} being agreed`,
      following: "The owner and contractor are agreeing it",
      agreed: (other: string) => `Agreed by you and ${first(other)}`,
      agreedViewer: "Agreed by the owner and contractor",
    },
    a11y: (label: string, amount: string, act: boolean, next: string) =>
      `Budget. ${label} ${amount}.${act ? " Action required." : ""} ${next}`,
    hint: "Opens the budget",
  },
  setupTitle: (other: string) => `Agree on the budget with ${other}`,
  setupBody: (n: number) =>
    n
      ? `${plural(n, "item")} ${waits(n)} for you. Agree on each stage or suggest another amount.`
      : "Waiting on the other side. You'll get an update when it moves.",
  setupOpen: "Open the budget",
  changeTitle: "The budget needs your answer",
  someone: "your contractor",
  theOwner: "the owner",
};

// The exact site, marked by the contractor on a map (DESIGN UI23, DATA_MODEL DM43).
// The ⋮ menu at the top of a project, and the settings page it opens.
export const projectMenu = {
  open: "More options",
  close: "Close options",
  map: "Map",
  mapHint: "Where the site is",
  settings: "Project settings",
  settingsHint: "Archive, delete and more",
  settingsIntro:
    "Archiving, deleting and other choices for this project will live here.",
  settingsSoon: "Nothing to change yet.",
  photos: "Project photos",
  photosHint: "Arranged by stage",
};

// Photos on Overview, the photo check after the camera, and the Project photos page (DESIGN UI25).
export const sitePhotos = {
  title: "Project photos",
  seeAll: "See all",
  seeAllA11y: "See all project photos",
  take: "Take a site photo",
  takeA11y: (stage: string) =>
    stage ? `Take a site photo for ${stage}` : "Take a site photo",
  onSiteAt: (time: string) => `${time}, on site`,
  farAt: (time: string, d: string) => `${time}, ${d} away`,
  noStage: "No stage",
  noStageNote: "A general photo of the site",
  photoA11y: (day: string, time: string, stage: string, far: string) =>
    `Site photo, ${day} ${time}${stage ? `, ${stage}` : ""}${far ? `, taken ${far} from site` : ""}`,
  emptyTitle: "No photos yet",
  emptyBody:
    "Photos of the site show here, the stage being built first, with the stage each one is for.",
  // the check after the camera
  checkA11y: "The photo you just took",
  justNow: "Just now",
  stageFor: "Stage it's for",
  building: "The stage being built now",
  earlier: "An earlier stage",
  retake: "Retake",
  post: "Post photo",
  posting: "Posting…",
  uploadFailed: "Couldn't post. Tap to try again",
  posted: "Photo posted",
  close: "Don't post",
  cameraDenied: "Allow the camera in Settings to take site photos.",
  locationDenied:
    "Allow location in Settings. Every site photo records where it was taken.",
  locationFailed:
    "Couldn't find where you are. Step outside or wait a moment, then try again.",
  postFailed: "Couldn't post the photo. Check your connection and try again.",
  // the page
  arrange: "Arrange",
  byStage: "By stage",
  byDate: "By date",
  newest: "Newest",
  oldest: "Oldest",
  sortA11y: (newest: boolean) =>
    newest
      ? "Newest first. Double tap for oldest first"
      : "Oldest first. Double tap for newest first",
  where: "Where it was taken",
  all: "All",
  onSite: "On site",
  offSite: "Off site",
  count: (n: number) => `${n} photo${n === 1 ? "" : "s"}`,
  noneOff: "No photos taken off site",
  noneOffBody: "Photos taken more than 100 m from the site show here.",
  noneOn: "No photos taken on site yet",
  noneOnBody: "Photos taken within 100 m of the site show here.",
  loadFailed: "Couldn't load the site photos.",
  tryAgain: "Try again",
  // the viewer
  openHint: "Opens the photo",
  viewerTitle: "Site photo",
  viewerClose: "Close photo",
  takenAt: (day: string, time: string) => `${day}, ${time}`,
  serverTime: "Time from Buildar's server",
  takenBy: (name: string) => `Taken by ${name}`,
  takenByYou: "Taken by you",
  farFrom: (d: string) => `Taken ${d} from site`,
  noPin: "Taken before the site was marked",
  save: "Save to Photos",
  saved: "Saved to Photos",
  saveDenied: "Allow Buildar to add photos in Settings to save this one.",
  saveFailed: "Couldn't save the photo. Check your connection and try again.",
  remove: "Hold to remove photo",
  removing: "Keep holding to remove",
  removed: "Removed",
  removeFailed: "Couldn't remove the photo. Check your connection and try again.",
  openFailed: "Couldn't open this photo.",
};

export const site = {
  title: "Mark the exact site",
  titleView: "Site location",
  hint: "Drag the map to put the pin on the site",
  mapLabel: (limit: number) =>
    `Map of the site. Drag to move the pin, up to ${limit} m from the owner's address.`,
  mapView: "Map of the site with the contractor's pin",
  ownerAddress: "Owner's address",
  yourAddress: "Your address",
  location: "Site location",
  // pieces of the readout, joined on the UI thread while the map moves
  onAddress: "On the owner's address",
  metresFrom: " m from the owner's address",
  pastLimit: (limit: number) => `Past the ${limit} m limit`,
  why: 'Photos taken within 100 m of this pin show "On site" to the owner.',
  useLocation: "Use my location",
  useLocationSub: "When you're standing on the site",
  fromFix: (m: number) => `Your location, to within ${m} m`,
  confirm: "Confirm site",
  tooFar: (limit: number) =>
    `Keep the pin within ${limit} m of the owner's address. If the address is wrong, ask the owner to change it.`,
  fixTooFar: (km: string) =>
    `You're ${km} from the owner's address, so we can't use your location. Move the pin by hand, or try again on the site.`,
  noPermission:
    "Buildar can't see your location. Allow it in your phone's settings, or move the pin by hand.",
  noFix:
    "Couldn't find your location. Move the pin by hand, or try again outside.",
  saveFailed: "Couldn't save the site. Check your connection and try again.",
  loadFailed: "Couldn't load the map. Check your connection and try again.",
  savedTitle: "Site saved",
  savedBody: "The owner can see where you put the pin.",
  back: "Back to project",
  moveAgain: "Move the pin",
  startBody:
    "This project has no address on the map yet. Stand on the site and use your location to start.",
  markedBy: (who: string) => `Marked by ${who}`,
  notYet:
    "Your contractor hasn't marked the site yet. You'll see the pin here once they do.",
  limitTag: (limit: number) => `${limit} m`,
  limitTagPast: (limit: number) => `${limit} m limit`,
  nudge: {
    north: "Move the pin north 5 metres",
    south: "Move the pin south 5 metres",
    east: "Move the pin east 5 metres",
    west: "Move the pin west 5 metres",
  },
  km: (m: number) => `${(m / 1000).toFixed(1)} km`,
  // the contractor's job on Overview and the home card; the owner's wait
  noteTitle: "Mark the exact site",
  noteBody:
    "Stand on the plot and put the pin on it. Site photos are checked against this pin, so you can post them once it's set.",
  noteOpen: "Mark the site",
  chip: "Site to mark",
  cardLine: "Mark the site on the map",
  marking: (who: string) => `Waiting for ${who} to mark the site`,
  feed: (who: string, m: number | null, moved: boolean) =>
    moved
      ? `${who} moved the site pin`
      : m === null
        ? `${who} marked the site`
        : `${who} marked the site, ${m} m from the address`,
};
