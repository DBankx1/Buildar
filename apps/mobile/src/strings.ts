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
  codeWrong: "That code is wrong or has expired. Check the SMS, or send a new code.",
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
  noProjects: "You're all set. Your projects will show here once you create one or someone adds you.",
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
  ownerLine: (city: string | null) => (city ? `Owner, lives in ${city}` : "Owner"),
  rowProject: "Project",
  rowSite: "Site",
  rowContractor: "Contractor",
  rowRole: "Your role",
  next: "Next",
  inviteNow: "Invite next",
  you: "You",
  editRow: (row: string) => `Change ${row.toLowerCase()}`,

  aboutTitle: "About you",
  aboutBody: "Your email gets receipts and payment links. Where you live sets your prices and alert times.",
  email: "Email",
  emailPlaceholder: "you@example.com",
  emailInvalid: "Enter an email like name@example.com.",
  liveIn: "Where you live",
  countries: [
    { code: "GB", label: "United Kingdom" },
    { code: "CA", label: "Canada" },
    { code: "US", label: "United States" },
    { code: "EU", label: "Europe" },
    { code: "NG", label: "Nigeria" },
  ],
  city: "City",
  cityEurope: "City and country",
  cityPlaceholderEurope: "e.g. Berlin, Germany",
  occupation: "Occupation (optional)",
  occupationPlaceholder: "e.g. Pharmacist",
  dob: "Date of birth (optional)",
  dobPlaceholder: "DD/MM/YYYY",
  dobInvalid: "Enter a date like 02/04/1985, or leave it empty.",
  private: "Your team sees your name and city. Your email, occupation and date of birth stay private.",

  projectTitle: "Name your project",
  projectBody: "Use the name your builder already calls it.",
  projectLabel: "Project name",
  projectPlaceholder: "e.g. 4-bed duplex, Lekki",

  siteTitle: "Where is the site?",
  siteBody: "Start typing the address and pick it from the list.",
  siteLabel: "Site address",
  sitePlaceholder: "Search an address",
  siteGoogle: "Suggestions from Google",
  siteFailed: "Address search isn't working right now. Check your connection and try again.",
  siteNone: "No matches. Try a street name or an area like Lekki Phase 1.",
  siteNote: "This is where Google puts the address. Your contractor sets the exact pin from the plot on their first visit. After that, photos taken more than 200 m from it are flagged to you.",
  siteMapLabel: (address: string) => `Map showing ${address}`,

  inviteTitle: "Invite your contractor",
  inviteBody: "Your project is set up. Next, invite your contractor: they get an SMS with a link and join with their phone number.",
  done: "Go to my project",

  welcomeBody: (owner: string, role: string) => `${owner} added you as the ${role}.`,
  roleDoes: {
    contractor: "You post site photos, log spending and send stages for approval.",
    surveyor: "You complete stage checklists and add notes.",
    viewer: "You can see how the build is going.",
  } as Record<string, string>,

  continue: "Continue",
  newProject: "New project",
};

