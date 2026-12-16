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
  invitedBy: (owner: string, project: string, role: string) => `${owner} added you to ${project} as the ${role}.`,
  noProjects: "You're all set. Your projects will show here once you create one or someone adds you.",
  openProject: "Open project",
  continue: "Continue",

  tooMany: "Too many tries. Wait a minute, then try again.",
  offline: "Can't reach Buildar. Check your connection and try again.",
  failed: "Something went wrong. Try again.",
};
