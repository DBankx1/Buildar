import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                TableStyle, PageBreak, KeepTogether)

OUT = sys.argv[1]
BRAND = colors.HexColor("#E8590C")   # construction orange
INK = colors.HexColor("#1F2328")
MUTED = colors.HexColor("#5C6670")
LIGHT = colors.HexColor("#FFF4EC")

H1 = ParagraphStyle("h1", fontName="Helvetica-Bold", fontSize=30, leading=34, textColor=INK)
TAG = ParagraphStyle("tag", fontName="Helvetica", fontSize=14, leading=19, textColor=BRAND, spaceAfter=10)
H2 = ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=15, leading=19, textColor=INK, spaceBefore=12, spaceAfter=6)
B = ParagraphStyle("b", fontName="Helvetica", fontSize=10.5, leading=15, textColor=INK)
SM = ParagraphStyle("sm", parent=B, fontSize=9, leading=12, textColor=MUTED)
BUL = ParagraphStyle("bul", parent=B, leftIndent=12, bulletIndent=0, spaceAfter=2)
CELL = ParagraphStyle("cell", parent=B, fontSize=10, leading=13.5)
CELLB = ParagraphStyle("cellb", parent=CELL, fontName="Helvetica-Bold")


def bullets(items):
    return [Paragraph(t, BUL, bulletText="•") for t in items]


def box(rows, widths, header=False):
    t = Table(rows, colWidths=widths)
    style = [("VALIGN", (0, 0), (-1, -1), "TOP"),
             ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E3D3C6")),
             ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
             ("LEFTPADDING", (0, 0), (-1, -1), 7), ("RIGHTPADDING", (0, 0), (-1, -1), 7)]
    if header:
        style.append(("BACKGROUND", (0, 0), (-1, 0), LIGHT))
    t.setStyle(TableStyle(style))
    return t


def footer(c, doc):
    c.saveState()
    c.setFillColor(BRAND)
    c.rect(0, A4[1] - 6 * mm, A4[0], 6 * mm, fill=1, stroke=0)
    c.setFont("Helvetica", 8)
    c.setFillColor(MUTED)
    c.drawString(18 * mm, 10 * mm, "Buildar — concept for discussion. The app is not built yet; your feedback shapes it.")
    c.drawRightString(A4[0] - 18 * mm, 10 * mm, f"{doc.page}")
    c.restoreState()


W = A4[0] - 36 * mm
s = []

# ---- Page 1: problem + solution
s += [Spacer(1, 4 * mm), Paragraph("Buildar", H1),
      Paragraph("Know exactly where your building stands — without being on site.", TAG),
      Paragraph("A project app for property owners, contractors, site surveyors and builders in Nigeria. "
                "One trusted record of every building project: progress, money, materials and problems.", B),
      Paragraph("The problem", H2)]
s += bullets([
    "<b>Owners can't see what is really happening.</b> Many build from abroad or another city and depend on calls, "
    "WhatsApp pictures and trust.",
    "<b>Progress reports are hard to verify.</b> An old photo or a photo from another site looks the same as a real one.",
    "<b>Money and materials run out without warning.</b> Work stops, and nobody can say where the cement or the budget went.",
    "<b>Too much time goes into chasing updates.</b> Endless calls, messages and trips to site just to ask \"where are we?\"",
    "<b>Problems are found too late.</b> A bad foundation or weak column found after decking costs far more to fix.",
])
s += [Paragraph("How Buildar works", H2)]
steps = [
    ("1. Set up", "The owner creates the project and invites the contractor, surveyor and family by phone number. "
                  "A ready-made Nigerian building plan is loaded: site clearing, setting out, foundation, DPC, "
                  "blockwork, lintel, decking, roofing, plastering, services, finishing."),
    ("2. Legal first", "Upload the land title, survey plan, building approval, drawings and contractor agreement "
                       "before work starts. Owner and contractor confirm the agreement in the app."),
    ("3. Prove progress", "The contractor posts updates with photos or video taken in the app, stamped with GPS "
                          "location and time. Photos taken away from the site are flagged."),
    ("4. Owner approves", "Each stage is only marked done when the owner approves it. If rejected, a reason is "
                          "given and the history is kept — nothing can be edited or deleted."),
    ("5. Catch problems early", "Each stage has an inspection checklist. Anything that fails becomes an issue "
                                "the owner sees immediately."),
    ("6. Watch money and materials", "Budget per stage, materials delivered and used, and payments made. Alerts "
                                     "when money or stock is running low."),
]
s.append(box([[Paragraph(a, CELLB), Paragraph(b, CELL)] for a, b in steps], [42 * mm, W - 42 * mm]))
s.append(PageBreak())