// Owner home and project dashboard (DESIGN UI11, UI12, UI14).
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const dash = {
  loading: "Loading",
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  needsTitle: (n: number) => (n === 1 ? "1 thing needs you" : `${n} things need you`),
  needsParts: (reviews: number, alerts: number, disputes: number) => [
    reviews && `${plural(reviews, "stage")} to review`,
    alerts && plural(alerts, "budget alert"),
    disputes && plural(disputes, "disputed payment"),
  ].filter(Boolean).join(", "),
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
  stagesApproved: (n: number, total: number) => `${n} of ${total} stages approved`,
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
  reviewLabel: (n: number) => (n ? `Review, ${n} waiting` : "Review, nothing waiting"),
  teamTab: "Team",
  you: "You",
  overview: "Overview",
  stages: "Stages",
  issues: "Issues",
  money: "Money",
  documents: "Documents",
  tabCount: (tab: string, n: number) => (n ? `${tab}, ${n}` : tab),
  tabSoon: (tab: string) => `${tab} is the next screen we build. Overview has the latest for now.`,

  // project overview
  back: "Back to projects",
  heroPhoto: (when: string) => `Latest site photo, ${when}`,
  onSiteAt: (when: string) => `On site, ${when}`,
  needsYouChip: "Needs you",
  next: (name: string) => `Next: ${name}`,
  sentForReview: (by: string, stage: string) => `${by || "The contractor"} sent ${stage} for review`,
  reviewMeta: (photos: number, when: string, allOnSite: boolean) =>
    `${plural(photos, "photo")}, ${when}${allOnSite ? ", all on site" : ""}`,
  reviewPhotos: "Review photos",
  spent: "Spent",
  of: (budget: string) => `of ${budget}`,
  budgetAlert: "Budget alert",
  toConfirm: "Waiting to confirm",
  payment: (amount: string) => `${amount} payment`,
  fromSite: "From site",
  openIssues: (n: number) => (n === 1 ? "Open issue" : "Open issues"),
  raised: (by: string, when: string) => `Raised by ${by || "someone"}, ${when}`,
  teamTitle: "Team",
  role: { owner: "Owner", contractor: "Contractor", surveyor: "Surveyor", viewer: "Viewer" } as Record<string, string>,
  approvedToast: (stage: string) => `${stage} approved. The contractor has been told.`,
  loadFailed: "Couldn't load your projects. Check your connection and try again.",
  tryAgain: "Try again",

  // stamps (UI14)
  onSite: "On site",
  far: (d: string) => `Taken ${d} from site`,
  farShort: (d: string) => `${d} away`,
  serverTime: (when: string) => `${when}, server time`,

  // review sheet
  sentBy: (by: string, when: string) => `Sent by ${by || "the contractor"}, ${when}`,
  photoOf: (n: number, total: number) => `Photo ${n} of ${total}`,
  checklist: "Checklist",
  check: { pass: "Done", fail: "Failed", na: "Not needed" } as Record<string, string>,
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
  empty: "Nothing has happened on your sites yet. Photos, reviews and payments show up here.",
  loadFailed: "Couldn't load updates. Check your connection and try again.",
  someone: "Someone",
  aStage: "a stage",
  started: (who: string, stage: string) => `${who} started ${stage}`,
  submitted: (who: string, stage: string) => `${who} sent ${stage} for review`,
  approved: (who: string, stage: string) => `${who} approved ${stage}`,
  rejected: (who: string, stage: string) => `${who} asked for changes to ${stage}`,
  photos: (who: string, n: number, stage: string) => `${who} posted ${n === 1 ? "a photo" : `${n} photos`} of ${stage}`,
  issueOpened: (who: string, title: string) => `${who} raised an issue: ${title}`,
  issueUpdated: (who: string, action: string) =>
    `${who} ${action === "resolve" ? "marked an issue fixed" : action === "close" ? "closed an issue" : "reopened an issue"}`,
  expense: (who: string, amount: string, stage: string) => `${who} recorded ${amount} spent on ${stage}`,
  payment: (who: string, amount: string) => `${who} recorded a ${amount} payment`,
  paymentAnswered: (who: string, amount: string, confirmed: boolean) =>
    `${who} ${confirmed ? "confirmed" : "disputed"} the ${amount} payment`,
  budgetAlert: (stage: string | null, threshold: number) =>
    stage ? `${stage} has used ${threshold}% of its budget` : `The project has used ${threshold}% of its budget`,
  joined: (role: string) => `A new ${role.toLowerCase()} joined`,
  left: (role: string) => `A ${role.toLowerCase()} left the project`,
  role: { owner: "Owner", contractor: "Contractor", surveyor: "Surveyor", viewer: "Viewer" } as Record<string, string>,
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
  empty: "You're up to date. Reviews, budget alerts and disputed payments show up here.",
  review: (stage: string) => `${stage} is waiting for your review`,
  alerts: (n: number) => `${plural(n, "budget alert")} on stages still being built`,
  disputes: (n: number) => `The contractor disputed ${plural(n, "payment")}`,
};

// Team tab: everyone on your projects.
export const team = {
  title: "Team",
  empty: "No one else is on your projects yet. People you invite to a project show up here.",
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
  nameNeeded: "Add your name, so your team knows who you are.",
  phone: "Phone number",
  phoneNote: "You sign in with this number. To change it, contact support.",
  save: "Save changes",
  saved: "Saved",

  // privacy
  privacyIntro: "What Buildar shows, and to whom.",
  privacyRows: [
    { title: "Your team sees", body: "Your name, your role on each project, and the city and country you live in." },
    { title: "Only you see", body: "Your email, occupation and date of birth. No one on your team can read them." },
    { title: "Site photos", body: "Photos are taken in the app and stamped with server time and how far they were from the site. Only people on that project can see them." },
    { title: "Your location", body: "Buildar reads your location only while you take a site photo, to check it was taken on site. It is never tracked in the background." },
    { title: "Money", body: "Budgets, spending and payments are visible only to the owner and the people the owner allows." },
  ],

  // accessibility
  a11yIntro: "Buildar follows your phone's settings, so you set these once for every app.",
  textSize: "Text size",
  textSizeValue: (pct: number) => `${pct}% of standard`,
  motion: "Reduce motion",
  motionOn: "On: Buildar keeps movement to a minimum",
  motionOff: "Off: buttons and cards move to show what changed",
  openSettings: "Open phone settings",

  // about
  aboutBody: "Buildar shows an owner far from site where their build stands, with photos they can trust, so they know when to release the next payment.",
  version: "Version",
};