# ---- Page 2: who it's for, features, price
s += [Paragraph("What each person gets", H2)]
roles = [
    [Paragraph("Who", CELLB), Paragraph("What Buildar does for them", CELLB)],
    [Paragraph("Property owner", CELLB), Paragraph("See progress, money and problems on one screen in 30 seconds. "
     "Approve stages with real proof. Fewer calls and site trips.", CELL)],
    [Paragraph("Contractor / site manager", CELLB), Paragraph("Show clean proof of work, get approvals faster, "
     "keep a record of materials and payments. Builds trust with the client.", CELL)],
    [Paragraph("Site surveyor", CELLB), Paragraph("Complete stage checklists and record notes the owner can see.", CELL)],
    [Paragraph("Family / lender", CELLB), Paragraph("View-only access to follow the project.", CELL)],
]
s.append(box(roles, [48 * mm, W - 48 * mm], header=True))

s += [Paragraph("What is in the first version", H2)]
s += bullets([
    "Android app that works <b>offline</b> on site and syncs when there is network",
    "Web dashboard for owners and developers",
    "Photo and video proof with GPS and time stamps",
    "Owner approval for every stage, with a full history",
    "Stage checklists and issue tracking",
    "Budget, materials and stock alerts",
    "Record of payments made (money does not go through the app)",
    "Legal documents stored securely, with control over who can see them",
    "WhatsApp and app notifications for important events",
    "When the building is finished, the full history is kept as a record for resale, insurance and repairs",
])
s += [Paragraph("Coming later", H2),
      Paragraph("iPhone app • Pidgin, Yoruba, Hausa and Igbo • Pay the contractor through the app when a stage "
                "is approved • Book professional site inspections • PDF progress reports • Your own building templates", B)]
s += [Paragraph("Planned price", H2)]
s.append(box([
    [Paragraph("Active project", CELLB), Paragraph("NGN 25,000 per month (or $20 per month if paying from abroad). First month free.", CELL)],
    [Paragraph("Finished project archive", CELLB), Paragraph("NGN 2,000 per month or NGN 15,000 per year.", CELL)],
    [Paragraph("Contractors, surveyors, family", CELLB), Paragraph("Free. Only the owner pays.", CELL)],
], [48 * mm, W - 48 * mm]))
s.append(PageBreak())

# ---- Page 3: feedback form
Q = ParagraphStyle("q", parent=B, fontName="Helvetica-Bold", spaceBefore=9, spaceAfter=3)
LINE = "_" * 92


def q(text, opts=None, lines=0):
    out = [Paragraph(text, Q)]
    if opts:
        for i in range(0, len(opts), 4):  # rows of 4 so labels never wrap mid-word
            out.append(Paragraph("&nbsp;&nbsp;&nbsp;".join("[&nbsp;&nbsp;&nbsp;]&nbsp;" + o.replace(" ", "&nbsp;") for o in opts[i:i + 4]), B))
    out += [Paragraph(LINE, SM) for _ in range(lines)]
    return KeepTogether(out)


s += [Paragraph("Tell us what you think", H2),
      Paragraph("Your answers help decide what we build first. It takes about 5 minutes.", SM)]
s += [
    q("1. What is your role?", ["Owner", "Developer", "Contractor", "Builder", "Surveyor", "Other: ________"]),
    q("2. How many building projects are you involved in right now?", ["1", "2–5", "6+", "None now"]),
    q("3. How do you follow or report progress today?", ["Phone calls", "WhatsApp", "Site visits", "Paper / Excel", "Other"]),
    q("4. What is the biggest problem you face on building projects?", lines=2),
    q("5. Has a project ever lost money because of something found late, missing materials or bad reporting? What happened?", lines=2),
    q("6. Which features matter most to you? (tick up to 3)",
      ["Photo proof with GPS", "Owner approvals", "Budget alerts", "Materials tracking",
       "Checklists / issues", "Legal documents", "WhatsApp updates", "Works offline"]),
    q("7. Would you use Buildar on your next project?", ["Yes", "Maybe", "No"]),
    q("8. Is NGN 25,000 per month per project fair?", ["Too cheap", "Fair", "Too expensive", "Would only pay: ________"]),
    q("9. What is missing, or what would stop you from using it?", lines=2),
    q("10. Can we contact you when we start testing? (optional)",
      None, 0),
    Paragraph("Name: " + "_" * 60, B), Spacer(1, 6), Paragraph("Phone / WhatsApp: " + "_" * 50, B),
]

SimpleDocTemplate(OUT, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm,
                  bottomMargin=18 * mm, title="Buildar — MVP concept", author="Buildar").build(
    s, onFirstPage=footer, onLaterPages=footer)
